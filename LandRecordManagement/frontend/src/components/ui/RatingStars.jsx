import React, { useState } from "react";
import { Star, X } from "lucide-react";

export default function RatingStars({
  value = 0,
  onChange,
  interactive = false,
  size = 18,
  showValue = false,
  allowClear = false,
}) {
  const [hovered, setHovered] = useState(0);
  const display = interactive && hovered > 0 ? hovered : Number(value) || 0;

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <div
        style={{ display: "inline-flex", alignItems: "center", gap: interactive ? 4 : 2 }}
        onMouseLeave={() => interactive && setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const full = display >= star;
          const half = !full && display >= star - 0.5;
          return (
            <button
              key={star}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onChange?.(star)}
              onMouseEnter={() => interactive && setHovered(star)}
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
              style={{
                background: "none",
                border: "none",
                padding: interactive ? 2 : 0,
                cursor: interactive ? "pointer" : "default",
                position: "relative",
                display: "inline-flex",
                transform: interactive && hovered === star ? "scale(1.18)" : "scale(1)",
                transition: "transform 0.15s ease",
              }}
            >
              {/* Base empty star */}
              <Star
                size={size}
                color={full || half ? "#E8BD08" : "#CBD6D2"}
                fill={full ? "#E8BD08" : "none"}
                strokeWidth={1.8}
              />
              {/* Half-fill overlay */}
              {half && (
                <span
                  style={{
                    position: "absolute",
                    left: interactive ? 2 : 0,
                    top: interactive ? 2 : 0,
                    width: size / 2,
                    height: size,
                    overflow: "hidden",
                    display: "inline-flex",
                  }}
                >
                  <Star size={size} color="#E8BD08" fill="#E8BD08" strokeWidth={1.8} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {showValue && (
        <span style={{ fontSize: Math.max(12, size - 4), fontWeight: 700, color: "var(--ls-charcoal)", marginLeft: 3 }}>
          {Number(value) > 0 ? Number(value).toFixed(1) : "—"}
        </span>
      )}

      {interactive && allowClear && value > 0 && (
        <button
          type="button"
          onClick={() => onChange?.(0)}
          title="Clear rating"
          style={{
            marginLeft: 6,
            background: "var(--ls-surface-alt)",
            border: "1px solid var(--ls-border)",
            color: "var(--ls-grey)",
            borderRadius: 999,
            padding: "2px 8px",
            fontSize: 11,
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
          }}
        >
          <X size={11} /> Clear
        </button>
      )}
    </div>
  );
}
