import express from "express";
import {
  applyTransfer,
  getTransfers,
  updateTransferStatus,
  getMyTransfers,
  getReceivedTransfers,
} from "../controllers/transferController.js";

import authMiddleware, { requireRole } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// APPLY TRANSFER (Citizen)
router.post(
  "/apply",
  authMiddleware,
  upload.single("document"),
  applyTransfer
);

// GET ALL TRANSFERS (Officer/Admin only)
router.get(
  "/",
  authMiddleware,
  requireRole("officer", "admin"),
  getTransfers
);

// GET MY TRANSFERS — sent by this citizen
router.get(
  "/my",
  authMiddleware,
  getMyTransfers
);

// GET RECEIVED TRANSFERS — where this citizen is the new owner (by email)
router.get(
  "/received",
  authMiddleware,
  getReceivedTransfers
);

// UPDATE STATUS (Officer/Admin only)
router.put(
  "/:id",
  authMiddleware,
  requireRole("officer", "admin"),
  updateTransferStatus
);

export default router;
