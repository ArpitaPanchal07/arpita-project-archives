import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    land: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Land",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      required: true,
      maxlength: 1500,
    },
    status: {
      type: String,
      enum: ["approved", "pending", "flagged", "hidden"],
      default: "approved",
    },
    moderationNote: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

// Prevent duplicate reviews for the same land by the same user
reviewSchema.index({ user: 1, land: 1 }, { unique: true });

const Review = mongoose.models.Review || mongoose.model("Review", reviewSchema);
export default Review;
