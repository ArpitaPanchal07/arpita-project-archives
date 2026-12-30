// Canonical availability filter shared by both public Explore Lands
// and authenticated Citizen Explore Lands so logging in NEVER hides available lands.
export const AVAILABLE_LAND_FILTER = {
  archived: { $ne: true },
  status: "pending",
  $or: [
    { registrationStatus: "approved" },
    // Preserve backward compatibility for pre-existing legacy land records
    // created before the registrationStatus field existed.
    { registrationStatus: { $exists: false } },
    { registrationStatus: null },
  ],
};

export const normalizeRegistrationStatus = (land) => {
  if (land.registrationStatus) return land.registrationStatus;
  if (land.status === "owned") return "approved";
  if (land.status === "rejected") return "rejected";
  if (land.status === "under_review") return "under_review";
  return "pending";
};
