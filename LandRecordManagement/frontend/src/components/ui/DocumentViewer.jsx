import React, { useEffect } from "react";
import { X, Download, ExternalLink, FileText, Image as ImageIcon } from "lucide-react";
import { getFileUrl, isPdfFile } from "../../utils/helpers";

export default function DocumentViewer({ open, filename, title = "Document Preview", onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !filename) return null;

  const url = getFileUrl(filename);
  const pdf = isPdfFile(filename);

  return (
    <div className="ls-modal-backdrop" onClick={onClose}>
      <div
        className="ls-modal ls-modal-xl"
        style={{ height: "88vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ls-modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "var(--ls-sage-tint)",
                color: "var(--ls-sage-dark)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {pdf ? <FileText size={18} /> : <ImageIcon size={18} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--ls-charcoal)" }}>
                {title}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--ls-grey)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  maxWidth: 420,
                }}
              >
                {pdf ? "PDF Document" : "Image File"} · {filename}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="ls-btn ls-btn-outline ls-btn-sm"
            >
              <ExternalLink size={14} /> Open
            </a>
            <a
              href={url}
              download={filename}
              className="ls-btn ls-btn-primary ls-btn-sm"
            >
              <Download size={14} /> Download
            </a>
            <button
              onClick={onClose}
              className="ls-icon-btn"
              aria-label="Close document viewer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div
          className="ls-modal-body"
          style={{
            padding: 0,
            background: "#171E24",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {pdf ? (
            <iframe
              src={url}
              title={title}
              style={{ width: "100%", height: "100%", border: "none", background: "#fff" }}
            />
          ) : (
            <img
              src={url}
              alt={title}
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                padding: 16,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
