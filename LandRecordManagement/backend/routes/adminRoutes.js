import express from "express";
import { adminPanel, getRequestStats, getAnalytics } from "../controllers/adminController.js";
import auth, { requireRole } from "../middleware/auth.js";

const router = express.Router();

// Strictly admin only for all /api/admin endpoints
router.use(auth, requireRole("admin"));

router.get("/", adminPanel);
router.get("/request-stats", getRequestStats);
router.get("/analytics", getAnalytics);

export default router;
