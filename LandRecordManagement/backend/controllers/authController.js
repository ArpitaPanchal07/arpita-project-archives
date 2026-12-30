import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import transporter from "../config/mailer.js";

// OTP store (in-memory)
const otpStore = {};

const safeUser = (user) => {
  if (!user) return null;
  const obj = typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete obj.password;
  delete obj.resetOtp;
  delete obj.resetOtpExpiry;
  return obj;
};

const sendOtpEmail = async (user, otp) => {
  await transporter.sendMail({
    from: `"LandSphere" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: "Your LandSphere Login Verification Code",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border-radius:14px;background:#ffffff;border:1px solid #E1E7E5">
        <div style="text-align:center;margin-bottom:20px">
          <span style="display:inline-block;background:#171E24;color:#FFFFFF;font-size:18px;font-weight:700;padding:10px 22px;border-radius:10px;letter-spacing:1px">LAND<span style="color:#E8BD08">SPHERE</span></span>
        </div>
        <p style="color:#171E24;font-size:15px">Hello <b>${user.name}</b>,</p>
        <p style="color:#586D69;font-size:14px;line-height:1.6">Your One-Time Password (OTP) to complete your sign-in is:</p>
        <div style="text-align:center;margin:24px 0">
          <span style="font-size:34px;font-weight:800;letter-spacing:10px;color:#171E24;background:#EEF5F3;border:1.5px solid #619386;padding:12px 24px;border-radius:10px;display:inline-block">${otp}</span>
        </div>
        <p style="color:#586D69;font-size:13px;text-align:center">This code expires in <b>5 minutes</b>. Never share this code with anyone.</p>
      </div>
    `,
  });
};

// ================= REGISTER =================
export const register = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ msg: "All fields are required" });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ msg: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    // Always enforce citizen role on public self-registration
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "citizen",
    });
    res.json({ msg: "Registered successfully", user: safeUser(user) });
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

// ================= LOGIN =================
export const login = async (req, res) => {
  const { email, password, role } = req.body;
  try {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ msg: "User not found" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Invalid password" });
    }
    if (user.role !== role) {
      return res.status(403).json({
        msg: `Access denied! You are not a ${role}`,
      });
    }

    // Citizen requires email OTP verification
    if (role === "citizen") {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      otpStore[normalizedEmail] = {
        otp,
        expiresAt: Date.now() + 5 * 60 * 1000,
      };

      await sendOtpEmail(user, otp);

      return res.json({
        msg: "OTP sent to your email",
        requireOtp: true,
        email: normalizedEmail,
        expiresInSeconds: 300,
      });
    }

    // Admin / Officer direct token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "1d" }
    );
    res.json({ msg: "Login successful", user: safeUser(user), token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};

// ================= RESEND LOGIN OTP =================
export const resendLoginOtp = async (req, res) => {
  const normalizedEmail = String(req.body?.email || "").trim().toLowerCase();
  try {
    if (!normalizedEmail) {
      return res.status(400).json({ msg: "Email is required" });
    }
    const user = await User.findOne({ email: normalizedEmail, role: "citizen" });
    if (!user) {
      return res.status(404).json({ msg: "Account not found" });
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[normalizedEmail] = {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
    };
    await sendOtpEmail(user, otp);
    res.json({ msg: "A new OTP has been sent to your email", expiresInSeconds: 300 });
  } catch (err) {
    console.error("Resend OTP error:", err);
    res.status(500).json({ msg: "Failed to resend OTP" });
  }
};

// ================= VERIFY LOGIN OTP =================
export const verifyLoginOtp = async (req, res) => {
  const normalizedEmail = String(req.body?.email || "").trim().toLowerCase();
  const { otp } = req.body;
  try {
    const record = otpStore[normalizedEmail];
    if (!record) {
      return res.status(400).json({ msg: "OTP not found. Please login again." });
    }
    if (Date.now() > record.expiresAt) {
      delete otpStore[normalizedEmail];
      return res.status(400).json({ msg: "OTP expired. Please request a new code." });
    }
    if (record.otp !== String(otp).trim()) {
      return res.status(400).json({ msg: "Invalid OTP" });
    }

    delete otpStore[normalizedEmail];

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "1d" }
    );

    res.json({ msg: "Login successful", user: safeUser(user), token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};

// ================= ADD OFFICER (ADMIN PANEL) =================
export const addOfficer = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ msg: "Name, email and password are required" });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ msg: "Officer already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const officer = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "officer",
    });
    res.json({ msg: "Officer created successfully", officer: safeUser(officer) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error creating officer" });
  }
};
