import express from "express";
import { login, register, addOfficer, verifyLoginOtp, resendLoginOtp } from "../controllers/authController.js";
import { forgotPassword, verifyOtp, resetPassword } from "../controllers/forgotPasswordController.js";
import auth, { requireRole } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/verify-login-otp", verifyLoginOtp);
router.post("/resend-login-otp", resendLoginOtp);

// Password reset endpoints (existing controller)
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);

// Strictly admin-only officer creation
router.post("/add-officer", auth, requireRole("admin"), addOfficer);

export default router;
