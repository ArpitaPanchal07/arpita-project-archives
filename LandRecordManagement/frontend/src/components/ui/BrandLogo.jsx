import React from "react";

export default function BrandLogo({ variant = "light", compact = false, size = "md" }) {
  const isLight = variant === "light";
  const textColor = isLight ? "#FFFFFF" : "#171E24";
  const subColor = isLight ? "rgba(255,255,255,0.62)" : "#586D69";
  const iconSize = size === "lg" ? 40 : size === "sm" ? 30 : 34;

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 11, userSelect: "none" }}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0 }}
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={isLight ? "rgba(255,255,255,0.1)" : "#171E24"}
          stroke={isLight ? "rgba(232,189,8,0.5)" : "#171E24"}
          strokeWidth="1.2"
        />
        <path
          d="M11 27L20 12L29 27H11Z"
          stroke="#619386"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M15.5 27L20 19.2L24.5 27"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="11.5" r="2.6" fill="#E8BD08" />
      </svg>

      {!compact && (
        <div style={{ lineHeight: 1.05 }}>
          <div
            style={{
              fontFamily: "var(--ls-font-display)",
              fontWeight: 700,
              fontSize: size === "lg" ? 22 : size === "sm" ? 16 : 19,
              color: textColor,
              letterSpacing: "-0.01em",
            }}
          >
            Land<span style={{ color: "#E8BD08" }}>Sphere</span>
          </div>
          <div
            style={{
              fontSize: 9.5,
              fontWeight: 700,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: subColor,
              marginTop: 2,
            }}
          >
            Land Registry
          </div>
        </div>
      )}
    </div>
  );
}
