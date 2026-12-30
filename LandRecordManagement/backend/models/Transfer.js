


import mongoose from "mongoose";

const transferSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
      required: true,
    },

    landId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "Land",
      required: true,
    },

    currentOwnerName: {
      type:     String,
      required: true,
    },

    newOwnerName: {
      type:     String,
      required: true,
    },

    // ✅ NEW — used to match received requests for the buyer
    newOwnerEmail: {
      type:    String,
      default: "",
    },

    reason: {
      type:    String,
      default: "",
    },

    date: {
      type:     String,
      required: true,
    },

    document: {
      type:     String,
      required: true,
    },

    status: {
      type:    String,
      enum:    ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Transfer", transferSchema);