import express from "express";
import Land from "../models/Land.js";
import User from "../models/User.js";
import OwnershipRequest from "../models/OwnershipRequest.js";
import Transfer from "../models/Transfer.js";
import Review from "../models/Review.js";
import { AVAILABLE_LAND_FILTER } from "../utils/landFilters.js";

const router = express.Router();

// GET /api/public/stats — Real aggregate platform statistics
router.get("/stats", async (req, res) => {
  try {
    const [
      registeredLands,
      availableLands,
      allocatedLands,
      verifiedOwners,
      completedTransfers,
      activeRequests,
      totalReviews,
      avgRatingAgg,
    ] = await Promise.all([
      Land.countDocuments({ archived: { $ne: true } }),
      Land.countDocuments(AVAILABLE_LAND_FILTER),
      Land.countDocuments({ status: "owned", archived: { $ne: true } }),
      User.countDocuments({ role: "citizen" }),
      Transfer.countDocuments({ status: "approved" }),
      OwnershipRequest.countDocuments({ status: { $in: ["pending", "under_review"] } }),
      Review.countDocuments({ status: "approved" }),
      Review.aggregate([
        { $match: { status: "approved" } },
        { $group: { _id: null, avg: { $avg: "$rating" } } },
      ]),
    ]);

    res.json({
      registeredLands,
      availableLands,
      allocatedLands,
      verifiedOwners,
      completedTransfers,
      activeRequests,
      totalReviews,
      averageRating: avgRatingAgg[0]?.avg ? Number(avgRatingAgg[0].avg.toFixed(1)) : 0,
    });
  } catch (err) {
    console.error("Public stats error:", err);
    res.status(500).json({ message: "Error fetching platform statistics" });
  }
});

// GET /api/public/lands — Strictly available lands (shared canonical filter)
router.get("/lands", async (req, res) => {
  try {
    const { search, city, landType, minPrice, maxPrice, area, sort, limit } = req.query;
    const andClauses = [AVAILABLE_LAND_FILTER];

    if (city && city !== "all") {
      andClauses.push({
        location: { $regex: new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      });
    }
    if (landType && landType !== "all") {
      andClauses.push({ landType: String(landType).toLowerCase() });
    }
    if (area && String(area).trim()) {
      const escapedArea = String(area).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      andClauses.push({ area: { $regex: escapedArea, $options: "i" } });
    }
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      andClauses.push({
        $or: [
          { location: { $regex: escaped, $options: "i" } },
          { area: { $regex: escaped, $options: "i" } },
          { landId: { $regex: escaped, $options: "i" } },
          { surveyNumber: { $regex: escaped, $options: "i" } },
          { city: { $regex: escaped, $options: "i" } },
        ],
      });
    }
    if (minPrice !== undefined && minPrice !== "") {
      andClauses.push({ price: { $gte: Number(minPrice) } });
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      andClauses.push({ price: { $lte: Number(maxPrice) } });
    }

    const query = andClauses.length === 1 ? andClauses[0] : { $and: andClauses };

    let sortObj = { createdAt: -1, _id: -1 };
    if (sort === "oldest") sortObj = { createdAt: 1, _id: 1 };
    else if (sort === "price_asc") sortObj = { price: 1 };
    else if (sort === "price_desc") sortObj = { price: -1 };

    let q = Land.find(query)
      .select(
        "landId surveyNumber landType location area size price status registrationStatus document coordinates description city state pincode createdAt updatedAt"
      )
      .sort(sortObj);

    if (limit) q = q.limit(Math.min(Number(limit) || 12, 60));

    const lands = await q.lean();

    const landIds = lands.map((l) => l._id);
    const ratings = await Review.aggregate([
      { $match: { land: { $in: landIds }, status: "approved" } },
      {
        $group: {
          _id: "$land",
          avgRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ]);
    const ratingMap = {};
    ratings.forEach((r) => {
      ratingMap[String(r._id)] = {
        avgRating: Number(r.avgRating.toFixed(1)),
        reviewCount: r.reviewCount,
      };
    });

    const enriched = lands.map((l) => ({
      ...l,
      avgRating: ratingMap[String(l._id)]?.avgRating || 0,
      reviewCount: ratingMap[String(l._id)]?.reviewCount || 0,
    }));

    res.json(enriched);
  } catch (err) {
    console.error("Public lands error:", err);
    res.status(500).json({ message: "Error fetching lands" });
  }
});

// GET /api/public/lands/:id — Public sanitized land detail view
router.get("/lands/:id", async (req, res) => {
  try {
    const land = await Land.findById(req.params.id)
      .select(
        "landId surveyNumber landType location area size price status registrationStatus archived addedBy document coordinates description city state pincode createdAt updatedAt"
      )
      .lean();
    if (!land || land.archived) return res.status(404).json({ message: "Land not found" });

    // Only hide lands explicitly pending/rejected/under_review
    if (
      land.addedBy === "citizen" &&
      land.registrationStatus &&
      land.registrationStatus !== "approved"
    ) {
      return res.status(403).json({ message: "This land registration is not publicly available." });
    }

    const similar = await Land.find({
      _id: { $ne: land._id },
      ...AVAILABLE_LAND_FILTER,
      location: land.location,
    })
      .select("landId landType location area size price status document coordinates createdAt")
      .limit(3)
      .lean();

    res.json({ land, similar });
  } catch (err) {
    res.status(500).json({ message: "Error fetching land details" });
  }
});

// GET /api/public/cities
router.get("/cities", async (req, res) => {
  try {
    const locations = await Land.distinct("location", AVAILABLE_LAND_FILTER);
    res.json(locations.filter(Boolean).sort());
  } catch (err) {
    res.status(500).json({ message: "Error fetching locations" });
  }
});

export default router;
