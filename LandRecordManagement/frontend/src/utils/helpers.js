export const API_ORIGIN = "http://localhost:5000";

export const getFileUrl = (filename) => {
  if (!filename) return "";
  if (/^https?:\/\//i.test(filename)) return filename;
  return `${API_ORIGIN}/uploads/${filename}`;
};

export const isPdfFile = (filename) => {
  if (!filename) return false;
  return /\.pdf(\?|$)/i.test(String(filename));
};

export const isImageFile = (filename) => {
  if (!filename) return false;
  return /\.(jpe?g|png|webp|gif|bmp)(\?|$)/i.test(String(filename));
};

export const formatINR = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return `₹${num.toLocaleString("en-IN")}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatTime = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

export const relativeTime = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(dateStr);
};

export const buildFullLocationQuery = (land) => {
  if (!land) return "";
  const hasCoords =
    land.coordinates &&
    Number.isFinite(Number(land.coordinates.lat)) &&
    Number.isFinite(Number(land.coordinates.lng)) &&
    land.coordinates.lat !== null &&
    land.coordinates.lng !== null;
  if (hasCoords) {
    return `${land.coordinates.lat},${land.coordinates.lng}`;
  }
  const parts = [land.area, land.location || land.city, land.state, land.pincode].filter(Boolean);
  return parts.join(", ");
};

export const hasExactCoordinates = (land) => {
  return Boolean(
    land?.coordinates &&
      land.coordinates.lat !== null &&
      land.coordinates.lng !== null &&
      land.coordinates.lat !== undefined &&
      land.coordinates.lng !== undefined &&
      Number.isFinite(Number(land.coordinates.lat)) &&
      Number.isFinite(Number(land.coordinates.lng))
  );
};

export const getGoogleMapsEmbedUrl = (land) => {
  const q = buildFullLocationQuery(land);
  if (!q) return "";
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=${hasExactCoordinates(land) ? 16 : 14}&ie=UTF8&iwloc=&output=embed`;
};

export const getGoogleMapsSearchUrl = (land) => {
  const q = buildFullLocationQuery(land);
  if (!q) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
};

export const getGoogleMapsDirectionsUrl = (land) => {
  const q = buildFullLocationQuery(land);
  if (!q) return "";
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
};

// Safe recently viewed lands tracker (stored per user in localStorage)
const RECENT_KEY_PREFIX = "ls_recent_lands_";

export const recordRecentlyViewed = (land, userId = "guest") => {
  if (!land?._id) return;
  try {
    const key = `${RECENT_KEY_PREFIX}${userId || "guest"}`;
    const prev = JSON.parse(localStorage.getItem(key) || "[]");
    const compact = {
      _id: land._id,
      landId: land.landId,
      location: land.location,
      area: land.area,
      size: land.size,
      price: land.price,
      status: land.status,
      document: land.document,
      viewedAt: new Date().toISOString(),
    };
    const next = [compact, ...prev.filter((item) => item._id !== land._id)].slice(0, 6);
    localStorage.setItem(key, JSON.stringify(next));
  } catch (_) {}
};

export const getRecentlyViewed = (userId = "guest") => {
  try {
    const key = `${RECENT_KEY_PREFIX}${userId || "guest"}`;
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch (_) {
    return [];
  }
};

export const exportToCSV = (filename, headers, rows) => {
  const escape = (val) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
