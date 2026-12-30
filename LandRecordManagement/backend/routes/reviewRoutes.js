import express from "express";
import mongoose from "mongoose";
import Review from "../models/Review.js";
import Land from "../models/Land.js";
import auth, { optionalAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

const computeDistribution = (reviews) => {
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  reviews.forEach((r) => {
    const star = Math.round(Number(r.rating));
    if (star >= 1 && star <= 5) {
      counts[star] += 1;
      sum += Number(r.rating);
    }
  });
  const total = reviews.length;
  const average = total > 0 ? Number((sum / total).toFixed(1)) : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: counts[star],
    percentage: total > 0 ? Math.round((counts[star] / total) * 100) : 0,
  }));
  return { total, average, distribution };
};

// GET /api/reviews/public/featured — Public approved reviews for landing page
router.get("/public/featured", async (req, res) => {
  try {
    const reviews = await Review.find({ status: "approved" })
      .populate("user", "name fullName")
      .populate("land", "landId location area")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    const sanitized = reviews.map((r) => ({
      _id: r._id,
      rating: r.rating,
      title: r.title,
      description: r.description,
      createdAt: r.createdAt,
      reviewerName: r.user?.fullName || r.user?.name || "Verified Citizen",
      land: r.land
        ? { _id: r.land._id, landId: r.land.landId, location: r.land.location, area: r.land.area }
        : null,
    }));

    res.json(sanitized);
  } catch (err) {
    console.error("Featured reviews error:", err);
    res.status(500).json({ message: "Error fetching featured reviews" });
  }
});

// GET /api/reviews/land/:landId — Reviews & distribution for a specific land
router.get("/land/:landId", optionalAuth, async (req, res) => {
  try {
    const { landId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(landId)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }

    const approvedReviews = await Review.find({ land: landId, status: "approved" })
      .populate("user", "name fullName")
      .sort({ createdAt: -1 })
      .lean();

    const stats = computeDistribution(approvedReviews);

    let userReview = null;
    if (req.user?.id) {
      const own = await Review.findOne({ land: landId, user: req.user.id })
        .populate("user", "name fullName")
        .lean();
      if (own) {
        userReview = {
          _id: own._id,
          rating: own.rating,
          title: own.title,
          description: own.description,
          status: own.status,
          createdAt: own.createdAt,
          updatedAt: own.updatedAt,
          reviewerName: own.user?.fullName || own.user?.name || "You",
          isOwner: true,
        };
      }
    }

    const reviews = approvedReviews.map((r) => ({
      _id: r._id,
      rating: r.rating,
      title: r.title,
      description: r.description,
      status: r.status,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      reviewerName: r.user?.fullName || r.user?.name || "Verified Citizen",
      isOwner: Boolean(req.user?.id && String(r.user?._id) === String(req.user.id)),
    }));

    res.json({
      reviews,
      stats,
      userReview,
    });
  } catch (err) {
    console.error("Land reviews error:", err);
    res.status(500).json({ message: "Error fetching reviews" });
  }
});

// POST /api/reviews/land/:landId — Submit a review (verified citizens only, no duplicates)
router.post("/land/:landId", auth, async (req, res) => {
  try {
    if (req.user.role !== "citizen") {
      return res.status(403).json({ message: "Only registered citizens can submit property reviews." });
    }

    const { landId } = req.params;
    const { rating, title, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(landId)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }

    const land = await Land.findById(landId).select("_id");
    if (!land) return res.status(404).json({ message: "Land record not found" });

    const numRating = Number(rating);
    if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: "Rating must be a number between 1 and 5." });
    }

    if (!description || !String(description).trim()) {
      return res.status(400).json({ message: "Review description is required." });
    }

    const existing = await Review.findOne({ user: req.user.id, land: landId });
    if (existing) {
      return res.status(400).json({
        message: "You have already submitted a review for this property. You can edit your existing review instead.",
      });
    }

    const review = await Review.create({
      user: req.user.id,
      land: landId,
      rating: Math.round(numRating),
      title: String(title || "").trim().slice(0, 120),
      description: String(description).trim().slice(0, 1500),
      status: "approved",
    });

    await review.populate("user", "name fullName");

    res.status(201).json({
      message: "Review submitted successfully.",
      review: {
        _id: review._id,
        rating: review.rating,
        title: review.title,
        description: review.description,
        status: review.status,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        reviewerName: review.user?.fullName || review.user?.name || "You",
        isOwner: true,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "You have already reviewed this land." });
    }
    console.error("Create review error:", err);
    res.status(500).json({ message: "Error submitting review" });
  }
});

// PUT /api/reviews/:reviewId — Edit own review
router.put("/:reviewId", auth, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, title, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ message: "Invalid review ID" });
    }

    const review = await Review.findById(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    if (String(review.user) !== String(req.user.id)) {
      return res.status(403).json({ message: "You can only edit your own reviews." });
    }

    if (rating !== undefined) {
      const numRating = Number(rating);
      if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
        return res.status(400).json({ message: "Rating must be between 1 and 5." });
      }
      review.rating = Math.round(numRating);
    }

    if (title !== undefined) {
      review.title = String(title).trim().slice(0, 120);
    }

    if (description !== undefined) {
      if (!String(description).trim()) {
        return res.status(400).json({ message: "Review description cannot be empty." });
      }
      review.description = String(description).trim().slice(0, 1500);
    }

    await review.save();
    await review.populate("user", "name fullName");

    res.json({
      message: "Review updated successfully.",
      review: {
        _id: review._id,
        rating: review.rating,
        title: review.title,
        description: review.description,
        status: review.status,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        reviewerName: review.user?.fullName || review.user?.name || "You",
        isOwner: true,
      },
    });
  } catch (err) {
    console.error("Update review error:", err);
    res.status(500).json({ message: "Error updating review" });
  }
});

// DELETE /api/reviews/:reviewId — Delete own review (or admin)
router.delete("/:reviewId", auth, async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ message: "Invalid review ID" });
    }

    const review = await Review.findById(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    if (String(review.user) !== String(req.user.id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to delete this review." });
    }

    await Review.findByIdAndDelete(reviewId);
    res.json({ message: "Review deleted successfully." });
  } catch (err) {
    console.error("Delete review error:", err);
    res.status(500).json({ message: "Error deleting review" });
  }
});

// GET /api/reviews/admin/all — Admin-only moderation list
router.get("/admin/all", auth, requireRole("admin"), async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("user", "name fullName email role")
      .populate("land", "landId location area")
      .sort({ createdAt: -1 })
      .lean();
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: "Error fetching reviews for moderation" });
  }
});

// PUT /api/reviews/admin/:reviewId/moderate — Admin-only moderation action
router.put("/admin/:reviewId/moderate", auth, requireRole("admin"), async (req, res) => {
  try {
    const { status, moderationNote } = req.body;
    if (!["approved", "pending", "flagged", "hidden"].includes(status)) {
      return res.status(400).json({ message: "Invalid moderation status" });
    }
    const review = await Review.findByIdAndUpdate(
      req.params.reviewId,
      { status, moderationNote: String(moderationNote || "").trim() },
      { returnDocument: "after" }
    )
      .populate("user", "name fullName email")
      .populate("land", "landId location area");

    if (!review) return res.status(404).json({ message: "Review not found" });
    res.json({ message: `Review marked as ${status}`, review });
  } catch (err) {
    res.status(500).json({ message: "Error moderating review" });
  }
});

export default router;
