import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { FaBell } from "react-icons/fa";
import LandSphereLogo from "./LandSphereLogo";
import axios from "axios";



/* ─────────────────────────────────────────────
   NotificationBell (Citizen Navbar)
───────────────────────────────────────────── */
function NotificationBell({ notifications, token }) {
  const [open, setOpen]       = useState(false);
  const [readIds, setReadIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const ref = useRef(null);

  useEffect(() => {
    const fetchReadIds = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/users/notifications/read-ids", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setReadIds(new Set((res.data.readNotifications || []).map(String)));
      } catch (_) {}
      finally { setLoading(false); }
    };
    if (token) fetchReadIds();
  }, [token]);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const saveToDb = async (ids) => {
    try {
      await axios.post(
        "http://localhost:5000/api/users/notifications/mark-read",
        { ids },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (_) {}
  };

  const unreadCount = notifications.filter(n => !readIds.has(String(n.id))).length;

  const grouped = notifications.reduce((acc, n) => {
    const key = n.dateStr || "Unknown";
    if (!acc[key]) acc[key] = [];
    acc[key].push(n);
    return acc;
  }, {});

  const markAllRead = async () => {
    const allIds = notifications.map(n => String(n.id));
    setReadIds(new Set(allIds));
    await saveToDb(allIds);
  };

  const markOneRead = async (id) => {
    const sid = String(id);
    setReadIds(prev => new Set([...prev, sid]));
    await saveToDb([sid]);
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((p) => !p)}
        style={{
          background: open ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.15)",
          border: "2px solid rgba(255,255,255,0.6)",
          borderRadius: "50%",
          width: 40,
          height: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          position: "relative"
        }}
      >
        <FaBell size={19} color="#fff" />
        {!loading && unreadCount > 0 && (
          <span style={{
            position: "absolute", top: 4, right: 4,
            background: "#ef4444", color: "#fff",
            borderRadius: "50%", width: 18, height: 18,
            fontSize: 10, fontWeight: 700,
            display: "flex", alignItems: "center", justifyContent: "center",
            border: "2px solid #015b60"
          }}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: "absolute", top: 56, right: 0, width: 370, maxHeight: 500,
          background: "#fff", borderRadius: 16,
          boxShadow: "0 16px 48px rgba(0,0,0,0.18)", zIndex: 9999,
          display: "flex", flexDirection: "column", overflow: "hidden"
        }}>
          <div style={{ background: "#015b60", color: "#fff", padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>🔔 Notifications</span>
              {unreadCount > 0 && (
                <span style={{ background: "#ef4444", color: "#fff", borderRadius: 10, padding: "1px 7px", fontSize: 11, fontWeight: 700 }}>
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button onClick={markAllRead} style={{ background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.5)", color: "#fff", borderRadius: 8, padding: "4px 12px", fontSize: 11, cursor: "pointer", fontWeight: 600 }}>
                ✓ Mark all read
              </button>
            )}
          </div>

          <div style={{ overflowY: "auto", flex: 1, padding: "10px 12px" }}>
            {loading ? (
              <p style={{ textAlign: "center", color: "#aaa", marginTop: 30, fontSize: 13 }}>Loading...</p>
            ) : notifications.length === 0 ? (
              <p style={{ textAlign: "center", color: "#aaa", marginTop: 30, fontSize: 13 }}>No notifications</p>
            ) : (
              Object.entries(grouped).map(([date, items]) => (
                <div key={date}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "#888", textTransform: "uppercase", margin: "8px 0 6px", letterSpacing: "0.5px" }}>
                    {date}
                  </p>
                  {items.map((n) => {
                    const isRead = readIds.has(String(n.id));
                    return (
                      <div key={n.id} style={{ background: isRead ? "#F9FAFB" : n.bg, border: `1px solid ${isRead ? "#E5E7EB" : n.border}`, borderRadius: 10, padding: "10px 12px", marginBottom: 8, position: "relative", opacity: isRead ? 0.75 : 1, transition: "all 0.2s" }}>
                        {!isRead && (
                          <div style={{ position: "absolute", top: 10, left: -4, width: 8, height: 8, borderRadius: "50%", background: "#3B82F6", border: "2px solid #fff" }} />
                        )}
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 6 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span style={{ fontSize: 15 }}>{n.icon}</span>
                              <span style={{ fontWeight: 700, fontSize: 13, color: isRead ? "#6B7280" : n.color }}>{n.title}</span>
                            </div>
                            <p style={{ fontSize: 12, color: "#555", margin: "4px 0 4px 22px", lineHeight: 1.4 }}>{n.body}</p>
                            <p style={{ fontSize: 11, color: "#999", margin: "0 0 0 22px" }}>🕐 {n.timeStr}</p>
                          </div>
                          {!isRead ? (
                            <button onClick={() => markOneRead(n.id)} style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", color: "#3B82F6", borderRadius: 6, padding: "3px 8px", fontSize: 10, cursor: "pointer", fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}>✓ Read</button>
                          ) : (
                            <span style={{ fontSize: 10, color: "#9CA3AF", fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}>Read</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main Navbar ── */
export default function Navbar() {
  const navigate = useNavigate();
  const role  = localStorage.getItem("role");
  const token = localStorage.getItem("token");
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = async () => {
    try {
      const tkn = localStorage.getItem("token");
      if (!tkn) return;

      const res = await axios.get("http://localhost:5000/api/ownership/my", {
        headers: { Authorization: `Bearer ${tkn}` },
      });

      const sorted = [...res.data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const mapped = sorted.map((r) => {
        const date    = r.createdAt ? new Date(r.createdAt) : null;
        const dateStr = date ? date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
        const timeStr = date ? date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) : "";
        const loc  = r.land?.location || "—";
        const area = r.land?.area || "—";

        if (r.status === "approved") {
          return { id: r._id, title: "Request Approved", body: `Ownership for ${loc} was approved.`, icon: "✅", color: "#059669", bg: "#D1FAE5", border: "#6EE7B7", dateStr, timeStr };
        } else if (r.status === "rejected") {
          return { id: r._id, title: "Request Rejected", body: `Ownership for ${loc} (${area}) was rejected.`, icon: "❌", color: "#EF4444", bg: "#FEE2E2", border: "#FECACA", dateStr, timeStr };
        } else {
          return { id: r._id, title: "New Ownership Request", body: `Applied for land in ${loc}.`, icon: "🕐", color: "#D97706", bg: "#FEF3C7", border: "#FDE68A", dateStr, timeStr };
        }
      });

      setNotifications(mapped);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <nav style={{
      background: "linear-gradient(90deg, #00CED1, #008b8b)",
      padding: "0 28px",
      height: "80px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      boxShadow: "0 2px 16px rgba(0,0,0,0.18)",
      position: "sticky",
      top: 0,
      zIndex: 1000,
    }}>
      {/* Brand / Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <LandSphereLogo height="72px" />
      </div>

      {/* Right side */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        {role === "citizen" && (
          <Link to="/dashboard" style={{ color: "rgba(255,255,255,0.85)", textDecoration: "none", fontWeight: 600, fontSize: "14px" }}>
            Dashboard
          </Link>
        )}
        {role === "officer" && (
          <Link to="/officer" style={{ color: "rgba(255,255,255,0.85)", textDecoration: "none", fontWeight: 600, fontSize: "14px" }}>
            Officer
          </Link>
        )}
        {role === "admin" && (
          <Link to="/admin" style={{ color: "rgba(255,255,255,0.85)", textDecoration: "none", fontWeight: 600, fontSize: "14px" }}>
            Admin
          </Link>
        )}

        {role === "citizen" && token && (
          <NotificationBell notifications={notifications} token={token} />
        )}

        <button
          onClick={logout}
          style={{
            background: "rgba(255,255,255,0.15)",
            color: "#fff",
            border: "1.5px solid rgba(255,255,255,0.4)",
            borderRadius: "10px",
            padding: "8px 20px",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: "14px",
            transition: "all 0.2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.28)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.15)"; }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
