import Notification from "../models/Notification.js";
import User from "../models/User.js";

export const notifyUser = async ({
  recipient,
  role = "citizen",
  category = "system",
  type = "info",
  title,
  message,
  linkTab = "",
  linkId = "",
}) => {
  try {
    if (!recipient || !title || !message) return null;
    return await Notification.create({
      recipient,
      role,
      category,
      type,
      title,
      message,
      linkTab,
      linkId: linkId ? String(linkId) : "",
    });
  } catch (err) {
    console.error("notifyUser error:", err.message);
    return null;
  }
};

export const notifyRole = async (
  role,
  { category = "system", type = "info", title, message, linkTab = "", linkId = "", excludeUserId = null }
) => {
  try {
    const query = { role };
    if (excludeUserId) query._id = { $ne: excludeUserId };
    const users = await User.find(query).select("_id").lean();
    if (!users.length) return [];
    const docs = users.map((u) => ({
      recipient: u._id,
      role,
      category,
      type,
      title,
      message,
      linkTab,
      linkId: linkId ? String(linkId) : "",
    }));
    return await Notification.insertMany(docs);
  } catch (err) {
    console.error("notifyRole error:", err.message);
    return [];
  }
};
