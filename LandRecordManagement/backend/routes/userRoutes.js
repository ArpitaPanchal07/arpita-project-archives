import express from "express";
const router = express.Router();

import User from "../models/User.js";
import auth, { requireRole } from "../middleware/auth.js";

const SAFE_USER_SELECT = "-password -resetOtp -resetOtpExpiry";

// GET ALL USERS (strictly admin only)
router.get("/", auth, requireRole("admin"), async (req, res) => {
  try {
    const users = await User.find().select(SAFE_USER_SELECT).sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching users" });
  }
});

// GET ONLY OFFICERS (strictly admin only)
router.get("/officers", auth, requireRole("admin"), async (req, res) => {
  try {
    const officers = await User.find({ role: "officer" }).select(SAFE_USER_SELECT).sort({ createdAt: -1 });
    res.json(officers);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching officers" });
  }
});

// GET MY PROFILE (any authenticated user)
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(SAFE_USER_SELECT);
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching profile" });
  }
});

// GET MY READ NOTIFICATION IDs (all roles)
router.get("/notifications/read-ids", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("readNotifications");
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json({ readNotifications: user.readNotifications || [] });
  } catch (err) {
    res.status(500).json({ msg: "Error fetching read notifications" });
  }
});

// MARK NOTIFICATIONS AS READ (one or many)
router.post("/notifications/mark-read", auth, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ msg: "ids array required" });
    }

    await User.findByIdAndUpdate(req.user.id, {
      $addToSet: { readNotifications: { $each: ids.map(String) } }
    });

    res.json({ success: true, marked: ids.length });
  } catch (err) {
    res.status(500).json({ msg: "Error marking notifications as read" });
  }
});

// UPDATE OWN PROFILE
router.put("/update", auth, async (req, res) => {
  try {
    const { fullName, address, contactNo, city, state, pincode } = req.body;

    if (!fullName || !address || !contactNo || !city || !state || !pincode) {
      return res.status(400).json({ msg: "Please fill all fields" });
    }

    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { fullName, address, contactNo, city, state, pincode },
      { returnDocument: "after", runValidators: true }
    ).select(SAFE_USER_SELECT);

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message || "Error updating profile" });
  }
});

// EDIT OFFICER (strictly admin only)
router.put("/:id", auth, requireRole("admin"), async (req, res) => {
  try {
    const { name, email, contactNo, city, state } = req.body;
    const updatePayload = {};
    if (name !== undefined) updatePayload.name = name;
    if (email !== undefined) updatePayload.email = String(email).trim().toLowerCase();
    if (contactNo !== undefined) updatePayload.contactNo = contactNo;
    if (city !== undefined) updatePayload.city = city;
    if (state !== undefined) updatePayload.state = state;

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      { returnDocument: "after" }
    ).select(SAFE_USER_SELECT);

    if (!updated) return res.status(404).json({ msg: "Officer not found" });

    res.json({ message: "Officer Updated", user: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error updating officer" });
  }
});

// DELETE USER (strictly admin only)
router.delete("/:id", auth, requireRole("admin"), async (req, res) => {
  try {
    const target = await User.findById(req.params.id).select("role");
    if (!target) return res.status(404).json({ msg: "User not found" });
    if (target.role === "admin" && String(target._id) === String(req.user.id)) {
      return res.status(400).json({ msg: "Cannot delete your own admin account" });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ msg: "Error deleting user" });
  }
});

export default router;
