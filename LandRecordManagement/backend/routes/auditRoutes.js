import express from "express";
import AuditLog from "../models/AuditLog.js";
import auth, { requireRole } from "../middleware/auth.js";

const router = express.Router();

// GET /api/audit — Strictly admin only
router.get("/", auth, requireRole("admin"), async (req, res) => {
  try {
    const { action, entityType, search, limit } = req.query;
    const query = {};
    if (action && action !== "all") query.action = String(action);
    if (entityType && entityType !== "all") query.entityType = String(entityType);
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { actorName: { $regex: escaped, $options: "i" } },
        { entityLabel: { $regex: escaped, $options: "i" } },
        { reason: { $regex: escaped, $options: "i" } },
        { action: { $regex: escaped, $options: "i" } },
      ];
    }

    const max = Math.min(Number(limit) || 150, 500);
    const logs = await AuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(max)
      .lean();

    res.json(logs);
  } catch (err) {
    console.error("Audit fetch error:", err);
    res.status(500).json({ message: "Error fetching audit logs" });
  }
});

export default router;
