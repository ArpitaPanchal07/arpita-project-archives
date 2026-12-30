import React, { useEffect, useState, useRef } from "react";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Info,
  ArrowLeftRight,
  MessageSquare,
} from "lucide-react";

export default function NotificationCenter({
  notifications = [],
  loading = false,
  onMarkRead,
  onMarkAllRead,
  onSelectNotification,
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  const getMeta = (type, category) => {
    if (category === "inquiry")
      return { Icon: MessageSquare, color: "#1D4ED8", bg: "#EFF6FF" };
    if (category === "transfer")
      return { Icon: ArrowLeftRight, color: "#3F6D61", bg: "#EEF5F3" };
    if (type === "success")
      return { Icon: CheckCircle2, color: "#15803D", bg: "#ECFDF5" };
    if (type === "error")
      return { Icon: AlertCircle, color: "#B91C1C", bg: "#FEF2F2" };
    if (type === "info")
      return { Icon: Info, color: "#1D4ED8", bg: "#EFF6FF" };
    return { Icon: Clock, color: "#B45309", bg: "#FFFBEB" };
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((p) => !p)}
        className="ls-icon-btn"
        aria-label="Open notifications"
        style={{
          borderColor: open ? "var(--ls-sage)" : undefined,
          background: open ? "var(--ls-sage-tint)" : undefined,
        }}
      >
        <Bell size={18} />
        {!loading && unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: -4,
              right: -4,
              minWidth: 18,
              height: 18,
              padding: "0 4px",
              borderRadius: 999,
              background: "#E8BD08",
              color: "#171E24",
              fontSize: 10.5,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid #FFFFFF",
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 10px)",
            width: 380,
            maxWidth: "calc(100vw - 32px)",
            background: "#FFFFFF",
            borderRadius: 14,
            border: "1px solid var(--ls-border)",
            boxShadow: "var(--ls-shadow-lg)",
            overflow: "hidden",
            zIndex: 1500,
            animation: "lsDropIn 0.18s var(--ls-ease)",
          }}
        >
          <div
            style={{
              background: "var(--ls-charcoal)",
              color: "#FFFFFF",
              padding: "14px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Bell size={16} color="#E8BD08" />
              <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
              {unreadCount > 0 && (
                <span
                  style={{
                    background: "rgba(232,189,8,0.18)",
                    color: "#E8BD08",
                    borderRadius: 999,
                    padding: "1px 8px",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && onMarkAllRead && (
              <button
                onClick={onMarkAllRead}
                style={{
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#FFFFFF",
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: "4px 10px",
                  borderRadius: 8,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <CheckCheck size={13} /> Mark all
              </button>
            )}
          </div>

          <div
            style={{
              display: "flex",
              gap: 6,
              padding: "10px 14px",
              borderBottom: "1px solid var(--ls-border)",
              background: "var(--ls-surface)",
            }}
          >
            {[
              { id: "all", label: `All (${notifications.length})` },
              { id: "unread", label: `Unread (${unreadCount})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                style={{
                  padding: "4px 11px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 600,
                  border: "1px solid",
                  borderColor: filter === t.id ? "var(--ls-charcoal)" : "var(--ls-border)",
                  background: filter === t.id ? "var(--ls-charcoal)" : "#FFFFFF",
                  color: filter === t.id ? "#FFFFFF" : "var(--ls-grey)",
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ maxHeight: 380, overflowY: "auto" }}>
            {loading ? (
              <div style={{ padding: 28, textAlign: "center", color: "var(--ls-grey)", fontSize: 13 }}>
                Loading notifications...
              </div>
            ) : visible.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--ls-grey)" }}>
                <Bell size={24} style={{ color: "var(--ls-grey-light)", marginBottom: 8 }} />
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ls-charcoal)" }}>
                  All caught up
                </div>
                <div style={{ fontSize: 12.5, marginTop: 2 }}>
                  No {filter === "unread" ? "unread " : ""}notifications yet.
                </div>
              </div>
            ) : (
              visible.map((n) => {
                const { Icon, color, bg } = getMeta(n.type, n.category);
                return (
                  <div
                    key={n.id || n._id}
                    onClick={() => {
                      if (!n.read) onMarkRead?.(n.id || n._id);
                      if (onSelectNotification) {
                        onSelectNotification(n);
                        setOpen(false);
                      }
                    }}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: "13px 16px",
                      borderBottom: "1px solid var(--ls-border)",
                      background: n.read ? "#FFFFFF" : "var(--ls-sage-tint)",
                      cursor: "pointer",
                      transition: "background 0.15s",
                    }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        background: bg,
                        color,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 13,
                          fontWeight: n.read ? 600 : 700,
                          color: "var(--ls-charcoal)",
                        }}
                      >
                        <span>{n.title}</span>
                        {!n.read && (
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: "#E8BD08",
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2, lineHeight: 1.45 }}>
                        {n.message}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--ls-grey-light)", marginTop: 4, textTransform: "capitalize" }}>
                        {n.category ? `${n.category} · ` : ""}
                        {n.time || n.date}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
