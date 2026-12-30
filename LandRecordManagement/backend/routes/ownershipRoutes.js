import express from "express";
import mongoose from "mongoose";
import OwnershipRequest from "../models/OwnershipRequest.js";
import auth, { requireRole } from "../middleware/auth.js";
import Land from "../models/Land.js";
import upload, { handleUploadError } from "../middleware/upload.js";
import { notifyUser, notifyRole } from "../utils/notifications.js";
import { logAudit } from "../utils/audit.js";

const router = express.Router();

const ALLOCATED_REASON = "This land has already been approved for another applicant.";

// ================= APPLY / RE-APPLY FOR OWNERSHIP =================
router.post(
  "/apply/:landId",
  auth,
  upload.single("aadhar"),
  handleUploadError,
  async (req, res) => {
    try {
      if (req.user.role !== "citizen") {
        return res.status(403).json({ message: "Only registered citizens can apply for land ownership." });
      }

      const { landId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(landId)) {
        return res.status(400).json({ message: "Invalid land ID" });
      }

      const { fullName, email, contact, address } = req.body;
      const aadharFile = req.file?.filename;

      if (!fullName?.trim() || !email?.trim() || !address?.trim()) {
        return res.status(400).json({ message: "Full name, email, and address are required." });
      }
      if (!/^[0-9]{10}$/.test(String(contact || ""))) {
        return res.status(400).json({ message: "Invalid mobile number — must be 10 digits." });
      }
      if (!aadharFile) {
        return res.status(400).json({ message: "Aadhaar verification document is required." });
      }

      // Check land exists and is genuinely available
      const land = await Land.findById(landId);
      if (!land || land.archived) {
        return res.status(404).json({ message: "Land record not found or no longer active." });
      }
      if (land.status === "owned" || land.allocatedTo) {
        return res.status(409).json({ message: "This land has already been allocated and is no longer available." });
      }
      if (
        land.status === "rejected" ||
        (land.addedBy === "citizen" && land.registrationStatus && land.registrationStatus !== "approved")
      ) {
        return res.status(400).json({ message: "This land is not currently available for ownership applications." });
      }

      // Double-check OwnershipRequest collection
      const alreadyApproved = await OwnershipRequest.findOne({ land: landId, status: "approved" });
      if (alreadyApproved) {
        return res.status(409).json({ message: ALLOCATED_REASON });
      }

      const existing = await OwnershipRequest.findOne({
        citizen: req.user.id,
        land: landId,
      });

      let savedRequest;
      if (existing) {
        if (existing.status === "pending" || existing.status === "under_review") {
          return res.status(400).json({ message: "Already applied for this land" });
        }
        if (existing.status === "approved") {
          return res.status(400).json({ message: "You already own this land" });
        }
        if (existing.status === "rejected") {
          existing.fullName = fullName.trim();
          existing.email = email.trim().toLowerCase();
          existing.contact = contact.trim();
          existing.address = address.trim();
          existing.aadhar = aadharFile;
          existing.status = "pending";
          existing.rejectionReason = "";
          existing.verificationNotes = "";
          existing.reviewedBy = null;
          existing.reviewedAt = null;
          await existing.save();
          savedRequest = existing;
        }
      } else {
        savedRequest = new OwnershipRequest({
          citizen: req.user.id,
          land: landId,
          landSnapshot: {
            landId: land.landId,
            location: land.location,
            area: land.area,
            size: land.size,
            price: land.price,
            surveyNumber: land.surveyNumber,
          },
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          contact: contact.trim(),
          address: address.trim(),
          aadhar: aadharFile,
          status: "pending",
        });
        await savedRequest.save();
      }

      // Count active competing applicants for officer notification
      const activeCount = await OwnershipRequest.countDocuments({
        land: landId,
        status: { $in: ["pending", "under_review"] },
      });

      await notifyUser({
        recipient: req.user.id,
        role: "citizen",
        category: "ownership",
        type: "info",
        title: "Ownership Application Submitted",
        message: `Your application ${savedRequest.requestId} for ${land.landId} (${land.area}, ${land.location}) is pending officer review.`,
        linkTab: "requests",
        linkId: savedRequest._id,
      });

      if (activeCount >= 2) {
        await notifyRole("officer", {
          category: "ownership",
          type: "warning",
          title: `Multiple Applicants for ${land.landId}`,
          message: `${activeCount} citizens have now applied for ${land.area}, ${land.location} (${land.landId}). Please review grouped claims carefully.`,
          linkTab: "requests",
          linkId: land._id,
        });
      } else {
        await notifyRole("officer", {
          category: "ownership",
          type: "info",
          title: "New Ownership Request",
          message: `${fullName.trim()} applied for ${land.landId} (${land.area}, ${land.location}).`,
          linkTab: "requests",
          linkId: savedRequest._id,
        });
      }

      await notifyRole("admin", {
        category: "ownership",
        type: "info",
        title: "New Ownership Application",
        message: `${fullName.trim()} applied for ${land.landId} (${activeCount} active applicant${activeCount > 1 ? "s" : ""}).`,
        linkTab: "ownership",
        linkId: savedRequest._id,
      });

      res.status(201).json({ message: "Ownership request sent", request: savedRequest });
    } catch (err) {
      console.error("APPLY ERROR:", err);
      res.status(500).json({ message: "Error applying for ownership" });
    }
  }
);

// ================= CITIZEN: GET MY REQUESTS =================
router.get("/my", auth, async (req, res) => {
  try {
    const requests = await OwnershipRequest.find({ citizen: req.user.id })
      .populate("land")
      .populate("reviewedBy", "name fullName email")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Error fetching requests" });
  }
});

// ================= OFFICER / ADMIN: ALL REQUESTS (FLAT) =================
router.get("/all", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    const requests = await OwnershipRequest.find()
      .populate("citizen", "-password -resetOtp -resetOtpExpiry")
      .populate("land")
      .populate("reviewedBy", "name fullName email")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Error fetching requests" });
  }
});

// ================= OFFICER / ADMIN: REQUESTS GROUPED BY LAND =================
router.get("/grouped", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    const requests = await OwnershipRequest.find()
      .populate("citizen", "-password -resetOtp -resetOtpExpiry")
      .populate("land")
      .populate("reviewedBy", "name fullName email")
      .sort({ createdAt: -1 })
      .lean();

    const groupsMap = new Map();

    requests.forEach((r) => {
      const landKey = r.land?._id
        ? String(r.land._id)
        : `snapshot-${r.landSnapshot?.landId || r._id}`;

      if (!groupsMap.has(landKey)) {
        const landInfo = r.land || {
          _id: null,
          landId: r.landSnapshot?.landId || "Archived",
          location: r.landSnapshot?.location || "—",
          area: r.landSnapshot?.area || "—",
          size: r.landSnapshot?.size || "—",
          price: r.landSnapshot?.price || 0,
          surveyNumber: r.landSnapshot?.surveyNumber || "",
          status: "archived",
        };
        groupsMap.set(landKey, {
          groupKey: landKey,
          land: landInfo,
          applicants: [],
          totalApplicants: 0,
          pendingCount: 0,
          underReviewCount: 0,
          approvedCount: 0,
          rejectedCount: 0,
          isAllocated: Boolean(landInfo.status === "owned" || landInfo.allocatedTo),
        });
      }

      const g = groupsMap.get(landKey);
      g.applicants.push(r);
      g.totalApplicants += 1;
      if (r.status === "pending") g.pendingCount += 1;
      else if (r.status === "under_review") g.underReviewCount += 1;
      else if (r.status === "approved") {
        g.approvedCount += 1;
        g.isAllocated = true;
      } else if (r.status === "rejected") g.rejectedCount += 1;
    });

    const groups = Array.from(groupsMap.values()).sort((a, b) => {
      const aActive = a.pendingCount + a.underReviewCount;
      const bActive = b.pendingCount + b.underReviewCount;
      if (bActive !== aActive) return bActive - aActive;
      return b.totalApplicants - a.totalApplicants;
    });

    res.json(groups);
  } catch (err) {
    console.error("GROUPED ERROR:", err);
    res.status(500).json({ message: "Error fetching grouped ownership requests" });
  }
});

// ================= OFFICER / ADMIN: MOVE TO UNDER REVIEW =================
router.put("/review/:id", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }
    const { verificationNotes } = req.body;
    const request = await OwnershipRequest.findById(req.params.id).populate("land");
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (String(request.citizen) === String(req.user.id) && req.user.role === "officer") {
      return res.status(403).json({ message: "Officers cannot review their own application." });
    }
    if (request.status === "approved" || request.status === "rejected") {
      return res.status(409).json({ message: `This request has already been ${request.status}.` });
    }

    request.status = "under_review";
    if (verificationNotes !== undefined) request.verificationNotes = String(verificationNotes).trim();
    request.reviewedBy = req.user.id;
    request.reviewedAt = new Date();
    await request.save();

    const landLabel = request.land?.landId || request.landSnapshot?.landId || "Land";
    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "ownership_reviewed",
      entityType: "ownership_request",
      entityId: request._id,
      entityLabel: `${landLabel} (${request.fullName})`,
      reason: verificationNotes || "Moved to Under Review",
    });

    await notifyUser({
      recipient: request.citizen,
      role: "citizen",
      category: "ownership",
      type: "info",
      title: "Ownership Request Under Review",
      message: `Your application ${request.requestId} for ${landLabel} is currently being reviewed by an officer.`,
      linkTab: "requests",
      linkId: request._id,
    });

    res.json({ message: "Request marked as Under Review", request });
  } catch (err) {
    console.error("REVIEW ERROR:", err);
    res.status(500).json({ message: "Error updating request status" });
  }
});

// ================= OFFICER / ADMIN: CONCURRENCY-SAFE ATOMIC APPROVAL =================
router.put("/approve/:id", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }
    const { verificationNotes } = req.body;

    const request = await OwnershipRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (String(request.citizen) === String(req.user.id) && req.user.role === "officer") {
      return res.status(403).json({ message: "Officers cannot approve their own citizen application." });
    }
    if (!request.land) {
      return res.status(400).json({ message: "Associated land record no longer exists." });
    }
    if (request.status === "approved") {
      return res.status(409).json({ message: "This request has already been approved." });
    }
    if (request.status === "rejected") {
      return res.status(409).json({ message: "Cannot approve an already rejected request." });
    }

    // Attempt atomic conditional claim on the Land document FIRST.
    // MongoDB executes single-document findOneAndUpdate atomically, guaranteeing
    // that under simultaneous requests from multiple officers, ONLY ONE succeeds!
    const claimedLand = await Land.findOneAndUpdate(
      {
        _id: request.land,
        archived: { $ne: true },
        status: { $in: ["pending", "under_review"] },
        allocatedTo: null,
      },
      {
        $set: {
          owner: request.citizen,
          allocatedTo: request.citizen,
          allocatedAt: new Date(),
          status: "owned",
          registrationStatus: "approved",
          reviewedBy: req.user.id,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!claimedLand) {
      // Ensure this losing request is marked rejected if another applicant claimed the land
      const landNow = await Land.findById(request.land).select("status allocatedTo");
      if (landNow && (landNow.status === "owned" || landNow.allocatedTo)) {
        await OwnershipRequest.findOneAndUpdate(
          { _id: request._id, status: { $in: ["pending", "under_review"] } },
          {
            $set: {
              status: "rejected",
              rejectionReason: ALLOCATED_REASON,
              reviewedBy: req.user.id,
              reviewedAt: new Date(),
            },
          }
        );
      }
      return res.status(409).json({ message: ALLOCATED_REASON });
    }

    // Atomically mark winning request as approved
    const winningRequest = await OwnershipRequest.findOneAndUpdate(
      { _id: request._id, status: { $in: ["pending", "under_review"] } },
      {
        $set: {
          status: "approved",
          rejectionReason: "",
          verificationNotes:
            verificationNotes !== undefined ? String(verificationNotes).trim() : request.verificationNotes,
          reviewedBy: req.user.id,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!winningRequest) {
      // Roll back land claim if winning request state changed unexpectedly
      await Land.findByIdAndUpdate(claimedLand._id, {
        $set: { status: "pending", allocatedTo: null, allocatedAt: null },
      });
      return res.status(409).json({ message: "Request status changed concurrently. Please refresh." });
    }

    // Find competing pending/under_review applications so we can notify every affected citizen
    const competing = await OwnershipRequest.find({
      land: claimedLand._id,
      _id: { $ne: winningRequest._id },
      status: { $in: ["pending", "under_review"] },
    }).lean();

    if (competing.length > 0) {
      await OwnershipRequest.updateMany(
        {
          land: claimedLand._id,
          _id: { $ne: winningRequest._id },
          status: { $in: ["pending", "under_review"] },
        },
        {
          $set: {
            status: "rejected",
            rejectionReason: ALLOCATED_REASON,
            reviewedBy: req.user.id,
            reviewedAt: new Date(),
          },
        }
      );

      // Notify each competing applicant clearly
      await Promise.all(
        competing.map((comp) =>
          notifyUser({
            recipient: comp.citizen,
            role: "citizen",
            category: "ownership",
            type: "error",
            title: `Land ${claimedLand.landId} Allocated to Another Applicant`,
            message: `${ALLOCATED_REASON} (${claimedLand.area}, ${claimedLand.location}).`,
            linkTab: "requests",
            linkId: comp._id,
          })
        )
      );
    }

    // Notify approved citizen
    await notifyUser({
      recipient: winningRequest.citizen,
      role: "citizen",
      category: "ownership",
      type: "success",
      title: `Ownership Approved — ${claimedLand.landId}`,
      message: `Congratulations! Your application ${winningRequest.requestId} for ${claimedLand.area}, ${claimedLand.location} has been approved and moved to My Lands.`,
      linkTab: "mylands",
      linkId: claimedLand._id,
    });

    // Notify admins
    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "ownership_approved",
      entityType: "ownership_request",
      entityId: winningRequest._id,
      entityLabel: `${claimedLand.landId} → ${winningRequest.fullName}`,
      reason: `Approved winner; auto-closed ${competing.length} competing application(s).`,
      metadata: { landId: claimedLand.landId, closedCount: competing.length },
    });

    await notifyRole("admin", {
      category: "ownership",
      type: "success",
      title: `Land ${claimedLand.landId} Allocated`,
      message: `Approved ${winningRequest.fullName} (${competing.length} competing request${competing.length === 1 ? "" : "s"} auto-closed).`,
      linkTab: "ownership",
      linkId: winningRequest._id,
    });

    res.json({
      message: `Approved! ${competing.length} competing request(s) automatically closed.`,
      request: winningRequest,
      closedCount: competing.length,
    });
  } catch (err) {
    console.error("APPROVE ERROR:", err);
    res.status(500).json({ message: "Error approving ownership request" });
  }
});

// ================= OFFICER / ADMIN: REJECT (MANDATORY REASON) =================
router.put("/reject/:id", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }
    const { rejectionReason, verificationNotes } = req.body;
    if (!rejectionReason || !String(rejectionReason).trim()) {
      return res.status(400).json({ message: "A rejection reason is required." });
    }

    const request = await OwnershipRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (request.status === "approved") {
      return res.status(409).json({ message: "Cannot reject an already approved ownership request." });
    }

    request.status = "rejected";
    request.rejectionReason = String(rejectionReason).trim();
    if (verificationNotes !== undefined) request.verificationNotes = String(verificationNotes).trim();
    request.reviewedBy = req.user.id;
    request.reviewedAt = new Date();
    await request.save();

    const land = request.land ? await Land.findById(request.land) : null;
    if (land && land.status !== "owned" && !land.allocatedTo) {
      const anyApproved = await OwnershipRequest.findOne({
        land: request.land,
        status: "approved",
      });
      if (!anyApproved && land.status !== "pending") {
        await Land.findByIdAndUpdate(request.land, { status: "pending" });
      }
    }

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "ownership_rejected",
      entityType: "ownership_request",
      entityId: request._id,
      entityLabel: `${land?.landId || request.landSnapshot?.landId || ""} (${request.fullName})`,
      reason: request.rejectionReason,
    });

    await notifyUser({
      recipient: request.citizen,
      role: "citizen",
      category: "ownership",
      type: "error",
      title: `Ownership Request Rejected — ${land?.landId || request.landSnapshot?.landId || ""}`,
      message: `Your application ${request.requestId} was rejected. Reason: ${request.rejectionReason}`,
      linkTab: "requests",
      linkId: request._id,
    });

    res.json({ message: "Ownership request rejected.", request });
  } catch (err) {
    console.error("REJECT ERROR:", err);
    res.status(500).json({ message: "Error rejecting ownership request" });
  }
});

export default router;
