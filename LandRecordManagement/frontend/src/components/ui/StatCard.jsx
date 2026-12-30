import React from "react";

export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = "sage", // sage | charcoal | mustard | success | danger | info
  onClick,
}) {
  const accents = {
    sage: { bg: "#EEF5F3", color: "#3F6D61", border: "#DCEBE6" },
    charcoal: { bg: "#ECEFF1", color: "#171E24", border: "#D4DCE0" },
    mustard: { bg: "#FFFBEB", color: "#B45309", border: "#FDE68A" },
    success: { bg: "#ECFDF5", color: "#15803D", border: "#A7F3D0" },
    danger: { bg: "#FEF2F2", color: "#B91C1C", border: "#FECACA" },
    info: { bg: "#EFF6FF", color: "#1D4ED8", border: "#BFDBFE" },
  };
  const a = accents[accent] || accents.sage;

  return (
    <div
      onClick={onClick}
      className={`ls-card ${onClick ? "ls-card-hover" : ""}`}
      style={{
        padding: "20px 22px",
        cursor: onClick ? "pointer" : "default",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <span
          style={{
            fontSize: 11.5,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "var(--ls-grey)",
          }}
        >
          {label}
        </span>
        {Icon && (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              background: a.bg,
              color: a.color,
              border: `1px solid ${a.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Icon size={17} />
          </div>
        )}
      </div>

      <div>
        <div
          style={{
            fontSize: 30,
            fontWeight: 800,
            lineHeight: 1.05,
            color: "var(--ls-charcoal)",
            letterSpacing: "-0.025em",
          }}
        >
          {value}
        </div>
        {sublabel && (
          <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 6 }}>
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
}
