import nodemailer from "nodemailer";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

// ── Transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ─────────────────────────────────────────────
// 1️⃣  SEND OTP
// ─────────────────────────────────────────────
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    console.log("EMAIL_USER:", process.env.EMAIL_USER);
    console.log("EMAIL_PASS:", process.env.EMAIL_PASS ? "SET" : "NOT SET");

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "Email not registered" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = Date.now() + 10 * 60 * 1000;

    user.resetOtp = otp;
    user.resetOtpExpiry = otpExpiry;
    await user.save();

    await transporter.sendMail({
      from: `"LandRecord" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "🔐 Your OTP for Password Reset",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 30px; border-radius: 12px; background: #f0fffe; border: 1px solid #00CED1;">
          <h2 style="color: #006d6f; text-align: center;">🏛 LandRecord</h2>
          <p style="color: #333;">Hello <b>${user.name}</b>,</p>
          <p style="color: #333;">Use the OTP below to reset your password. It is valid for <b>10 minutes</b>.</p>
          <div style="text-align: center; margin: 30px 0;">
            <span style="font-size: 36px; font-weight: bold; letter-spacing: 10px; color: #006d6f; background: #e0ffff; padding: 14px 28px; border-radius: 12px; border: 2px dashed #00CED1;">
              ${otp}
            </span>
          </div>
          <p style="color: #888; font-size: 13px;">If you did not request this, please ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #e0ffff; margin: 20px 0;" />
          <p style="color: #aaa; font-size: 11px; text-align: center;">LandRecord System · Do not reply to this email</p>
        </div>
      `,
    });

    res.json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error("EMAIL ERROR FULL:", err);
    res.status(500).json({ message: "Failed to send OTP", error: err.message });
  }
};

// ─────────────────────────────────────────────
// 2️⃣  VERIFY OTP
// ─────────────────────────────────────────────
const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.resetOtp !== otp)
      return res.status(400).json({ message: "Invalid OTP" });

    if (Date.now() > user.resetOtpExpiry)
      return res.status(400).json({ message: "OTP expired. Please request again." });

    res.json({ message: "OTP verified" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// 3️⃣  RESET PASSWORD
// ─────────────────────────────────────────────
const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.resetOtp !== otp)
      return res.status(400).json({ message: "Invalid OTP" });

    if (Date.now() > user.resetOtpExpiry)
      return res.status(400).json({ message: "OTP expired" });

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetOtp = "";
    user.resetOtpExpiry = null;
    await user.save();

    res.json({ message: "Password reset successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

export { forgotPassword, verifyOtp, resetPassword };