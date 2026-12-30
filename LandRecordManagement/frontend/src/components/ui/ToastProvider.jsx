import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, type = "info", duration = 3600) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => remove(id), duration);
      }
    },
    [remove]
  );

  const api = {
    success: (msg, d) => push(msg, "success", d),
    error: (msg, d) => push(msg, "error", d),
    warning: (msg, d) => push(msg, "warning", d),
    info: (msg, d) => push(msg, "info", d),
  };

  const styles = {
    success: { bg: "#171E24", accent: "#619386", icon: CheckCircle2 },
    error: { bg: "#171E24", accent: "#D96666", icon: AlertCircle },
    warning: { bg: "#171E24", accent: "#E8BD08", icon: AlertTriangle },
    info: { bg: "#171E24", accent: "#89B3A8", icon: Info },
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          zIndex: 9999,
          maxWidth: 380,
          width: "calc(100vw - 48px)",
          pointerEvents: "none",
        }}
      >
        {toasts.map((t) => {
          const cfg = styles[t.type] || styles.info;
          const Icon = cfg.icon;
          return (
            <div
              key={t.id}
              style={{
                pointerEvents: "auto",
                background: cfg.bg,
                color: "#FFFFFF",
                borderRadius: 12,
                padding: "13px 16px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                boxShadow: "0 16px 40px rgba(17, 23, 28, 0.28)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderLeft: `4px solid ${cfg.accent}`,
                animation: "lsSlideUp 0.24s var(--ls-ease)",
              }}
            >
              <Icon size={18} style={{ color: cfg.accent, flexShrink: 0 }} />
              <span style={{ fontSize: 13.5, fontWeight: 500, flex: 1, lineHeight: 1.4 }}>
                {t.message}
              </span>
              <button
                onClick={() => remove(t.id)}
                aria-label="Dismiss notification"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "rgba(255,255,255,0.55)",
                  cursor: "pointer",
                  padding: 2,
                  display: "flex",
                }}
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
    };
  }
  return ctx;
};
