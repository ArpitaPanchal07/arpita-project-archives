import React from "react";
import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No records found",
  description = "There are no items to display here yet.",
  action,
}) {
  return (
    <div
      className="ls-card"
      style={{
        padding: "56px 28px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: "var(--ls-sage-tint)",
          color: "var(--ls-sage-dark)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 4,
        }}
      >
        <Icon size={26} />
      </div>
      <h4 style={{ margin: 0, fontSize: 17, color: "var(--ls-charcoal)" }}>{title}</h4>
      <p style={{ margin: 0, color: "var(--ls-grey)", fontSize: 13.5, maxWidth: 420 }}>
        {description}
      </p>
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}
