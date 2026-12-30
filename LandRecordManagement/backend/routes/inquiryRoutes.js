import express from "express";
import mongoose from "mongoose";
import Inquiry, { INQUIRY_CATEGORIES, INQUIRY_STATUSES } from "../models/Inquiry.js";
import User from "../models/User.js";
import auth, { optionalAuth, requireRole } from "../middleware/auth.js";
import upload, { handleUploadError } from "../middleware/upload.js";
import { notifyUser, notifyRole } from "../utils/notifications.js";
import { logAudit } from "../utils/audit.js";

const router = express.Router();

const pickAssignedOfficer = async () => {
  const officers = await User.find({ role: "officer" }).select("_id createdAt").sort({ createdAt: 1 }).lean();
  if (!officers.length) return null;

  const counts = await Inquiry.aggregate([
    {
      $match: {
        assignedOfficer: { $in: officers.map((o) => o._id) },
        status: { $in: ["new", "assigned", "in_progress", "awaiting_citizen_response"] },
      },
    },
    { $group: { _id: "$assignedOfficer", openCount: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.openCount]));
  let chosen = officers[0];
  let minOpen = countMap.get(String(chosen._id)) || 0;

  for (const off of officers.slice(1)) {
    const open = countMap.get(String(off._id)) || 0;
    if (open < minOpen) {
      chosen = off;
      minOpen = open;
    }
  }
  return chosen._id;
};

// SUBMIT NEW INQUIRY (PUBLIC OR LOGGED-IN CITIZEN)
router.post("/", optionalAuth, upload.single("attachment"), handleUploadError, async (req, res) => {
  try {
    const { fullName, email, subject, category, relatedLandId, message } = req.body;

    if (!fullName?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return res.status(400).json({ message: "Full Name, Email, Subject, and Message are required." });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    const safeCategory = INQUIRY_CATEGORIES.includes(category) ? category : "General Inquiry";

    let citizenId = null;
    if (req.user?.id && req.user.role === "citizen") {
      citizenId = req.user.id;
    } else {
      const matched = await User.findOne({ email: normalizedEmail, role: "citizen" }).select("_id").lean();
      if (matched) citizenId = matched._id;
    }

    const assignedOfficer = await pickAssignedOfficer();

    const inquiry = await Inquiry.create({
      citizen: citizenId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      subject: subject.trim(),
      category: safeCategory,
      relatedLandId: String(relatedLandId || "").trim(),
      message: message.trim(),
      attachment: req.file?.filename || "",
      assignedOfficer,
      status: assignedOfficer ? "assigned" : "new",
      lastActivityAt: new Date(),
    });

    if (citizenId) {
      await notifyUser({
        recipient: citizenId,
        role: "citizen",
        category: "inquiry",
        type: "info",
        title: `Inquiry Submitted — ${inquiry.inquiryId}`,
        message: `We received your inquiry "${inquiry.subject}". An officer has been assigned to assist you.`,
        linkTab: "inquiries",
        linkId: inquiry._id,
      });
    }

    if (assignedOfficer) {
      await notifyUser({
        recipient: assignedOfficer,
        role: "officer",
        category: "inquiry",
        type: "warning",
        title: `New Assigned Inquiry — ${inquiry.inquiryId}`,
        message: `${inquiry.fullName} submitted "${inquiry.subject}" (${inquiry.category}).`,
        linkTab: "inquiries",
        linkId: inquiry._id,
      });
    }

    await notifyRole("admin", {
      category: "inquiry",
      type: "info",
      title: `New Inquiry — ${inquiry.inquiryId}`,
      message: `${inquiry.fullName} submitted a ${inquiry.category} inquiry.`,
      linkTab: "inquiries",
      linkId: inquiry._id,
    });

    res.status(201).json({
      message: "Your inquiry has been submitted successfully.",
      inquiryId: inquiry.inquiryId,
      status: inquiry.status,
      inquiry,
    });
  } catch (err) {
    console.error("Create inquiry error:", err);
    res.status(500).json({ message: "Error submitting inquiry. Please try again." });
  }
});

// CITIZEN: MY INQUIRIES
router.get("/my", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("email").lean();
    if (!user) return res.status(404).json({ message: "User not found" });

    const inquiries = await Inquiry.find({
      $or: [{ citizen: req.user.id }, { email: user.email }],
    })
      .select("-internalNotes")
      .populate("assignedOfficer", "name fullName")
      .sort({ lastActivityAt: -1, createdAt: -1 });

    res.json(inquiries);
  } catch (err) {
    res.status(500).json({ message: "Error fetching your inquiries" });
  }
});

// OFFICER: ASSIGNED INQUIRIES
router.get("/officer", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const query = {};
    if (req.user.role === "officer") {
      query.assignedOfficer = req.user.id;
    }
    if (status && INQUIRY_STATUSES.includes(status)) query.status = status;
    if (category && INQUIRY_CATEGORIES.includes(category)) query.category = category;
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { inquiryId: { $regex: escaped, $options: "i" } },
        { fullName: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { subject: { $regex: escaped, $options: "i" } },
        { relatedLandId: { $regex: escaped, $options: "i" } },
      ];
    }

    const inquiries = await Inquiry.find(query)
      .populate("assignedOfficer", "name fullName email")
      .sort({ lastActivityAt: -1, createdAt: -1 });

    res.json(inquiries);
  } catch (err) {
    res.status(500).json({ message: "Error fetching inquiries" });
  }
});

// ADMIN: ALL INQUIRIES
router.get("/admin/all", auth, requireRole("admin"), async (req, res) => {
  try {
    const inquiries = await Inquiry.find()
      .populate("assignedOfficer", "name fullName email")
      .sort({ lastActivityAt: -1, createdAt: -1 });
    res.json(inquiries);
  } catch (err) {
    res.status(500).json({ message: "Error fetching all inquiries" });
  }
});

// GET SINGLE INQUIRY (AUTHORIZED ONLY)
router.get("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid inquiry ID" });
    }
    const inquiry = await Inquiry.findById(req.params.id).populate("assignedOfficer", "name fullName email");
    if (!inquiry) return res.status(404).json({ message: "Inquiry not found" });

    const user = await User.findById(req.user.id).select("email").lean();
    const isAdmin = req.user.role === "admin";
    const isAssignedOfficer =
      req.user.role === "officer" && String(inquiry.assignedOfficer?._id || inquiry.assignedOfficer) === String(req.user.id);
    const isOwnerCitizen =
      req.user.role === "citizen" &&
      (String(inquiry.citizen) === String(req.user.id) || (user?.email && inquiry.email === user.email));

    if (!isAdmin && !isAssignedOfficer && !isOwnerCitizen) {
      return res.status(403).json({ message: "You are not authorized to view this inquiry." });
    }

    const obj = inquiry.toObject();
    if (isOwnerCitizen) delete obj.internalNotes;
    res.json(obj);
  } catch (err) {
    res.status(500).json({ message: "Error fetching inquiry" });
  }
});

// TWO-WAY REPLY
router.post("/:id/reply", auth, upload.single("attachment"), handleUploadError, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid inquiry ID" });
    }
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: "Reply message cannot be empty." });
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ message: "Inquiry not found" });

    const user = await User.findById(req.user.id).select("name fullName email role").lean();
    if (!user) return res.status(401).json({ message: "User not found" });

    const isAdmin = req.user.role === "admin";
    const isAssignedOfficer =
      req.user.role === "officer" && String(inquiry.assignedOfficer) === String(req.user.id);
    const isOwnerCitizen =
      req.user.role === "citizen" &&
      (String(inquiry.citizen) === String(req.user.id) || inquiry.email === user.email);

    if (!isAdmin && !isAssignedOfficer && !isOwnerCitizen) {
      return res.status(403).json({ message: "Not authorized to reply to this inquiry." });
    }

    const reply = {
      sender: req.user.id,
      senderRole: req.user.role,
      senderName: user.fullName || user.name || req.user.role,
      message: String(message).trim(),
      attachment: req.file?.filename || "",
    };

    inquiry.replies.push(reply);
    inquiry.lastActivityAt = new Date();

    if (req.user.role === "officer" || req.user.role === "admin") {
      if (!["resolved", "closed"].includes(inquiry.status)) {
        inquiry.status = "awaiting_citizen_response";
      }
      if (inquiry.citizen) {
        await notifyUser({
          recipient: inquiry.citizen,
          role: "citizen",
          category: "inquiry",
          type: "success",
          title: `New Reply on ${inquiry.inquiryId}`,
          message: `${reply.senderName} replied to "${inquiry.subject}".`,
          linkTab: "inquiries",
          linkId: inquiry._id,
        });
      }
    } else {
      inquiry.status = "in_progress";
      if (inquiry.assignedOfficer) {
        await notifyUser({
          recipient: inquiry.assignedOfficer,
          role: "officer",
          category: "inquiry",
          type: "warning",
          title: `Citizen Replied — ${inquiry.inquiryId}`,
          message: `${reply.senderName} added a follow-up reply to "${inquiry.subject}".`,
          linkTab: "inquiries",
          linkId: inquiry._id,
        });
      }
    }

    await inquiry.save();

    const populated = await Inquiry.findById(inquiry._id).populate("assignedOfficer", "name fullName email");
    const obj = populated.toObject();
    if (isOwnerCitizen) delete obj.internalNotes;

    res.json({ message: "Reply sent successfully.", inquiry: obj });
  } catch (err) {
    console.error("Reply error:", err);
    res.status(500).json({ message: "Error sending reply" });
  }
});

// OFFICER / ADMIN: ADD INTERNAL NOTE
router.post("/:id/note", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    const { note } = req.body;
    if (!note || !String(note).trim()) {
      return res.status(400).json({ message: "Internal note cannot be empty." });
    }
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ message: "Inquiry not found" });

    if (req.user.role === "officer" && String(inquiry.assignedOfficer) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized to add notes to this inquiry." });
    }

    const user = await User.findById(req.user.id).select("name fullName").lean();
    inquiry.internalNotes.push({
      author: req.user.id,
      authorName: user?.fullName || user?.name || "Officer",
      note: String(note).trim(),
    });
    inquiry.lastActivityAt = new Date();
    await inquiry.save();

    const populated = await Inquiry.findById(inquiry._id).populate("assignedOfficer", "name fullName email");
    res.json({ message: "Internal note added.", inquiry: populated });
  } catch (err) {
    res.status(500).json({ message: "Error saving note" });
  }
});

// OFFICER / ADMIN: UPDATE INQUIRY STATUS
router.put("/:id/status", auth, requireRole("officer", "admin"), async (req, res) => {
  try {
    const { status } = req.body;
    if (!INQUIRY_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid inquiry status." });
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ message: "Inquiry not found" });

    if (req.user.role === "officer" && String(inquiry.assignedOfficer) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized to update this inquiry." });
    }

    inquiry.status = status;
    inquiry.lastActivityAt = new Date();
    await inquiry.save();

    if (inquiry.citizen) {
      await notifyUser({
        recipient: inquiry.citizen,
        role: "citizen",
        category: "inquiry",
        type: status === "resolved" ? "success" : "info",
        title: `Inquiry ${inquiry.inquiryId} Updated`,
        message: `Your inquiry "${inquiry.subject}" status is now ${status.replace(/_/g, " ")}.`,
        linkTab: "inquiries",
        linkId: inquiry._id,
      });
    }

    const populated = await Inquiry.findById(inquiry._id).populate("assignedOfficer", "name fullName email");
    res.json({ message: "Inquiry status updated.", inquiry: populated });
  } catch (err) {
    res.status(500).json({ message: "Error updating inquiry status" });
  }
});

// ADMIN: ASSIGN / REASSIGN OFFICER
router.put("/:id/assign", auth, requireRole("admin"), async (req, res) => {
  try {
    const { officerId } = req.body;
    if (!officerId || !mongoose.Types.ObjectId.isValid(officerId)) {
      return res.status(400).json({ message: "Valid officer ID is required." });
    }
    const officer = await User.findOne({ _id: officerId, role: "officer" }).select("name fullName email");
    if (!officer) return res.status(404).json({ message: "Officer not found." });

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ message: "Inquiry not found." });

    inquiry.assignedOfficer = officer._id;
    if (inquiry.status === "new") inquiry.status = "assigned";
    inquiry.lastActivityAt = new Date();
    await inquiry.save();

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "inquiry_reassigned",
      entityType: "inquiry",
      entityId: inquiry._id,
      entityLabel: `${inquiry.inquiryId} → ${officer.fullName || officer.name}`,
      reason: "Assigned/reassigned by admin",
    });

    await notifyUser({
      recipient: officer._id,
      role: "officer",
      category: "inquiry",
      type: "warning",
      title: `Inquiry Assigned — ${inquiry.inquiryId}`,
      message: `Admin assigned inquiry "${inquiry.subject}" from ${inquiry.fullName} to you.`,
      linkTab: "inquiries",
      linkId: inquiry._id,
    });

    const populated = await Inquiry.findById(inquiry._id).populate("assignedOfficer", "name fullName email");
    res.json({ message: `Assigned to ${officer.fullName || officer.name}.`, inquiry: populated });
  } catch (err) {
    res.status(500).json({ message: "Error assigning officer" });
  }
});

export default router;
