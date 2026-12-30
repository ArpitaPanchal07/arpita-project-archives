import { useEffect, useState } from "react";
import API from "../services/api.jsx";

const C = {
  teal: "#0D9488",
  tealDark: "#0F766E",
  tealLight: "#CCFBF1",
  tealMid: "#99F6E4",
  bg: "#F0FDFA",
  white: "#FFFFFF",
  text: "#134E4A",
  textMid: "#115E59",
  textLight: "#5EEAD4",
  danger: "#EF4444",
  dangerLight: "#FEE2E2",
  success: "#10B981",
  successLight: "#D1FAE5",
  warning: "#F59E0B",
  warningLight: "#FEF3C7",
  info: "#06B6D4",
  infoLight: "#CFFAFE",
  border: "#99F6E4",
  muted: "#6B7280",
  cardShadow: "0 2px 12px rgba(13,148,136,0.10)",
};

/* ── LandSphere Logo ── */
function LandSphereLogo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18" stroke="white" strokeWidth="2" fill="none" opacity="0.9"/>
      <ellipse cx="20" cy="20" rx="9" ry="18" stroke="white" strokeWidth="1.5" fill="none" opacity="0.7"/>
      <line x1="2" y1="20" x2="38" y2="20" stroke="white" strokeWidth="1.5" opacity="0.7"/>
      <circle cx="20" cy="10" r="4" fill="white" opacity="0.95"/>
      <path d="M20 14 L20 18" stroke="white" strokeWidth="2" strokeLinecap="round"/>
      <path d="M10 30 Q15 26 20 29 Q25 32 30 28 Q32 33 20 37 Q8 34 10 30Z" fill="white" opacity="0.85"/>
    </svg>
  );
}

const S = {
  root: { minHeight: "100vh", background: C.bg, fontFamily: "'Segoe UI', system-ui, sans-serif", display: "flex", flexDirection: "column" },
  topbar: { background: "linear-gradient(135deg, rgb(0, 206, 209), rgb(32, 178, 170))", padding: "0 28px", height: 68, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: "0 2px 8px rgba(13,148,136,0.25)" },
  logoWrap: { display: "flex", alignItems: "center", gap: 10 },
  logoText: { color: C.white, fontWeight: 800, fontSize: 20, letterSpacing: "0.04em" },
  badgeAdmin: { background: "rgba(255,255,255,0.15)", color: C.white, fontSize: 12, fontWeight: 600, padding: "4px 12px", borderRadius: 20, border: "1px solid rgba(255,255,255,0.3)" },
  layout: { display: "flex", flex: 1 },
  sidebar: { width: 220, background: C.white, borderRight: `1px solid ${C.border}`, padding: "24px 0", display: "flex", flexDirection: "column", gap: 2 },
  sidebarLabel: { fontSize: 11, fontWeight: 700, color: C.textLight, letterSpacing: "0.1em", textTransform: "uppercase", padding: "0 20px", margin: "16px 0 6px" },
  navItem: (active) => ({
    display: "flex", alignItems: "center", gap: 10,
    padding: "10px 20px", borderRadius: "0 24px 24px 0", marginRight: 16,
    cursor: "pointer", fontSize: 14, fontWeight: active ? 600 : 400,
    color: active ? C.tealDark : C.muted,
    background: active ? C.tealLight : "transparent",
    transition: "all 0.15s", userSelect: "none",
    border: "none", width: "calc(100% - 16px)", textAlign: "left",
  }),
  main: { flex: 1, padding: "28px 32px", overflowY: "auto" },
  pageTitle: { fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 4 },
  pageSub: { fontSize: 13, color: C.muted, marginBottom: 24 },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 14 },
  th: { background: C.tealLight, color: C.textMid, fontWeight: 600, padding: "11px 16px", textAlign: "left", fontSize: 12, letterSpacing: "0.03em", textTransform: "uppercase", borderBottom: `1px solid ${C.border}` },
  td: { padding: "12px 16px", color: C.text, borderBottom: "1px solid #F0FDFA", verticalAlign: "middle" },
  btnApprove: { background: C.successLight, color: "#059669", border: "1px solid #A7F3D0", borderRadius: 6, padding: "5px 14px", fontWeight: 600, fontSize: 12, cursor: "pointer", marginRight: 6 },
  btnReject:  { background: C.dangerLight,  color: C.danger,  border: "1px solid #FECACA", borderRadius: 6, padding: "5px 14px", fontWeight: 600, fontSize: 12, cursor: "pointer" },
  btnEdit:    { background: C.tealLight, color: C.tealDark, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 14px", fontWeight: 600, fontSize: 12, cursor: "pointer" },
  btnDel:     { background: C.dangerLight, color: C.danger, border: "1px solid #FECACA", borderRadius: 6, padding: "5px 14px", fontWeight: 600, fontSize: 12, cursor: "pointer" },
  badge: (status) => {
    const map = { approved: { bg: C.successLight, color: "#059669" }, rejected: { bg: C.dangerLight, color: C.danger }, pending: { bg: C.warningLight, color: "#D97706" } };
    const s = map[status] || { bg: "#F3F4F6", color: C.muted };
    return { background: s.bg, color: s.color, borderRadius: 20, padding: "3px 10px", fontSize: 12, fontWeight: 600, display: "inline-block", textTransform: "capitalize" };
  },
  section: { background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: C.cardShadow, marginBottom: 28, overflow: "hidden" },
  sectionHead: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1px solid ${C.border}` },
  sectionTitle: { fontSize: 15, fontWeight: 700, color: C.text, display: "flex", alignItems: "center", gap: 8 },
};

const NAV = [
  { id: "overview",  label: "Overview",          icon: "🏠" },
  { id: "pending",   label: "Pending Requests",  icon: "⏳" },
  { id: "lands",     label: "All Lands",         icon: "📍" },
  { id: "requests",  label: "All Requests",      icon: "📋" },
];

export default function Admin() {
  const [lands,     setLands]     = useState([]);
  const [requests,  setRequests]  = useState([]);
  const [search,    setSearch]    = useState("");
  const [reqSearch, setReqSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [activeNav, setActiveNav] = useState("overview");

  useEffect(() => { fetchLands(); fetchRequests(); }, []);

  const fetchLands    = async () => { try { const res = await API.get("/land");          setLands(res.data);    } catch (err) { console.error(err); } };
  const fetchRequests = async () => { try { const res = await API.get("/ownership/all"); setRequests(res.data); } catch (err) { console.error(err); } };

  const handleDelete  = async (id) => {
    if (!window.confirm("Delete this land record?")) return;
    try { await API.delete(`/land/${id}`); fetchLands(); } catch (err) { console.error(err); }
  };
  const handleApprove = async (id) => { try { await API.put(`/ownership/approve/${id}`); fetchRequests(); } catch (err) { console.error(err); } };
  const handleReject  = async (id) => { try { await API.put(`/ownership/reject/${id}`);  fetchRequests(); } catch (err) { console.error(err); } };

  const pendingRequests = requests.filter(r => r.status === "pending");
  const approvedCount   = requests.filter(r => r.status === "approved").length;
  const rejectedCount   = requests.filter(r => r.status === "rejected").length;

  const filteredLands = lands.filter(l =>
    l.location?.toLowerCase().includes(search.toLowerCase()) ||
    l.owner?.name?.toLowerCase().includes(search.toLowerCase())
  );

  const cities = ["all", ...Array.from(new Set(requests.map(r => r.land?.location).filter(Boolean)))];

  const filteredRequests = requests.filter(r => {
    const matchCity   = cityFilter === "all" || r.land?.location === cityFilter;
    const matchSearch = reqSearch === "" ||
      r.citizen?.name?.toLowerCase().includes(reqSearch.toLowerCase()) ||
      r.land?.location?.toLowerCase().includes(reqSearch.toLowerCase()) ||
      r.land?.area?.toLowerCase().includes(reqSearch.toLowerCase());
    return matchCity && matchSearch;
  });

  const selectStyle = {
    padding: "8px 14px", border: `1.5px solid ${C.border}`, borderRadius: 8,
    fontSize: 13, color: C.text, background: C.bg, outline: "none", cursor: "pointer",
  };

  const searchStyle = {
    width: "100%", padding: "9px 14px 9px 36px", border: `1.5px solid ${C.border}`,
    borderRadius: 8, fontSize: 14, color: C.text, background: C.bg,
    outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={S.root}>

      {/* TOPBAR — Updated with LandSphereLogo */}
      <div style={S.topbar}>
        <div style={S.logoWrap}>
          <LandSphereLogo size={36} />
          <span style={S.logoText}>
            LAND<span style={{ color: "#a7f3d0", fontWeight: 900 }}>SPHERE</span>
          </span>
        </div>
        <span style={S.badgeAdmin}>Officer Panel</span>
      </div>

      <div style={S.layout}>

        {/* SIDEBAR */}
        <div style={S.sidebar}>
          <div style={S.sidebarLabel}>Menu</div>
          {NAV.map(item => (
            <button key={item.id} style={S.navItem(activeNav === item.id)} onClick={() => setActiveNav(item.id)}>
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              {item.label}
              {item.id === "pending" && pendingRequests.length > 0 && (
                <span style={{ marginLeft: "auto", background: C.warning, color: C.white, borderRadius: 10, fontSize: 11, fontWeight: 700, padding: "1px 7px" }}>
                  {pendingRequests.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* MAIN */}
        <div style={S.main}>
          <div style={S.pageTitle}>Officer Panel</div>
          <div style={S.pageSub}>Manage land requests, records, and ownership</div>

          {activeNav === "overview" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 28 }}>
              {[
                { icon: "📋", value: requests.length,        label: "Total Requests", bg: C.tealLight,    color: C.tealDark,  border: C.border },
                { icon: "⏳", value: pendingRequests.length,  label: "Pending",        bg: C.warningLight, color: "#D97706",   border: "#FDE68A" },
                { icon: "✅", value: approvedCount,           label: "Approved",       bg: C.successLight, color: "#059669",   border: "#A7F3D0" },
                { icon: "❌", value: rejectedCount,           label: "Rejected",       bg: C.dangerLight,  color: C.danger,    border: "#FECACA" },
              ].map(card => (
                <div key={card.label} style={{ background: C.white, borderRadius: 14, padding: "18px 20px", border: `1px solid ${card.border}`, boxShadow: C.cardShadow, display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: card.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{card.icon}</div>
                  <div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: card.color, lineHeight: 1 }}>{card.value}</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>{card.label}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {(activeNav === "overview" || activeNav === "pending") && (
            <div style={S.section}>
              <div style={S.sectionHead}>
                <div style={S.sectionTitle}>⏳ Pending Requests</div>
                {pendingRequests.length > 0 && (
                  <span style={{ background: C.warningLight, color: "#D97706", borderRadius: 20, fontSize: 12, fontWeight: 700, padding: "3px 10px" }}>
                    {pendingRequests.length} pending
                  </span>
                )}
              </div>
              <div style={{ padding: "16px 20px" }}>
                {pendingRequests.length === 0 ? (
                  <p style={{ color: C.muted, fontSize: 14, textAlign: "center", padding: "16px 0" }}>No pending requests 🎉</p>
                ) : pendingRequests.map(req => (
                  <div key={req._id} style={{ border: `1.5px solid ${C.border}`, borderRadius: 12, padding: "16px 20px", marginBottom: 12, background: C.white, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: C.text }}>{req.citizen?.name}</div>
                      <div style={{ fontSize: 13, color: C.muted }}>📍 {req.land?.location} &nbsp;·&nbsp; {req.land?.area}</div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button style={S.btnApprove} onClick={() => handleApprove(req._id)}>✓ Approve</button>
                      <button style={S.btnReject}  onClick={() => handleReject(req._id)}>✕ Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(activeNav === "overview" || activeNav === "lands") && (
            <div style={S.section}>
              <div style={S.sectionHead}>
                <div style={S.sectionTitle}>📍 All Lands</div>
              </div>
              <div style={{ padding: "14px 20px", borderBottom: `1px solid ${C.border}` }}>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.textLight, fontSize: 15, pointerEvents: "none" }}>🔍</span>
                  <input style={searchStyle} placeholder="Search by location or owner..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
              </div>
              <table style={S.table}>
                <thead>
                  <tr>{["#", "Location", "Area", "Owner", "Image", "Edit", "Delete"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {filteredLands.map((l, i) => (
                    <tr key={l._id} style={{ background: i % 2 === 0 ? C.white : "#F9FFFE" }}>
                      <td style={{ ...S.td, color: C.muted, width: 40 }}>{i + 1}</td>
                      <td style={{ ...S.td, fontWeight: 600 }}>{l.location}</td>
                      <td style={S.td}>{l.area}</td>
                      <td style={S.td}>{l.owner?.name}</td>
                      <td style={S.td}>
                        {l.document
                          ? <a href={`http://localhost:5000/uploads/${l.document}`} target="_blank" rel="noreferrer">
                              <button style={{ background: C.infoLight, color: "#0891B2", border: "1px solid #A5F3FC", borderRadius: 6, padding: "5px 14px", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>View Image</button>
                            </a>
                          : <span style={{ color: C.muted, fontSize: 12 }}>No image</span>}
                      </td>
                      <td style={S.td}><button style={S.btnEdit}>Edit</button></td>
                      <td style={S.td}><button style={S.btnDel} onClick={() => handleDelete(l._id)}>Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(activeNav === "overview" || activeNav === "requests") && (
            <div style={S.section}>
              <div style={S.sectionHead}>
                <div style={S.sectionTitle}>📋 All Ownership Requests</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <span style={{ ...S.badge("approved"), fontSize: 12 }}>✓ {approvedCount} approved</span>
                  <span style={{ ...S.badge("rejected"), fontSize: 12 }}>✕ {rejectedCount} rejected</span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, padding: "14px 20px", borderBottom: `1px solid ${C.border}`, flexWrap: "wrap" }}>
                <div style={{ position: "relative", flex: 1, minWidth: 180 }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.textLight, fontSize: 14, pointerEvents: "none" }}>🔍</span>
                  <input style={{ ...searchStyle, padding: "8px 14px 8px 34px" }} placeholder="Search citizen or area..." value={reqSearch} onChange={e => setReqSearch(e.target.value)} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 13, color: C.muted, fontWeight: 600, whiteSpace: "nowrap" }}>📍 City:</span>
                  <select style={selectStyle} value={cityFilter} onChange={e => setCityFilter(e.target.value)}>
                    {cities.map(city => (<option key={city} value={city}>{city === "all" ? "All Cities" : city}</option>))}
                  </select>
                </div>
              </div>
              {activeNav === "requests" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, padding: "16px 20px", borderBottom: `1px solid ${C.border}` }}>
                  {[
                    { icon: "📋", value: requests.length,       label: "Total",   bg: C.tealLight,    color: C.tealDark, border: C.border },
                    { icon: "⏳", value: pendingRequests.length, label: "Pending", bg: C.warningLight, color: "#D97706",  border: "#FDE68A" },
                    { icon: "✅", value: approvedCount,          label: "Approved",bg: C.successLight, color: "#059669",  border: "#A7F3D0" },
                    { icon: "❌", value: rejectedCount,          label: "Rejected",bg: C.dangerLight,  color: C.danger,   border: "#FECACA" },
                  ].map(card => (
                    <div key={card.label} style={{ background: card.bg, borderRadius: 10, padding: "12px 16px", border: `1px solid ${card.border}`, display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 18 }}>{card.icon}</span>
                      <div>
                        <div style={{ fontSize: 20, fontWeight: 700, color: card.color, lineHeight: 1 }}>{card.value}</div>
                        <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{card.label}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <table style={S.table}>
                <thead>
                  <tr>{["#", "Citizen", "Land (City)", "Area", "Status"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {filteredRequests.length === 0 ? (
                    <tr><td colSpan={5} style={{ padding: "32px 20px", textAlign: "center", color: C.muted, fontSize: 14 }}>No records found for the selected filter.</td></tr>
                  ) : filteredRequests.map((req, i) => (
                    <tr key={req._id} style={{ background: i % 2 === 0 ? C.white : "#F9FFFE" }}>
                      <td style={{ ...S.td, color: C.muted, width: 40 }}>{i + 1}</td>
                      <td style={{ ...S.td, fontWeight: 600 }}>{req.citizen?.name}</td>
                      <td style={S.td}>{req.land?.location}</td>
                      <td style={S.td}>{req.land?.area}</td>
                      <td style={S.td}><span style={S.badge(req.status)}>{req.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
