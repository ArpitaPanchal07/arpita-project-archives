

import mongoose from "mongoose";
import dotenv from "dotenv";
import Land from "./models/Land.js";
import OwnershipRequest from "./models/OwnershipRequest.js";

dotenv.config();

const fix = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ MongoDB Connected");

  // ===== FIX LANDS =====
  const lands = await Land.find({ landId: { $exists: false } });
  console.log(`Found ${lands.length} lands without landId`);

  for (let i = 0; i < lands.length; i++) {
    lands[i].landId = `L${101 + i}`;
    await lands[i].save();
    console.log(`✅ Land updated: ${lands[i].landId}`);
  }

  // ===== FIX REQUESTS =====
  const reqs = await OwnershipRequest.find({ requestId: { $exists: false } });
  console.log(`Found ${reqs.length} requests without requestId`);

  for (let i = 0; i < reqs.length; i++) {
    reqs[i].requestId = `R${101 + i}`;
    await reqs[i].save();
    console.log(`✅ Request updated: ${reqs[i].requestId}`);
  }

  console.log(" All IDs fixed successfully!");
  process.exit(0);
};

fix().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
