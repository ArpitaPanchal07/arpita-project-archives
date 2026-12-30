import express from "express";
import mongoose from "mongoose";
import auth, { requireRole } from "../middleware/auth.js";
import Land from "../models/Land.js";
import OwnershipRequest from "../models/OwnershipRequest.js";
import Transfer from "../models/Transfer.js";
import Review from "../models/Review.js";
import upload, { handleUploadError } from "../middleware/upload.js";
import User from "../models/User.js";
import { notifyUser, notifyRole } from "../utils/notifications.js";
import { logAudit } from "../utils/audit.js";
import { AVAILABLE_LAND_FILTER, normalizeRegistrationStatus } from "../utils/landFilters.js";

const router = express.Router();

const attachRatings = async (lands) => {
  const arr = Array.isArray(lands) ? lands : [lands];
  const ids = arr.filter(Boolean).map((l) => l._id);
  if (ids.length === 0) return lands;

  const stats = await Review.aggregate([
    { $match: { land: { $in: ids }, status: "approved" } },
    {
      $group: {
        _id: "$land",
        avgRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const map = {};
  stats.forEach((s) => {
    map[String(s._id)] = {
      avgRating: Number(s.avgRating.toFixed(1)),
      reviewCount: s.reviewCount,
    };
  });

  const enriched = arr.map((l) => {
    const obj = typeof l.toObject === "function" ? l.toObject() : { ...l };
    obj.registrationStatus = normalizeRegistrationStatus(obj);
    obj.avgRating = map[String(obj._id)]?.avgRating || 0;
    obj.reviewCount = map[String(obj._id)]?.reviewCount || 0;
    return obj;
  });

  return Array.isArray(lands) ? enriched : enriched[0];
};

const parseOptionalCoordinates = (lat, lng) => {
  const hasLat = lat !== undefined && lat !== null && String(lat).trim() !== "";
  const hasLng = lng !== undefined && lng !== null && String(lng).trim() !== "";
  if (hasLat && hasLng) {
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (Number.isFinite(nLat) && Number.isFinite(nLng) && nLat >= -90 && nLat <= 90 && nLng >= -180 && nLng <= 180) {
      return { lat: nLat, lng: nLng };
    }
  }
  return { lat: null, lng: null };
};

// ================= MY OWNED LANDS (CITIZEN) =================
router.get("/my-lands", auth, async (req, res) => {
  try {
    const lands = await Land.find({
      owner: req.user.id,
      status: "owned",
      archived: { $ne: true },
    })
      .populate("owner", "name fullName email")
      .sort({ _id: -1 });
    res.json(await attachRatings(lands));
  } catch (err) {
    res.status(500).json({ message: "Error fetching my lands" });
  }
});

// ================= CITIZEN: MY SUBMITTED LAND REGISTRATIONS =================
router.get("/my-registrations", auth, async (req, res) => {
  try {
    // Always use authenticated user ID from JWT token
    const lands = await Land.find({
      owner: req.user.id,
      addedBy: "citizen",
    })
      .populate("owner", "name fullName email")
      .populate("reviewedBy", "name fullName email")
      .sort({ createdAt: -1 })
      .lean();

    const normalized = lands.map((l) => ({
      ...l,
      registrationStatus: normalizeRegistrationStatus(l),
    }));
    res.json(normalized);
  } catch (err) {
    console.error("my-registrations error:", err);
    res.status(500).json({ message: "Error fetching your land registrations" });
  }
});

// ================= OFFICER / ADMIN: ALL LAND REGISTRATION REQUESTS =================
router.get("/registrations", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = { addedBy: "citizen", archived: { $ne: true } };

    if (status && ["pending", "under_review", "approved", "rejected"].includes(status)) {
      if (status === "pending") {
        query.$or = [
          { registrationStatus: "pending" },
          { registrationStatus: { $exists: false }, status: "pending" },
          { registrationStatus: null, status: "pending" },
        ];
      } else {
        query.registrationStatus = status;
      }
    }

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchOr = [
        { landId: { $regex: escaped, $options: "i" } },
        { surveyNumber: { $regex: escaped, $options: "i" } },
        { location: { $regex: escaped, $options: "i" } },
        { area: { $regex: escaped, $options: "i" } },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchOr }];
        delete query.$or;
      } else {
        query.$or = searchOr;
      }
    }

    const lands = await Land.find(query)
      .populate("owner", "name fullName email contactNo city state")
      .populate("reviewedBy", "name fullName email")
      .sort({ createdAt: -1 })
      .lean();

    res.json(
      lands.map((l) => ({
        ...l,
        registrationStatus: normalizeRegistrationStatus(l),
      }))
    );
  } catch (err) {
    console.error("Registrations fetch error:", err);
    res.status(500).json({ message: "Error fetching land registration requests" });
  }
});

// ================= OFFICER / ADMIN: MOVE REGISTRATION TO UNDER REVIEW =================
router.put("/registrations/:id/review", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }
    const { verificationNotes } = req.body;
    const land = await Land.findOne({ _id: req.params.id, addedBy: "citizen" });
    if (!land) return res.status(404).json({ message: "Land registration request not found" });

    if (land.archived) {
      return res.status(400).json({ message: "Archived land records cannot be reviewed." });
    }
    if (String(land.owner) === String(req.user.id) && req.user.role === "officer") {
      return res.status(403).json({ message: "Officers cannot review their own land registration." });
    }
    const curStatus = normalizeRegistrationStatus(land);
    if (curStatus === "approved" || curStatus === "rejected") {
      return res.status(409).json({ message: `This registration has already been ${curStatus}.` });
    }

    land.registrationStatus = "under_review";
    land.status = "under_review";
    if (verificationNotes !== undefined) land.verificationNotes = String(verificationNotes).trim();
    land.reviewedBy = req.user.id;
    land.reviewedAt = new Date();
    await land.save();

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "registration_reviewed",
      entityType: "land",
      entityId: land._id,
      entityLabel: `${land.landId} (${land.area}, ${land.location})`,
      reason: verificationNotes || "Moved to Under Review",
    });

    await notifyUser({
      recipient: land.owner,
      role: "citizen",
      category: "registration",
      type: "info",
      title: "Land Registration Under Review",
      message: `Your registration for ${land.area}, ${land.location} (${land.landId}) is now under officer verification.`,
      linkTab: "registrations",
      linkId: land._id,
    });

    const populated = await Land.findById(land._id)
      .populate("owner", "name fullName email contactNo")
      .populate("reviewedBy", "name fullName email");

    res.json({ message: "Registration moved to Under Review", land: populated });
  } catch (err) {
    console.error("Review registration error:", err);
    res.status(500).json({ message: "Error updating registration status" });
  }
});

// ================= OFFICER / ADMIN: APPROVE LAND REGISTRATION (ATOMIC) =================
router.put("/registrations/:id/approve", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }
    const { verificationNotes } = req.body;

    const target = await Land.findOne({ _id: req.params.id, addedBy: "citizen" });
    if (!target) return res.status(404).json({ message: "Land registration request not found" });

    if (target.archived) {
      return res.status(400).json({ message: "Archived land records cannot be approved." });
    }
    if (String(target.owner) === String(req.user.id) && req.user.role === "officer") {
      return res.status(403).json({ message: "Officers cannot approve their own land registration." });
    }

    const updated = await Land.findOneAndUpdate(
      {
        _id: req.params.id,
        addedBy: "citizen",
        archived: { $ne: true },
        $or: [
          { registrationStatus: { $in: ["pending", "under_review"] } },
          { registrationStatus: { $exists: false }, status: { $in: ["pending", "under_review"] } },
          { registrationStatus: null, status: { $in: ["pending", "under_review"] } },
        ],
      },
      {
        $set: {
          registrationStatus: "approved",
          status: "owned",
          allocatedTo: target.owner,
          allocatedAt: new Date(),
          rejectionReason: "",
          verificationNotes:
            verificationNotes !== undefined ? String(verificationNotes).trim() : target.verificationNotes,
          reviewedBy: req.user.id,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    )
      .populate("owner", "name fullName email contactNo")
      .populate("reviewedBy", "name fullName email");

    if (!updated) {
      return res.status(409).json({
        message: "This land registration has already been processed by another officer.",
      });
    }

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "registration_approved",
      entityType: "land",
      entityId: updated._id,
      entityLabel: `${updated.landId} (${updated.area}, ${updated.location})`,
      reason: verificationNotes || "Registration verified and approved",
    });

    await notifyUser({
      recipient: updated.owner._id,
      role: "citizen",
      category: "registration",
      type: "success",
      title: "Land Registration Approved",
      message: `Your land registration ${updated.landId} (${updated.area}, ${updated.location}) has been verified and added to My Lands.`,
      linkTab: "mylands",
      linkId: updated._id,
    });

    await notifyRole("admin", {
      category: "registration",
      type: "success",
      title: "Land Registration Approved",
      message: `Registration ${updated.landId} (${updated.location}) was approved for ${updated.owner?.name || "citizen"}.`,
      linkTab: "registrations",
      linkId: updated._id,
    });

    res.json({ message: "Land registration approved and assigned to citizen.", land: updated });
  } catch (err) {
    console.error("Approve registration error:", err);
    res.status(500).json({ message: "Error approving land registration" });
  }
});

// ================= OFFICER / ADMIN: REJECT LAND REGISTRATION (MANDATORY REASON) =================
router.put("/registrations/:id/reject", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }
    const { rejectionReason, verificationNotes } = req.body;
    if (!rejectionReason || !String(rejectionReason).trim()) {
      return res.status(400).json({ message: "A rejection reason is required." });
    }

    const updated = await Land.findOneAndUpdate(
      {
        _id: req.params.id,
        addedBy: "citizen",
        archived: { $ne: true },
        $or: [
          { registrationStatus: { $in: ["pending", "under_review"] } },
          { registrationStatus: { $exists: false }, status: { $in: ["pending", "under_review"] } },
          { registrationStatus: null, status: { $in: ["pending", "under_review"] } },
        ],
      },
      {
        $set: {
          registrationStatus: "rejected",
          status: "rejected",
          rejectionReason: String(rejectionReason).trim(),
          verificationNotes: verificationNotes !== undefined ? String(verificationNotes).trim() : "",
          reviewedBy: req.user.id,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    )
      .populate("owner", "name fullName email contactNo")
      .populate("reviewedBy", "name fullName email");

    if (!updated) {
      return res.status(409).json({
        message: "Registration request not found or already processed.",
      });
    }

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "registration_rejected",
      entityType: "land",
      entityId: updated._id,
      entityLabel: `${updated.landId} (${updated.area}, ${updated.location})`,
      reason: String(rejectionReason).trim(),
    });

    await notifyUser({
      recipient: updated.owner._id,
      role: "citizen",
      category: "registration",
      type: "error",
      title: "Land Registration Rejected",
      message: `Your registration ${updated.landId} (${updated.area}, ${updated.location}) was rejected. Reason: ${updated.rejectionReason}`,
      linkTab: "registrations",
      linkId: updated._id,
    });

    res.json({ message: "Land registration rejected.", land: updated });
  } catch (err) {
    console.error("Reject registration error:", err);
    res.status(500).json({ message: "Error rejecting land registration" });
  }
});

// ================= GET ALL LANDS (CONSISTENT AVAILABILITY FOR CITIZENS) =================
router.get("/", auth, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === "citizen") {
      // Exact same availability filter as public Explore Lands!
      query = AVAILABLE_LAND_FILTER;
    } else if (req.query.includeArchived !== "true" && req.query.archivedOnly === "true") {
      query = { archived: true };
    }
    const lands = await Land.find(query)
      .populate("owner", "name fullName email")
      .populate("allocatedTo", "name fullName email")
      .populate("archivedBy", "name fullName email")
      .sort({ _id: -1 });
    res.json(await attachRatings(lands));
  } catch (err) {
    res.status(500).json({ message: "Error fetching lands" });
  }
});

// ================= FAVOURITES =================
router.get("/favourites", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("favourites");
    if (!user.favourites) user.favourites = [];
    const active = user.favourites.filter((f) => f && !f.archived);
    res.json(await attachRatings(active));
  } catch (err) {
    res.status(500).json({ message: "Error fetching favourites" });
  }
});

router.post("/favourite/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.favourites) user.favourites = [];
    if (!user.favourites.some((id) => id.toString() === req.params.id)) {
      user.favourites.push(req.params.id);
      await user.save();
    }
    res.json({ message: "Added to favourites" });
  } catch (err) {
    res.status(500).json({ message: "Error adding favourite" });
  }
});

router.delete("/favourite/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.favourites) user.favourites = [];
    user.favourites = user.favourites.filter((id) => id.toString() !== req.params.id);
    await user.save();
    res.json({ message: "Removed from favourites" });
  } catch (err) {
    res.status(500).json({ message: "Error removing favourite" });
  }
});

// ================= GET SINGLE LAND =================
router.get("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }
    const land = await Land.findById(req.params.id)
      .populate("owner", "name fullName email")
      .populate("allocatedTo", "name fullName email")
      .populate("reviewedBy", "name fullName email");
    if (!land) return res.status(404).json({ message: "Land not found" });

    // Protect unapproved new citizen registrations from other citizens
    const normStatus = normalizeRegistrationStatus(land);
    if (
      req.user.role === "citizen" &&
      land.addedBy === "citizen" &&
      land.registrationStatus && // Only restrict records explicitly flagged pending/rejected/under_review
      normStatus !== "approved" &&
      String(land.owner?._id || land.owner) !== String(req.user.id)
    ) {
      return res.status(403).json({ message: "Not authorized to view this private registration." });
    }

    res.json(await attachRatings(land));
  } catch (err) {
    res.status(500).json({ message: "Error fetching land details" });
  }
});

// ================= ADD LAND / REGISTER NEW LAND =================
router.post(
  "/add",
  auth,
  upload.fields([
    { name: "document", maxCount: 1 },
    { name: "supportingDocuments", maxCount: 4 },
  ]),
  handleUploadError,
  async (req, res) => {
    try {
      const {
        location,
        area,
        size,
        price,
        surveyNumber,
        landType,
        description,
        city,
        state,
        pincode,
        lat,
        lng,
      } = req.body;

      if (!location?.trim() || !area?.trim() || !size?.trim() || price === undefined || price === "") {
        return res.status(400).json({ message: "Location, Area, Size, and Price are required." });
      }
      if (Number(price) <= 0 || !Number.isFinite(Number(price))) {
        return res.status(400).json({ message: "Price must be a valid positive number." });
      }

      const mainDoc = req.files?.document?.[0];
      if (!mainDoc) {
        return res.status(400).json({ message: "Primary ownership document/image is required." });
      }

      const supporting = (req.files?.supportingDocuments || []).map((f) => f.filename);

      const normalizedSurvey = String(surveyNumber || "").trim();
      if (normalizedSurvey) {
        const dup = await Land.findOne({ surveyNumber: normalizedSurvey, archived: { $ne: true } });
        if (dup) {
          return res.status(409).json({
            message: `A land record with Survey Number "${normalizedSurvey}" already exists (${dup.landId}).`,
          });
        }
      }

      if (req.user.role === "citizen") {
        const existingPending = await Land.findOne({
          owner: req.user.id,
          addedBy: "citizen",
          archived: { $ne: true },
          location: { $regex: new RegExp(`^${location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
          area: { $regex: new RegExp(`^${area.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
          size: size.trim(),
          $or: [
            { registrationStatus: { $in: ["pending", "under_review"] } },
            { registrationStatus: { $exists: false }, status: "pending" },
          ],
        });
        if (existingPending) {
          return res.status(409).json({
            message: "You already have a pending registration for this exact property.",
          });
        }
      }

      const validLandTypes = ["residential", "commercial", "agricultural", "industrial", "mixed", "other"];
      const normalizedType = validLandTypes.includes(String(landType || "").toLowerCase())
        ? String(landType).toLowerCase()
        : "residential";

      const isCitizen = req.user.role === "citizen";
      const coordinates = parseOptionalCoordinates(lat, lng);

      const newLand = new Land({
        location: location.trim(),
        area: area.trim(),
        size: size.trim(),
        price: Number(price),
        surveyNumber: normalizedSurvey,
        landType: normalizedType,
        owner: req.user.id,
        status: "pending",
        registrationStatus: isCitizen ? "pending" : "approved",
        document: mainDoc.filename,
        supportingDocuments: supporting,
        addedBy: req.user.role,
        description: String(description || "").trim(),
        city: String(city || location).trim(),
        state: String(state || "").trim(),
        pincode: String(pincode || "").trim(),
        coordinates,
        archived: false,
      });

      await newLand.save();

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: "land_created",
        entityType: "land",
        entityId: newLand._id,
        entityLabel: `${newLand.landId} (${newLand.area}, ${newLand.location})`,
        reason: isCitizen ? "Citizen registration submission" : "Registry land record added",
        metadata: { surveyNumber: normalizedSurvey, landType: normalizedType, price: newLand.price },
      });

      if (isCitizen) {
        await notifyUser({
          recipient: req.user.id,
          role: "citizen",
          category: "registration",
          type: "info",
          title: "Land Registration Submitted",
          message: `Your registration application ${newLand.landId} (${newLand.area}, ${newLand.location}) has been submitted for officer verification.`,
          linkTab: "registrations",
          linkId: newLand._id,
        });

        await notifyRole("officer", {
          category: "registration",
          type: "warning",
          title: "New Land Registration Application",
          message: `Registration ${newLand.landId} (${newLand.area}, ${newLand.location}) requires verification.`,
          linkTab: "registrations",
          linkId: newLand._id,
        });

        await notifyRole("admin", {
          category: "registration",
          type: "info",
          title: "New Citizen Land Registration",
          message: `New registration ${newLand.landId} submitted in ${newLand.location}.`,
          linkTab: "registrations",
          linkId: newLand._id,
        });
      }

      res.status(201).json({
        message: isCitizen
          ? "Land registration application submitted for verification."
          : "Land record added to registry.",
        land: newLand,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          message: "Duplicate Survey Number or Land ID detected. Please verify your details.",
        });
      }
      console.error("Add land error:", err);
      res.status(500).json({ message: err.message || "Error adding land" });
    }
  }
);

// ================= UPDATE LAND (OFFICER / ADMIN) =================
router.put(
  "/update/:id",
  auth,
  requireRole("officer", "admin"),
  upload.single("document"),
  handleUploadError,
  async (req, res) => {
    try {
      const land = await Land.findById(req.params.id);
      if (!land) return res.status(404).json({ message: "Land not found" });

      const before = {
        location: land.location,
        area: land.area,
        size: land.size,
        price: land.price,
      };

      const { location, area, size, price, surveyNumber, landType, description, city, state, pincode, lat, lng } = req.body;
      if (location) land.location = location.trim();
      if (area) land.area = area.trim();
      if (size) land.size = size.trim();
      if (price !== undefined && price !== "") land.price = Number(price);
      if (surveyNumber !== undefined) land.surveyNumber = String(surveyNumber).trim();
      if (landType && ["residential", "commercial", "agricultural", "industrial", "mixed", "other"].includes(landType)) {
        land.landType = landType;
      }
      if (description !== undefined) land.description = description;
      if (city !== undefined) land.city = city;
      if (state !== undefined) land.state = state;
      if (pincode !== undefined) land.pincode = pincode;
      if (lat !== undefined || lng !== undefined) {
        const coords = parseOptionalCoordinates(lat, lng);
        if (coords.lat !== null && coords.lng !== null) land.coordinates = coords;
      }
      if (req.file) land.document = req.file.filename;
      await land.save();

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: "land_updated",
        entityType: "land",
        entityId: land._id,
        entityLabel: `${land.landId} (${land.area}, ${land.location})`,
        reason: req.body.reason || "Land record updated",
        metadata: { before, after: { location: land.location, area: land.area, size: land.size, price: land.price } },
      });

      res.json({ message: "Land Updated", land });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: "Survey number already belongs to another land record." });
      }
      res.status(500).json({ message: "Error updating land" });
    }
  }
);

// ================= SAFE ARCHIVE / DEACTIVATE LAND (OFFICER / ADMIN) =================
router.put("/:id/archive", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }
    const { reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ message: "Please provide a reason for archiving this land record." });
    }

    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ message: "Land not found" });
    if (land.archived) return res.status(400).json({ message: "This land record is already archived." });

    // Prevent archiving an allocated parcel with active pending transfer
    const pendingTransfer = await Transfer.countDocuments({ landId: land._id, status: "pending" });
    if (pendingTransfer > 0) {
      return res.status(409).json({
        message: "Cannot archive this land while a transfer request is still pending. Resolve it first.",
      });
    }

    land.archived = true;
    land.archivedReason = String(reason).trim();
    land.archivedBy = req.user.id;
    land.archivedAt = new Date();
    await land.save();

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "land_archived",
      entityType: "land",
      entityId: land._id,
      entityLabel: `${land.landId} (${land.area}, ${land.location})`,
      reason: String(reason).trim(),
      metadata: { previousStatus: land.status, registrationStatus: land.registrationStatus },
    });

    await notifyRole("admin", {
      category: "system",
      type: "warning",
      title: `Land Archived — ${land.landId}`,
      message: `${req.user.role.toUpperCase()} archived ${land.landId} (${land.location}). Reason: ${String(reason).trim()}`,
      linkTab: "audit",
      linkId: land._id,
    });

    res.json({ message: "Land record archived safely. Ownership history is preserved.", land });
  } catch (err) {
    console.error("Archive land error:", err);
    res.status(500).json({ message: "Error archiving land record" });
  }
});

// ================= RESTORE ARCHIVED LAND (ADMIN ONLY) =================
router.put("/:id/restore", auth, requireRole("admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ message: "Land not found" });

    land.archived = false;
    land.restoredBy = req.user.id;
    land.restoredAt = new Date();
    await land.save();

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "land_restored",
      entityType: "land",
      entityId: land._id,
      entityLabel: `${land.landId} (${land.area}, ${land.location})`,
      reason: req.body?.reason || "Restored by administrator",
    });

    res.json({ message: "Land record restored from archive.", land });
  } catch (err) {
    res.status(500).json({ message: "Error restoring land record" });
  }
});

// ================= SAFE DELETE LAND (WITH HISTORY & WORKFLOW PROTECTION) =================
router.delete("/:id", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid land ID" });
    }
    const reason = String(req.body?.reason || req.query?.reason || "").trim();
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ message: "Land not found" });

    // Rule 1: Approved/allocated land records CANNOT be permanently deleted by officers
    if ((land.status === "owned" || land.allocatedTo) && req.user.role !== "admin") {
      return res.status(403).json({
        message: "Approved and allocated land records cannot be permanently deleted by an officer. Use Archive/Deactivate instead to preserve ownership history.",
      });
    }

    // Rule 2: Prevent deleting records linked to active or approved ownership/transfer workflows
    const [activeOrApprovedReqs, activeOrApprovedTransfers] = await Promise.all([
      OwnershipRequest.countDocuments({
        land: land._id,
        status: { $in: ["pending", "under_review", "approved"] },
      }),
      Transfer.countDocuments({
        landId: land._id,
        status: { $in: ["pending", "approved"] },
      }),
    ]);

    if (activeOrApprovedReqs > 0 || activeOrApprovedTransfers > 0) {
      return res.status(409).json({
        message:
          "Cannot permanently delete a land record linked to active or approved ownership/transfer history. Archive it instead to preserve legal records.",
      });
    }

    // Preserve snapshots on any historical rejected requests
    await OwnershipRequest.updateMany(
      { land: land._id },
      {
        $set: {
          landSnapshot: {
            landId: land.landId,
            location: land.location,
            area: land.area,
            size: land.size,
            price: land.price,
            surveyNumber: land.surveyNumber,
          },
          land: null,
        },
      }
    );

    const label = `${land.landId} (${land.area}, ${land.location})`;
    const metadata = {
      landId: land.landId,
      surveyNumber: land.surveyNumber,
      location: land.location,
      area: land.area,
      size: land.size,
      price: land.price,
      previousStatus: land.status,
      addedBy: land.addedBy,
    };

    await Land.findByIdAndDelete(req.params.id);

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "land_deleted",
      entityType: "land",
      entityId: req.params.id,
      entityLabel: label,
      reason: reason || "Removed incorrect or duplicate unverified record",
      metadata,
    });

    await notifyRole("admin", {
      category: "system",
      type: "warning",
      title: `Land Record Deleted — ${land.landId}`,
      message: `${req.user.role.toUpperCase()} permanently removed ${label}. Reason: ${reason || "Not specified"}`,
      linkTab: "audit",
      linkId: req.params.id,
    });

    res.json({ message: "Land record deleted and logged in audit trail." });
  } catch (err) {
    console.error("Delete land error:", err);
    res.status(500).json({ message: "Error deleting land" });
  }
});

export default router;
