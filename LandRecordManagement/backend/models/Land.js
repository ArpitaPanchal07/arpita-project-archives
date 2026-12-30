import mongoose from "mongoose";

const landSchema = new mongoose.Schema(
  {
    landId: {
      type: String,
      unique: true,
      sparse: true,
    },
    surveyNumber: {
      type: String,
      trim: true,
      default: "",
    },
    landType: {
      type: String,
      enum: ["residential", "commercial", "agricultural", "industrial", "mixed", "other"],
      default: "residential",
    },
    location: String,
    area: String,
    size: { type: String, default: "N/A" },
    price: { type: Number, default: 0 },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "under_review", "approved", "owned", "rejected"],
      default: "pending",
    },
    registrationStatus: {
      type: String,
      enum: ["pending", "under_review", "approved", "rejected"],
      default: "approved",
    },
    document: { type: String },
    supportingDocuments: {
      type: [String],
      default: [],
    },
    addedBy: {
      type: String,
      enum: ["citizen", "officer", "admin"],
      default: "citizen",
    },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    description: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    pincode: { type: String, default: "" },
    verificationNotes: { type: String, default: "" },
    rejectionReason: { type: String, default: "" },
    allocatedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    allocatedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    archived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedReason: {
      type: String,
      default: "",
    },
    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    restoredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    restoredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

landSchema.index(
  { surveyNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { surveyNumber: { $type: "string", $gt: "" } },
  }
);

landSchema.pre("save", async function () {
  if (!this.landId) {
    let unique = false;
    let attempts = 0;
    while (!unique && attempts < 10) {
      attempts++;
      try {
        const lands = await mongoose
          .model("Land")
          .find({ landId: { $exists: true, $regex: /^L\d+$/ } }, { landId: 1 })
          .lean();

        let maxNum = 100;
        lands.forEach((l) => {
          const num = parseInt(l.landId.slice(1));
          if (!isNaN(num) && num > maxNum) maxNum = num;
        });

        const candidateId = `L${maxNum + 1}`;
        const exists = await mongoose.model("Land").findOne({ landId: candidateId });
        if (!exists) {
          this.landId = candidateId;
          unique = true;
        }
      } catch (err) {
        this.landId = `L${Date.now()}`;
        unique = true;
      }
    }
  }
});

const Land = mongoose.models.Land || mongoose.model("Land", landSchema);
export default Land;
