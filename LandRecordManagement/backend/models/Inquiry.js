import mongoose from "mongoose";

const INQUIRY_CATEGORIES = [
  "Land Registration",
  "Ownership Transfer",
  "Document Verification",
  "Application Status",
  "Technical Issue",
  "General Inquiry",
  "Other",
];

const INQUIRY_STATUSES = [
  "new",
  "assigned",
  "in_progress",
  "awaiting_citizen_response",
  "resolved",
  "closed",
];

const replySchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    senderRole: {
      type: String,
      enum: ["citizen", "officer", "admin"],
      required: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    attachment: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const noteSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
  },
  { timestamps: true }
);

const inquirySchema = new mongoose.Schema(
  {
    inquiryId: {
      type: String,
      unique: true,
      sparse: true,
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    category: {
      type: String,
      enum: INQUIRY_CATEGORIES,
      default: "General Inquiry",
    },
    relatedLandId: {
      type: String,
      trim: true,
      default: "",
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    attachment: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: INQUIRY_STATUSES,
      default: "new",
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    internalNotes: {
      type: [noteSchema],
      default: [],
    },
    replies: {
      type: [replySchema],
      default: [],
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

inquirySchema.pre("save", async function () {
  if (!this.inquiryId) {
    let unique = false;
    let attempts = 0;
    while (!unique && attempts < 10) {
      attempts++;
      try {
        const all = await mongoose
          .model("Inquiry")
          .find({ inquiryId: { $exists: true, $regex: /^INQ-\d+$/ } }, { inquiryId: 1 })
          .lean();

        let maxNum = 1000;
        all.forEach((inq) => {
          const num = parseInt(inq.inquiryId.replace("INQ-", ""));
          if (!isNaN(num) && num > maxNum) maxNum = num;
        });

        const candidate = `INQ-${maxNum + 1}`;
        const exists = await mongoose.model("Inquiry").findOne({ inquiryId: candidate });
        if (!exists) {
          this.inquiryId = candidate;
          unique = true;
        }
      } catch (err) {
        this.inquiryId = `INQ-${Date.now()}`;
        unique = true;
      }
    }
  }
});

export { INQUIRY_CATEGORIES, INQUIRY_STATUSES };

const Inquiry = mongoose.models.Inquiry || mongoose.model("Inquiry", inquirySchema);
export default Inquiry;
