import mongoose from "mongoose";

const ownershipRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      unique: true,
      sparse: true,
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    land: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Land",
      default: null,
    },
    landSnapshot: {
      landId: String,
      location: String,
      area: String,
      size: String,
      price: Number,
      surveyNumber: String,
    },
    fullName: String,
    email: String,
    contact: String,
    address: String,
    aadhar: String,
    status: {
      type: String,
      enum: ["pending", "under_review", "approved", "rejected"],
      default: "pending",
    },
    verificationNotes: {
      type: String,
      default: "",
    },
    rejectionReason: {
      type: String,
      default: "",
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
  },
  { timestamps: true }
);

ownershipRequestSchema.pre("save", async function () {
  if (!this.requestId) {
    let unique = false;
    let attempts = 0;
    while (!unique && attempts < 10) {
      attempts++;
      try {
        const all = await mongoose
          .model("OwnershipRequest")
          .find({ requestId: { $exists: true, $regex: /^R\d+$/ } }, { requestId: 1 })
          .lean();

        let maxNum = 100;
        all.forEach((r) => {
          const num = parseInt(r.requestId.replace("R", ""));
          if (!isNaN(num) && num > maxNum) maxNum = num;
        });

        const candidateId = `R${maxNum + 1}`;
        const exists = await mongoose.model("OwnershipRequest").findOne({ requestId: candidateId });
        if (!exists) {
          this.requestId = candidateId;
          unique = true;
        }
      } catch (err) {
        this.requestId = `R${Date.now()}`;
        unique = true;
      }
    }
  }
});

const OwnershipRequest =
  mongoose.models.OwnershipRequest || mongoose.model("OwnershipRequest", ownershipRequestSchema);

export default OwnershipRequest;
