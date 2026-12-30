import Land from "../models/Land.js";
import OwnershipRequest from "../models/OwnershipRequest.js";
import jwt from "jsonwebtoken";

export const addLand = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "No token provided" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    const { location, area, size, price } = req.body;

    if (!location || !area || !size || !price)
      return res.status(400).json({ message: "All fields are required" });

    if (!req.file)
      return res.status(400).json({ message: "Document/Image is required" });

    const land = new Land({
      location,
      area,
      size,
      price,
      document: req.file.filename,
      owner: decoded.id,
      addedBy: decoded.role,
      status: decoded.role === "officer" ? "approved" : "pending",
    });

    await land.save();
    res.status(201).json({ message: "Land Added ✅", land });
  } catch (err) {
    console.error("ADD LAND ERROR:", err);
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ message: "Land ID conflict, please try again" });
    }
    res.status(500).json({ message: "Error adding land" });
  }
};

// ✅ FIXED: Citizens ko approved lands nahi dikhni chahiye
// Officer/Admin ko sab lands dikhao
export const getLands = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    let role = "citizen";

    if (token) {
      try {
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET || "secretkey"
        );
        role = decoded.role;
      } catch (_) {}
    }

    let query = {};

    if (role === "citizen") {
      // ✅ Citizens ko sirf non-approved lands dikho
      // Jab officer kisi land ko approve karta hai, us land ka status "approved" ho jaata hai
      // Isliye wo land citizens ke AllLands se automatically gayab ho jaati hai
      query = { status: { $ne: "approved" } };
    }
    // Officer aur Admin ko sab lands dikhao (query = {} means no filter)

    const lands = await Land
      .find(query)
      .populate("owner", "name email")
      .sort({ _id: -1 });

    res.json(lands);
  } catch (err) {
    res.status(500).json({ message: "Error fetching lands" });
  }
};

export const getLandById = async (req, res) => {
  try {
    const land = await Land.findById(req.params.id).populate(
      "owner",
      "name email"
    );
    if (!land) return res.status(404).json({ message: "Land not found" });
    res.json(land);
  } catch (err) {
    res.status(500).json({ message: "Error fetching land" });
  }
};

export const updateLand = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");

    if (decoded.role !== "officer" && decoded.role !== "admin")
      return res.status(403).json({ message: "Not authorized" });

    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ message: "Land not found" });

    const { location, area, size, price } = req.body;
    if (location) land.location = location;
    if (area) land.area = area;
    if (size) land.size = size;
    if (price) land.price = price;
    if (req.file) land.document = req.file.filename;

    await land.save();
    res.json({ message: "Land Updated ✅", land });
  } catch (err) {
    res.status(500).json({ message: "Error updating land" });
  }
};

export const deleteLand = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");

    if (decoded.role !== "officer" && decoded.role !== "admin")
      return res.status(403).json({ message: "Not allowed" });

    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ message: "Land not found" });

    await OwnershipRequest.updateMany(
      { land: land._id },
      {
        $set: {
          landSnapshot: {
            landId: land.landId,
            location: land.location,
            area: land.area,
            size: land.size,
            price: land.price,
          },
          land: null,
        },
      }
    );

    await Land.findByIdAndDelete(req.params.id);
    res.json({ message: "Land Deleted 🗑" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting land" });
  }
};
