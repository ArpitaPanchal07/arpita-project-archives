import React from "react";

const STATUS_MAP = {
  pending: {
    label: "Pending",
    bg: "#FFFBEB",
    color: "#B45309",
    border: "#FDE68A",
    dot: "#D97706",
  },
  new: {
    label: "New",
    bg: "#FFFBEB",
    color: "#B45309",
    border: "#FDE68A",
    dot: "#D97706",
  },
  under_review: {
    label: "Under Review",
    bg: "#EFF6FF",
    color: "#1D4ED8",
    border: "#BFDBFE",
    dot: "#2563EB",
  },
  assigned: {
    label: "Assigned",
    bg: "#EFF6FF",
    color: "#1D4ED8",
    border: "#BFDBFE",
    dot: "#2563EB",
  },
  in_progress: {
    label: "In Progress",
    bg: "#EFF6FF",
    color: "#1D4ED8",
    border: "#BFDBFE",
    dot: "#2563EB",
  },
  awaiting_citizen_response: {
    label: "Awaiting Reply",
    bg: "#EFF6FF",
    color: "#1D4ED8",
    border: "#BFDBFE",
    dot: "#2563EB",
  },
  available: {
    label: "Available",
    bg: "#EEF5F3",
    color: "#3F6D61",
    border: "#C3DBD4",
    dot: "#619386",
  },
  approved: {
    label: "Approved",
    bg: "#ECFDF5",
    color: "#15803D",
    border: "#A7F3D0",
    dot: "#16A34A",
  },
  resolved: {
    label: "Resolved",
    bg: "#ECFDF5",
    color: "#15803D",
    border: "#A7F3D0",
    dot: "#16A34A",
  },
  closed: {
    label: "Closed",
    bg: "#F3F4F6",
    color: "#4B5563",
    border: "#E5E7EB",
    dot: "#6B7280",
  },
  owned: {
    label: "Allocated",
    bg: "#ECFDF5",
    color: "#15803D",
    border: "#A7F3D0",
    dot: "#16A34A",
  },
  rejected: {
    label: "Rejected",
    bg: "#FEF2F2",
    color: "#B91C1C",
    border: "#FECACA",
    dot: "#DC2626",
  },
  flagged: {
    label: "Flagged",
    bg: "#FFFBEB",
    color: "#B45309",
    border: "#FDE68A",
    dot: "#D97706",
  },
  hidden: {
    label: "Hidden",
    bg: "#F0F4F3",
    color: "#586D69",
    border: "#D5DFDC",
    dot: "#586D69",
  },
  archived: {
    label: "Archived",
    bg: "#F3F4F6",
    color: "#4B5563",
    border: "#E5E7EB",
    dot: "#6B7280",
  },
};

export default function StatusBadge({ status = "pending", label }) {
  const key = String(status || "pending").toLowerCase().replace(/\s+/g, "_");
  const s = STATUS_MAP[key] || {
    label: status || "Unknown",
    bg: "#F3F4F6",
    color: "#4B5563",
    border: "#E5E7EB",
    dot: "#6B7280",
  };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        letterSpacing: "0.01em",
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: s.dot,
          flexShrink: 0,
        }}
      />
      {label || s.label}
    </span>
  );
}
