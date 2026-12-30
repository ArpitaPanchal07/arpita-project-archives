import express from "express";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// GET /api/notifications — Logged-in user's persistent notifications
router.get("/", auth, async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user.id })
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    res.status(500).json({ message: "Error fetching notifications" });
  }
});

// PUT /api/notifications/read-all — Mark all read
router.put("/read-all", auth, async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, read: false },
      { $set: { read: true, readAt: new Date() } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Error marking all notifications read" });
  }
});

// PUT /api/notifications/:id/read — Mark single notification read
router.put("/:id/read", auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid notification ID" });
    }
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user.id },
      { $set: { read: true, readAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!notif) return res.status(404).json({ message: "Notification not found" });
    res.json({ success: true, notification: notif });
  } catch (err) {
    res.status(500).json({ message: "Error marking notification read" });
  }
});

export default router;
