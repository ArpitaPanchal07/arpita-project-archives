import React from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

export default function ConfirmationModal({
  open,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger", // danger | approve | default
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const isApprove = variant === "approve";
  const isDanger = variant === "danger";

  return (
    <div className="ls-modal-backdrop" onClick={onCancel}>
      <div className="ls-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="ls-modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: isApprove
                  ? "var(--ls-success-bg)"
                  : isDanger
                  ? "var(--ls-danger-bg)"
                  : "var(--ls-mustard-tint)",
                color: isApprove
                  ? "var(--ls-success)"
                  : isDanger
                  ? "var(--ls-danger)"
                  : "var(--ls-warning)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isApprove ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
            </div>
            <h4 style={{ margin: 0, fontSize: 17 }}>{title}</h4>
          </div>
          <button onClick={onCancel} className="ls-icon-btn" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div className="ls-modal-body">
          <p style={{ margin: 0, color: "var(--ls-grey)", fontSize: 14, lineHeight: 1.65 }}>
            {message}
          </p>
        </div>

        <div className="ls-modal-footer">
          <button className="ls-btn ls-btn-outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            className={`ls-btn ${
              isApprove ? "ls-btn-sage" : isDanger ? "ls-btn-danger" : "ls-btn-primary"
            }`}
            style={
              isDanger
                ? { background: "var(--ls-danger)", color: "#fff", borderColor: "var(--ls-danger)" }
                : undefined
            }
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
