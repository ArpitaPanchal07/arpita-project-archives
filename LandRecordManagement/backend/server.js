import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import fs from "fs";

import authRoutes from "./routes/authRoutes.js";
import transferRoutes from "./routes/transferRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import landRoutes from "./routes/landRoutes.js";
import ownershipRoutes from "./routes/ownershipRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import inquiryRoutes from "./routes/inquiryRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import User from "./models/User.js";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {
  res.send("LandSphere API is running");
});

// ================= ROUTES =================
app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/transfer", transferRoutes);
app.use("/api/users", userRoutes);
app.use("/api/land", landRoutes);
app.use("/api/ownership", ownershipRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/inquiries", inquiryRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/admin", adminRoutes);

// Global error fallback
app.use((err, req, res, next) => {
  console.error("Unhandled server error:", err.message);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

// ================= ADMIN SEED =================
const createAdmin = async () => {
  try {
    const adminEmail = "landadmin@gmail.com";
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash("landadmin2026", 10);
      await User.create({
        name: "landAdmin",
        email: adminEmail,
        password: hashedPassword,
        role: "admin",
      });
      console.log("Admin created");
    } else {
      console.log("Admin already exists");
    }
  } catch (err) {
    console.error("Admin creation error:", err);
  }
};

// ================= DB CONNECT =================
const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected");
    await createAdmin();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => console.log("MongoDB Connection Error:", err.message));
