import React from "react";
import { ChevronRight } from "lucide-react";

export default function PageHeader({ eyebrow, title, subtitle, breadcrumbs = [], actions }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 16,
        marginBottom: 26,
      }}
    >
      <div>
        {breadcrumbs.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              color: "var(--ls-grey-light)",
              marginBottom: 8,
              flexWrap: "wrap",
            }}
          >
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight size={13} />}
                {crumb.onClick ? (
                  <button
                    onClick={crumb.onClick}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      color: "var(--ls-grey)",
                      fontSize: 12,
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span
                    style={{
                      color: idx === breadcrumbs.length - 1 ? "var(--ls-charcoal)" : "var(--ls-grey)",
                      fontWeight: idx === breadcrumbs.length - 1 ? 600 : 500,
                    }}
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
        {eyebrow && <div className="ls-eyebrow" style={{ marginBottom: 6 }}>{eyebrow}</div>}
        <h1
          style={{
            margin: 0,
            fontSize: "clamp(24px, 3vw, 32px)",
            fontWeight: 700,
            lineHeight: 1.15,
            color: "var(--ls-charcoal)",
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p style={{ margin: "6px 0 0", color: "var(--ls-grey)", fontSize: 14, maxWidth: 640 }}>
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {actions}
        </div>
      )}
    </div>
  );
}
