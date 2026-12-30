import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ currentPage, totalPages, onPageChange, totalItems, pageSize }) {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  const delta = 1;
  const left = currentPage - delta;
  const right = currentPage + delta + 1;
  let prev = null;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= left && i < right)) {
      if (prev && i - prev > 1) pages.push("...");
      pages.push(i);
      prev = i;
    }
  }

  const start = totalItems ? Math.min((currentPage - 1) * pageSize + 1, totalItems) : 0;
  const end = totalItems ? Math.min(currentPage * pageSize, totalItems) : 0;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 12,
        padding: "14px 20px",
        borderTop: "1px solid var(--ls-border)",
        background: "var(--ls-surface)",
        borderRadius: "0 0 var(--ls-radius-md) var(--ls-radius-md)",
      }}
    >
      <span style={{ fontSize: 12.5, color: "var(--ls-grey)" }}>
        Showing <strong style={{ color: "var(--ls-charcoal)" }}>{start}–{end}</strong> of{" "}
        <strong style={{ color: "var(--ls-charcoal)" }}>{totalItems}</strong>
      </span>

      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button
          className="ls-icon-btn"
          style={{ width: 34, height: 34 }}
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>

        {pages.map((p, idx) =>
          p === "..." ? (
            <span key={`d-${idx}`} style={{ padding: "0 6px", color: "var(--ls-grey-light)" }}>
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              style={{
                minWidth: 34,
                height: 34,
                padding: "0 10px",
                borderRadius: 8,
                border: `1px solid ${currentPage === p ? "var(--ls-charcoal)" : "var(--ls-border)"}`,
                background: currentPage === p ? "var(--ls-charcoal)" : "#FFFFFF",
                color: currentPage === p ? "#FFFFFF" : "var(--ls-charcoal)",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                transition: "var(--ls-transition)",
              }}
            >
              {p}
            </button>
          )
        )}

        <button
          className="ls-icon-btn"
          style={{ width: 34, height: 34 }}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
