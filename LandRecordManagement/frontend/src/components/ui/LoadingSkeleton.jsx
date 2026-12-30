import React from "react";

export function SkeletonCardGrid({ count = 6 }) {
  return (
    <div className="ls-grid-props">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-skeleton" style={{ height: 200, borderRadius: 0 }} />
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="ls-skeleton" style={{ height: 14, width: "35%" }} />
            <div className="ls-skeleton" style={{ height: 20, width: "70%" }} />
            <div className="ls-skeleton" style={{ height: 14, width: "55%" }} />
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <div className="ls-skeleton" style={{ height: 36, flex: 1 }} />
              <div className="ls-skeleton" style={{ height: 36, flex: 1 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="ls-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div className="ls-skeleton" style={{ height: 16, width: "12%" }} />
          <div className="ls-skeleton" style={{ height: 16, width: "26%" }} />
          <div className="ls-skeleton" style={{ height: 16, width: "20%" }} />
          <div className="ls-skeleton" style={{ height: 16, width: "16%" }} />
          <div className="ls-skeleton" style={{ height: 28, width: "18%", marginLeft: "auto" }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStats({ count = 4 }) {
  return (
    <div className="ls-grid-stats">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ls-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
            <div className="ls-skeleton" style={{ height: 12, width: "50%" }} />
            <div className="ls-skeleton" style={{ height: 36, width: 36, borderRadius: 10 }} />
          </div>
          <div className="ls-skeleton" style={{ height: 32, width: "40%" }} />
        </div>
      ))}
    </div>
  );
}
