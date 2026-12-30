
import Transfer from "../models/Transfer.js";
import Land from "../models/Land.js";
import User from "../models/User.js";

// ✅ Apply Transfer (Citizen only)
export const applyTransfer = async (req, res) => {
  try {
    const { landId, currentOwnerName, newOwnerName, newOwnerEmail, reason, date } = req.body;

    // ❌ DOCUMENT REQUIRED
    if (!req.file) {
      return res.status(400).json({ message: "Please upload required document" });
    }

    // ✅ DUPLICATE CHECK — prevent multiple pending transfers for same land
    const existing = await Transfer.findOne({
      userId: req.user.id,
      landId,
      status: "pending",
    });

    if (existing) {
      return res.status(400).json({ message: "A transfer request for this land is already pending" });
    }

    const transfer = new Transfer({
      userId:           req.user.id,
      landId,
      currentOwnerName,
      newOwnerName,
      newOwnerEmail:    newOwnerEmail || "",
      reason:           reason || "",
      date,
      document:         req.file.filename,
      status:           "pending",
    });

    await transfer.save();

    res.status(201).json({ message: "Transfer Applied Successfully", transfer });

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error applying transfer" });
  }
};


// ✅ Get All Transfers (Officer/Admin)
export const getTransfers = async (req, res) => {
  try {
    const transfers = await Transfer.find()
      .populate("userId",  "name email")
      .populate("landId")
      .sort({ createdAt: -1 });

    res.json(transfers);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error fetching transfers" });
  }
};


// ✅ Get My Transfers (Citizen — sent by this user)
export const getMyTransfers = async (req, res) => {
  try {
    const transfers = await Transfer.find({ userId: req.user.id })
      .populate("userId",  "name email")
      .populate("landId")
      .sort({ createdAt: -1 });

    res.json(transfers);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error fetching user transfers" });
  }
};


// ✅ Get Received Transfers (Citizen — where newOwnerEmail matches this user)
export const getReceivedTransfers = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("email");
    if (!user) return res.status(404).json({ message: "User not found" });

    const transfers = await Transfer.find({ newOwnerEmail: user.email })
      .populate("userId",  "name email")
      .populate("landId")
      .sort({ createdAt: -1 });

    res.json(transfers);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error fetching received transfers" });
  }
};


// ✅ Update Transfer Status (Officer/Admin)
export const updateTransferStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const transfer = await Transfer.findById(req.params.id).populate("landId");

    if (!transfer) {
      return res.status(404).json({ message: "Transfer not found" });
    }

    // ── APPROVED ──────────────────────────────────────────────────────────────
    if (status === "approved") {
      // Find buyer by email in User collection
      const buyer = await User.findOne({ email: transfer.newOwnerEmail });

      if (!buyer) {
        return res.status(404).json({
          message: `Buyer with email "${transfer.newOwnerEmail}" not found in system. Cannot approve transfer.`,
        });
      }

      // Update land owner to buyer
      await Land.findByIdAndUpdate(transfer.landId._id, {
        owner: buyer._id,
      });

      transfer.status = "approved";
      await transfer.save();

      return res.json({
        message: `Transfer approved. Land ownership transferred to ${buyer.name} (${buyer.email}).`,
        transfer,
      });
    }

    // ── REJECTED ──────────────────────────────────────────────────────────────
    if (status === "rejected") {
      // Land owner stays the same — no change to Land document
      transfer.status = "rejected";
      await transfer.save();

      return res.json({
        message: "Transfer rejected. Land ownership remains with the original owner.",
        transfer,
      });
    }

    // ── OTHER STATUS (pending etc.) ───────────────────────────────────────────
    transfer.status = status;
    await transfer.save();

    res.json({ message: "Status updated", transfer });

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error updating status" });
  }
};