import AuditLog from "../models/AuditLog.js";
import User from "../models/User.js";

export const logAudit = async ({
  actorId,
  actorRole,
  actorName,
  action,
  entityType,
  entityId = "",
  entityLabel = "",
  reason = "",
  metadata = {},
}) => {
  try {
    let name = actorName;
    if (!name && actorId) {
      const u = await User.findById(actorId).select("name fullName email").lean();
      name = u?.fullName || u?.name || u?.email || actorRole || "System";
    }
    return await AuditLog.create({
      actor: actorId,
      actorName: name || "Unknown",
      actorRole: actorRole || "officer",
      action,
      entityType,
      entityId: entityId ? String(entityId) : "",
      entityLabel: String(entityLabel || ""),
      reason: String(reason || "").trim(),
      metadata,
    });
  } catch (err) {
    console.error("logAudit error:", err.message);
    return null;
  }
};
