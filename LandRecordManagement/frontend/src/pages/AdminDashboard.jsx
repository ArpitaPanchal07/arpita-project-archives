import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Layers,
  Shield,
  Users,
  ClipboardList,
  ClipboardCheck,
  ArrowLeftRight,
  MessageSquare,
  BarChart3,
  MessageSquareWarning,
  Bell,
  Settings,
  Plus,
  Edit3,
  Trash2,
  MapPin,
  Download,
  FileText,
  X,
  Clock,
  Flag,
  EyeOff,
  Check,
  CheckCheck,
  History,
  RotateCcw,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Doughnut, Bar } from "react-chartjs-2";

import PortalLayout from "../components/ui/PortalLayout";
import PageHeader from "../components/ui/PageHeader";
import StatCard from "../components/ui/StatCard";
import StatusBadge from "../components/ui/StatusBadge";
import ConfirmationModal from "../components/ui/ConfirmationModal";
import DocumentViewer from "../components/ui/DocumentViewer";
import MapSection from "../components/ui/MapSection";
import RatingStars from "../components/ui/RatingStars";
import EmptyState from "../components/ui/EmptyState";
import OfficerRequests from "./OfficerRequests";
import LandRegistrationRequests from "./LandRegistrationRequests";
import InquiryManagement from "./InquiryManagement";
import AddLand from "./AddLand";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatDate, formatINR, relativeTime, exportToCSV } from "../utils/helpers";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

export default function AdminDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const token = localStorage.getItem("token");
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch (_) {
      return null;
    }
  })();

  const [activeTab, setActiveTab] = useState("overview");
  const [globalSearch, setGlobalSearch] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [lands, setLands] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [citizens, setCitizens] = useState([]);
  const [requests, setRequests] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [audits, setAudits] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiErrors, setApiErrors] = useState([]);

  const [archiveFilter, setArchiveFilter] = useState("all"); // all | active | archived
  const [auditFilter, setAuditFilter] = useState("all");

  const [officerModal, setOfficerModal] = useState(null);
  const [officerForm, setOfficerForm] = useState({ name: "", email: "", password: "" });
  const [savingOfficer, setSavingOfficer] = useState(false);

  const [mapLand, setMapLand] = useState(null);
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [reportStart, setReportStart] = useState("");
  const [reportEnd, setReportEnd] = useState("");

  const fetchAll = useCallback(async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const errs = [];

    const results = await Promise.allSettled([
      axios.get(`${API_ORIGIN}/api/admin/analytics`, { headers }),
      axios.get(`${API_ORIGIN}/api/land`, { headers }),
      axios.get(`${API_ORIGIN}/api/users/officers`, { headers }),
      axios.get(`${API_ORIGIN}/api/users`, { headers }),
      axios.get(`${API_ORIGIN}/api/ownership/all`, { headers }),
      axios.get(`${API_ORIGIN}/api/transfer`, { headers }),
      axios.get(`${API_ORIGIN}/api/reviews/admin/all`, { headers }),
      axios.get(`${API_ORIGIN}/api/notifications`, { headers }),
      axios.get(`${API_ORIGIN}/api/audit`, { headers }),
    ]);

    const [anR, lR, oR, uR, rR, tR, revR, notifR, audR] = results;

    if (anR.status === "fulfilled") setAnalytics(anR.value.data);
    else {
      if (anR.reason?.response?.status === 401 || anR.reason?.response?.status === 403) {
        toast.error("Admin session unauthorized. Please sign in again.");
        navigate("/admin/login");
        return;
      }
      errs.push("Analytics");
    }

    if (lR.status === "fulfilled") setLands(lR.value.data || []);
    else errs.push("Lands");

    if (oR.status === "fulfilled") setOfficers(oR.value.data || []);
    else errs.push("Officers");

    if (uR.status === "fulfilled") setCitizens((uR.value.data || []).filter((u) => u.role === "citizen"));
    else errs.push("Citizens");

    if (rR.status === "fulfilled") setRequests(rR.value.data || []);
    else errs.push("Ownership Requests");

    if (tR.status === "fulfilled") setTransfers(tR.value.data || []);
    else errs.push("Transfers");

    if (revR.status === "fulfilled") setReviews(revR.value.data || []);
    else errs.push("Reviews");

    if (notifR.status === "fulfilled") {
      setNotifications(
        (notifR.value.data.notifications || []).map((n) => ({
          id: n._id,
          category: n.category,
          type: n.type,
          title: n.title,
          message: n.message,
          linkTab: n.linkTab,
          time: relativeTime(n.createdAt),
          date: formatDate(n.createdAt),
          read: n.read,
        }))
      );
    } else errs.push("Notifications");

    if (audR.status === "fulfilled") setAudits(audR.value.data || []);
    else errs.push("Audit Logs");

    setApiErrors(errs);
    setLoading(false);
  }, [token, navigate]);

  useEffect(() => {
    if (!token || !user || user.role !== "admin") {
      navigate("/admin/login");
      return;
    }
    fetchAll();
  }, [token, navigate, fetchAll]);

  const markRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await axios.put(`${API_ORIGIN}/api/notifications/${id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch (_) {}
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await axios.put(`${API_ORIGIN}/api/notifications/read-all`, {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch (_) {}
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    navigate("/admin/login");
  };

  const handleSaveOfficer = async (e) => {
    e.preventDefault();
    setSavingOfficer(true);
    try {
      if (officerModal.mode === "add") {
        if (!officerForm.name || !officerForm.email || !officerForm.password) {
          toast.error("Name, email, and password are required.");
          setSavingOfficer(false);
          return;
        }
        await axios.post(`${API_ORIGIN}/api/auth/add-officer`, officerForm, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success("Officer account created.");
      } else {
        await axios.put(
          `${API_ORIGIN}/api/users/${officerModal.data._id}`,
          { name: officerForm.name, email: officerForm.email },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Officer updated.");
      }
      setOfficerModal(null);
      setOfficerForm({ name: "", email: "", password: "" });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.msg || "Error saving officer.");
    } finally {
      setSavingOfficer(false);
    }
  };

  const handleRestoreLand = async (land) => {
    try {
      await axios.put(`${API_ORIGIN}/api/land/${land._id}/restore`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(`${land.landId} restored from archive.`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to restore land.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      const headers = { Authorization: `Bearer ${token}` };
      if (confirmDelete.type === "officer") {
        await axios.delete(`${API_ORIGIN}/api/users/${confirmDelete.item._id}`, { headers });
        toast.success("Officer removed.");
      } else if (confirmDelete.type === "land") {
        await axios.delete(`${API_ORIGIN}/api/land/${confirmDelete.item._id}`, {
          headers,
          data: { reason: "Deleted by administrator" },
        });
        toast.success("Land record deleted.");
      } else if (confirmDelete.type === "review") {
        await axios.delete(`${API_ORIGIN}/api/reviews/${confirmDelete.item._id}`, { headers });
        toast.success("Review deleted.");
      }
      setConfirmDelete(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.msg || err.response?.data?.message || "Delete failed.");
    }
  };

  const handleModerateReview = async (reviewId, status) => {
    try {
      await axios.put(
        `${API_ORIGIN}/api/reviews/admin/${reviewId}/moderate`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Review marked as ${status}.`);
      fetchAll();
    } catch (_) {
      toast.error("Moderation update failed.");
    }
  };

  const inRange = (dt) => {
    if (!dt) return true;
    const t = new Date(dt).getTime();
    if (reportStart && t < new Date(reportStart).getTime()) return false;
    if (reportEnd && t > new Date(`${reportEnd}T23:59:59`).getTime()) return false;
    return true;
  };

  const q = globalSearch.trim().toLowerCase();
  const filteredLands = lands.filter((l) => {
    if (archiveFilter === "active" && l.archived) return false;
    if (archiveFilter === "archived" && !l.archived) return false;
    return !q || l.landId?.toLowerCase().includes(q) || l.location?.toLowerCase().includes(q) || l.area?.toLowerCase().includes(q) || l.surveyNumber?.toLowerCase().includes(q);
  });
  const filteredCitizens = citizens.filter((c) => !q || c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.city?.toLowerCase().includes(q));
  const filteredOfficers = officers.filter((o) => !q || o.name?.toLowerCase().includes(q) || o.email?.toLowerCase().includes(q));
  const filteredAudits = audits.filter((a) => {
    if (auditFilter !== "all" && a.entityType !== auditFilter) return false;
    return !q || a.actorName?.toLowerCase().includes(q) || a.entityLabel?.toLowerCase().includes(q) || a.action?.toLowerCase().includes(q) || a.reason?.toLowerCase().includes(q);
  });

  const totals = analytics?.totals || {
    lands: lands.length,
    availableLands: 0,
    allocatedLands: 0,
    archivedLands: lands.filter((l) => l.archived).length,
    citizens: citizens.length,
    officers: officers.length,
    pendingRegistrations: 0,
    approvedRegistrations: 0,
    rejectedRegistrations: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    completedTransfers: 0,
    totalInquiries: 0,
    pendingInquiries: 0,
    resolvedInquiries: 0,
  };

  const trendChartData = {
    labels: analytics?.trends?.requests?.labels || [],
    datasets: [
      { label: "Ownership Requests", data: analytics?.trends?.requests?.data || [], borderColor: "#619386", backgroundColor: "rgba(97,147,134,0.14)", tension: 0.35, fill: true },
      { label: "Land Records", data: analytics?.trends?.lands?.data || [], borderColor: "#E8BD08", backgroundColor: "rgba(232,189,8,0.1)", tension: 0.35, fill: true },
      { label: "Inquiries", data: analytics?.trends?.inquiries?.data || [], borderColor: "#2563EB", backgroundColor: "transparent", borderDash: [4, 4], tension: 0.35 },
    ],
  };

  const statusChartData = {
    labels: ["Pending / Review", "Approved", "Rejected"],
    datasets: [{ data: [totals.pendingRequests, totals.approvedRequests, totals.rejectedRequests], backgroundColor: ["#D97706", "#16A34A", "#DC2626"], borderWidth: 0 }],
  };

  const cityChartData = {
    labels: (analytics?.cityDistribution || []).map((c) => c.city),
    datasets: [{ label: "Parcels", data: (analytics?.cityDistribution || []).map((c) => c.count), backgroundColor: "#171E24", borderRadius: 6 }],
  };

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "registrations", label: "Land Registrations", icon: ClipboardCheck, badge: totals.pendingRegistrations },
    { id: "ownership", label: "Ownership Requests", icon: ClipboardList, badge: totals.pendingRequests },
    { id: "transfers", label: "Transfer Requests", icon: ArrowLeftRight },
    { id: "inquiries", label: "All Inquiries", icon: MessageSquare, badge: totals.pendingInquiries },
    { id: "lands", label: "Land Management", icon: Layers },
    { id: "add-land", label: "Add Land Record", icon: Plus },
    { id: "officers", label: "Officer Management", icon: Shield },
    { id: "citizens", label: "Citizen Management", icon: Users },
    { id: "audit", label: "Audit Logs", icon: History },
    { id: "reviews", label: "Review Moderation", icon: MessageSquareWarning },
    { id: "reports", label: "Reports & Analytics", icon: BarChart3 },
    { id: "notifications", label: "Notifications", icon: Bell, badge: notifications.filter((n) => !n.read).length },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <PortalLayout
      portalLabel="Admin Enterprise"
      isAdmin
      navItems={navItems}
      activeId={activeTab}
      onSelectNav={setActiveTab}
      user={user}
      onLogout={handleLogout}
      onOpenProfile={() => setActiveTab("settings")}
      searchValue={globalSearch}
      onSearchChange={setGlobalSearch}
      searchPlaceholder="Search lands, officers, citizens, logs..."
      notifications={notifications}
      notifLoading={loading}
      onMarkNotifRead={markRead}
      onMarkAllNotifRead={markAllRead}
      onSelectNotification={(n) => n.linkTab && setActiveTab(n.linkTab)}
    >
      {apiErrors.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            padding: "12px 16px",
            borderRadius: 10,
            background: "var(--ls-danger-bg)",
            border: "1px solid var(--ls-danger-border)",
            color: "var(--ls-danger)",
            fontSize: 13.5,
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={17} />
            <span>Failed to load: <strong>{apiErrors.join(", ")}</strong>. Confirm the updated backend server is running on port 5000.</span>
          </div>
          <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={fetchAll}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === "overview" && (
        <div>
          <PageHeader
            eyebrow="Private Governance Console"
            title="Executive Registry Overview"
            subtitle="Real-time metrics computed directly from MongoDB across citizens, officers, lands, registrations, inquiries, and audit history."
          />

          <div className="ls-grid-stats" style={{ marginBottom: 24 }}>
            <StatCard label="Registered Citizens" value={totals.citizens} icon={Users} accent="sage" onClick={() => setActiveTab("citizens")} />
            <StatCard label="Officers" value={totals.officers} icon={Shield} accent="charcoal" onClick={() => setActiveTab("officers")} />
            <StatCard label="Total Land Records" value={totals.lands} sublabel={`${totals.availableLands} available · ${totals.allocatedLands} allocated · ${totals.archivedLands || 0} archived`} icon={Layers} accent="charcoal" onClick={() => setActiveTab("lands")} />
            <StatCard label="Pending Registrations" value={totals.pendingRegistrations} sublabel={`${totals.approvedRegistrations} approved · ${totals.rejectedRegistrations} rejected`} icon={ClipboardCheck} accent="info" onClick={() => setActiveTab("registrations")} />
            <StatCard label="Ownership Requests" value={totals.pendingRequests} sublabel={`${totals.approvedRequests} approved`} icon={Clock} accent="mustard" onClick={() => setActiveTab("ownership")} />
            <StatCard label="Completed Transfers" value={totals.completedTransfers} icon={ArrowLeftRight} accent="success" onClick={() => setActiveTab("transfers")} />
            <StatCard label="Total Inquiries" value={totals.totalInquiries} sublabel={`${totals.pendingInquiries} open · ${totals.resolvedInquiries} resolved`} icon={MessageSquare} accent="info" onClick={() => setActiveTab("inquiries")} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 22, marginBottom: 22 }}>
            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 14px", fontSize: 16 }}>6-Month Platform Activity</h4>
              <div style={{ height: 260 }}>
                <Line data={trendChartData} options={{ maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { family: "Inter", size: 12 } } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }} />
              </div>
            </div>

            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 14px", fontSize: 16 }}>Ownership Decision Distribution</h4>
              <div style={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Doughnut data={statusChartData} options={{ maintainAspectRatio: false, cutout: "66%", plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { family: "Inter", size: 12 } } } } }} />
              </div>
            </div>
          </div>

          {(analytics?.officerActivity || []).length > 0 && (
            <div className="ls-card" style={{ overflow: "hidden", marginBottom: 22 }}>
              <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--ls-border)" }}>
                <h4 style={{ margin: 0, fontSize: 16 }}>Officer Activity &amp; Workload</h4>
              </div>
              <div className="ls-table-wrap">
                <table className="ls-table">
                  <thead>
                    <tr>
                      <th>Officer</th>
                      <th>Email</th>
                      <th>Open Inquiries</th>
                      <th>Total Inquiries Assigned</th>
                      <th>Requests Reviewed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.officerActivity.map((o) => (
                      <tr key={o._id}>
                        <td style={{ fontWeight: 700 }}>{o.name}</td>
                        <td>{o.email}</td>
                        <td><StatusBadge status={o.openInquiries > 0 ? "in_progress" : "resolved"} label={`${o.openInquiries} Open`} /></td>
                        <td>{o.assignedInquiries}</td>
                        <td>{o.reviewedRequests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(analytics?.cityDistribution || []).length > 0 && (
            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 14px", fontSize: 16 }}>Land Records by City</h4>
              <div style={{ height: 240 }}>
                <Bar data={cityChartData} options={{ maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }} />
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "registrations" && <LandRegistrationRequests onUpdated={fetchAll} />}
      {activeTab === "ownership" && <OfficerRequests mode="ownership" onUpdated={fetchAll} />}
      {activeTab === "transfers" && <OfficerRequests mode="transfers" onUpdated={fetchAll} />}
      {activeTab === "inquiries" && <InquiryManagement isAdmin officers={officers} onUpdated={fetchAll} />}
      {activeTab === "add-land" && <AddLand embedded onSuccess={() => { fetchAll(); setActiveTab("lands"); }} />}

      {/* LAND MANAGEMENT (INCLUDING ARCHIVED & RESTORE) */}
      {activeTab === "lands" && (
        <div>
          <PageHeader
            eyebrow="Registry Inventory"
            title="All Land Records"
            subtitle="Inspect locations via Google Maps, manage archived records, or restore deactivated parcels."
            actions={
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <select className="ls-select" style={{ width: 160 }} value={archiveFilter} onChange={(e) => setArchiveFilter(e.target.value)}>
                  <option value="all">All Records</option>
                  <option value="active">Active Only</option>
                  <option value="archived">Archived Only</option>
                </select>
                <button className="ls-btn ls-btn-primary" onClick={() => setActiveTab("add-land")}>
                  <Plus size={15} /> Add Land Record
                </button>
              </div>
            }
          />
          <div className="ls-card" style={{ overflow: "hidden" }}>
            <div className="ls-table-wrap">
              <table className="ls-table">
                <thead>
                  <tr>
                    <th>Land ID</th>
                    <th>Property</th>
                    <th>Owner</th>
                    <th>Size</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLands.map((l) => (
                    <tr key={l._id} style={{ opacity: l.archived ? 0.72 : 1 }}>
                      <td style={{ fontWeight: 700 }}>{l.landId || "—"}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.area}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{l.location}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.owner?.fullName || l.owner?.name || "—"}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{l.owner?.email || ""}</div>
                      </td>
                      <td>{l.size} sq.ft</td>
                      <td style={{ fontWeight: 600 }}>{formatINR(l.price)}</td>
                      <td>
                        {l.archived ? (
                          <div>
                            <StatusBadge status="archived" label="Archived" />
                            {l.archivedReason && <div style={{ fontSize: 11, color: "var(--ls-grey)", marginTop: 2 }}>{l.archivedReason}</div>}
                          </div>
                        ) : (
                          <StatusBadge status={l.status === "pending" && l.registrationStatus === "approved" ? "available" : l.status} />
                        )}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button className="ls-icon-btn" style={{ width: 32, height: 32 }} onClick={() => setMapLand(l)}><MapPin size={14} /></button>
                          {l.document && (
                            <button className="ls-icon-btn" style={{ width: 32, height: 32 }} onClick={() => setDocPreview({ open: true, filename: l.document, title: l.landId || l.location })}><FileText size={14} /></button>
                          )}
                          {l.archived && (
                            <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => handleRestoreLand(l)}>
                              <RotateCcw size={13} /> Restore
                            </button>
                          )}
                          <button className="ls-icon-btn" style={{ width: 32, height: 32, color: "var(--ls-danger)" }} onClick={() => setConfirmDelete({ type: "land", item: l })}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOGS */}
      {activeTab === "audit" && (
        <div>
          <PageHeader
            eyebrow="Compliance & Accountability"
            title="System Audit Logs"
            subtitle="Monitor every land deletion, archive, restoration, edit, registration approval/rejection, and inquiry reassignment."
            actions={
              <select className="ls-select" style={{ width: 190 }} value={auditFilter} onChange={(e) => setAuditFilter(e.target.value)}>
                <option value="all">All Entity Types</option>
                <option value="land">Land Records</option>
                <option value="ownership_request">Ownership Requests</option>
                <option value="inquiry">Inquiries</option>
              </select>
            }
          />
          {filteredAudits.length === 0 ? (
            <EmptyState icon={History} title="No audit logs yet" description="System modifications, deletions, archives, and approvals will be logged here automatically." />
          ) : (
            <div className="ls-card" style={{ overflow: "hidden" }}>
              <div className="ls-table-wrap">
                <table className="ls-table">
                  <thead>
                    <tr>
                      <th>Date / Time</th>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Target</th>
                      <th>Reason / Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAudits.map((log) => (
                      <tr key={log._id}>
                        <td style={{ whiteSpace: "nowrap", fontSize: 12.5 }}>
                          <div>{formatDate(log.createdAt)}</div>
                          <div className="ls-xs ls-muted">{relativeTime(log.createdAt)}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{log.actorName}</div>
                          <div className="ls-xs ls-muted" style={{ textTransform: "uppercase" }}>{log.actorRole}</div>
                        </td>
                        <td>
                          <StatusBadge
                            status={
                              log.action.includes("deleted") || log.action.includes("rejected")
                                ? "rejected"
                                : log.action.includes("archived")
                                ? "archived"
                                : log.action.includes("approved") || log.action.includes("restored")
                                ? "approved"
                                : "under_review"
                            }
                            label={log.action.replace(/_/g, " ")}
                          />
                        </td>
                        <td style={{ fontWeight: 600 }}>{log.entityLabel || log.entityId}</td>
                        <td style={{ fontSize: 13, color: "var(--ls-grey)", maxWidth: 280 }}>{log.reason || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* OFFICER MANAGEMENT */}
      {activeTab === "officers" && (
        <div>
          <PageHeader
            eyebrow="Staff Directory"
            title="Officer Management"
            subtitle="Provision, update, or remove land verification officer accounts."
            actions={
              <button className="ls-btn ls-btn-mustard" onClick={() => { setOfficerForm({ name: "", email: "", password: "" }); setOfficerModal({ mode: "add" }); }}>
                <Plus size={15} /> Add Officer
              </button>
            }
          />
          {filteredOfficers.length === 0 ? (
            <EmptyState icon={Shield} title="No officers found" description="Add your first land verification officer." />
          ) : (
            <div className="ls-card" style={{ overflow: "hidden" }}>
              <div className="ls-table-wrap">
                <table className="ls-table">
                  <thead>
                    <tr><th>Officer Name</th><th>Email</th><th>City</th><th>Joined</th><th style={{ textAlign: "right" }}>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredOfficers.map((o) => (
                      <tr key={o._id}>
                        <td style={{ fontWeight: 700 }}>{o.name}</td>
                        <td>{o.email}</td>
                        <td>{o.city || "—"}</td>
                        <td>{formatDate(o.createdAt)}</td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => { setOfficerForm({ name: o.name, email: o.email, password: "" }); setOfficerModal({ mode: "edit", data: o }); }}><Edit3 size={13} /> Edit</button>
                            <button className="ls-btn ls-btn-danger ls-btn-sm" onClick={() => setConfirmDelete({ type: "officer", item: o })}><Trash2 size={13} /> Remove</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CITIZEN DIRECTORY */}
      {activeTab === "citizens" && (
        <div>
          <PageHeader eyebrow="Public Accounts" title="Citizen Directory" subtitle="Sanitized directory of registered citizens. Passwords, OTPs, and private documents are never exposed." />
          <div className="ls-card" style={{ overflow: "hidden" }}>
            <div className="ls-table-wrap">
              <table className="ls-table">
                <thead><tr><th>Name</th><th>Email</th><th>Contact</th><th>City / State</th><th>Registered</th></tr></thead>
                <tbody>
                  {filteredCitizens.map((c) => (
                    <tr key={c._id}>
                      <td style={{ fontWeight: 700 }}>{c.fullName || c.name}</td>
                      <td>{c.email}</td>
                      <td>{c.contactNo || "—"}</td>
                      <td>{[c.city, c.state].filter(Boolean).join(", ") || "—"}</td>
                      <td>{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW MODERATION */}
      {activeTab === "reviews" && (
        <div>
          <PageHeader eyebrow="Content Governance" title="Review Moderation" subtitle="Approve, flag, hide, or delete citizen reviews." />
          {reviews.length === 0 ? (
            <EmptyState icon={MessageSquareWarning} title="No reviews submitted yet" description="Citizen reviews will appear here." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {reviews.map((rev) => (
                <div key={rev._id} className="ls-card ls-card-pad">
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 8 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 700 }}>{rev.user?.fullName || rev.user?.name || "Citizen"}</span>
                        <RatingStars value={rev.rating} size={14} />
                        <StatusBadge status={rev.status} />
                      </div>
                      <div style={{ fontSize: 12, color: "var(--ls-grey)", marginTop: 2 }}>{rev.land?.landId || ""} {rev.land?.area || rev.land?.location || ""} · {formatDate(rev.createdAt)}</div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {rev.status !== "approved" && <button className="ls-btn ls-btn-success ls-btn-sm" onClick={() => handleModerateReview(rev._id, "approved")}><Check size={13} /> Approve</button>}
                      {rev.status !== "flagged" && <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => handleModerateReview(rev._id, "flagged")}><Flag size={13} /> Flag</button>}
                      {rev.status !== "hidden" && <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => handleModerateReview(rev._id, "hidden")}><EyeOff size={13} /> Hide</button>}
                      <button className="ls-btn ls-btn-danger ls-btn-sm" onClick={() => setConfirmDelete({ type: "review", item: rev })}><Trash2 size={13} /> Delete</button>
                    </div>
                  </div>
                  {rev.title && <div style={{ fontWeight: 700, marginBottom: 4 }}>{rev.title}</div>}
                  <p style={{ margin: 0, fontSize: 13.5, color: "var(--ls-grey)" }}>{rev.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORTS */}
      {activeTab === "reports" && (
        <div>
          <PageHeader eyebrow="Reporting Suite" title="Reports & CSV Export" subtitle="Filter by date range and export live registry records." />
          <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 22, display: "flex", flexWrap: "wrap", gap: 14, alignItems: "end" }}>
            <div><label className="ls-label">From Date</label><input type="date" className="ls-input" value={reportStart} onChange={(e) => setReportStart(e.target.value)} /></div>
            <div><label className="ls-label">To Date</label><input type="date" className="ls-input" value={reportEnd} onChange={(e) => setReportEnd(e.target.value)} /></div>
            <button className="ls-btn ls-btn-ghost ls-btn-sm" onClick={() => { setReportStart(""); setReportEnd(""); }}>Clear Dates</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20 }}>
            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 6px" }}>Land Records Report</h4>
              <p className="ls-muted ls-small" style={{ margin: "0 0 18px" }}>{lands.filter((l) => inRange(l.createdAt)).length} matching records</p>
              <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={() => {
                const rows = lands.filter((l) => inRange(l.createdAt)).map((l) => [l.landId, l.surveyNumber, l.landType, l.location, l.area, l.size, l.price, l.status, l.registrationStatus, l.archived ? "Yes" : "No", formatDate(l.createdAt)]);
                exportToCSV("landsphere-lands-report.csv", ["Land ID", "Survey No", "Type", "Location", "Area", "Size", "Price", "Status", "Registration", "Archived", "Date"], rows);
                toast.success("Land report exported.");
              }}><Download size={14} /> Export CSV</button>
            </div>
            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 6px" }}>Ownership Requests Report</h4>
              <p className="ls-muted ls-small" style={{ margin: "0 0 18px" }}>{requests.filter((r) => inRange(r.createdAt)).length} matching requests</p>
              <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={() => {
                const rows = requests.filter((r) => inRange(r.createdAt)).map((r) => [r.requestId, r.fullName, r.email, r.land?.location || r.landSnapshot?.location, r.status, r.rejectionReason, formatDate(r.createdAt)]);
                exportToCSV("landsphere-ownership-report.csv", ["Request ID", "Applicant", "Email", "Location", "Status", "Rejection Reason", "Date"], rows);
                toast.success("Ownership requests report exported.");
              }}><Download size={14} /> Export CSV</button>
            </div>
            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 6px" }}>Transfer Activity Report</h4>
              <p className="ls-muted ls-small" style={{ margin: "0 0 18px" }}>{transfers.filter((t) => inRange(t.createdAt)).length} matching transfers</p>
              <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={() => {
                const rows = transfers.filter((t) => inRange(t.createdAt)).map((t) => [t.landId?.landId || "", t.currentOwnerName, t.newOwnerName, t.newOwnerEmail, t.reason, t.status, t.date]);
                exportToCSV("landsphere-transfers-report.csv", ["Land ID", "Current Owner", "New Owner", "New Owner Email", "Reason", "Status", "Date"], rows);
                toast.success("Transfer report exported.");
              }}><Download size={14} /> Export CSV</button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {activeTab === "notifications" && (
        <div>
          <PageHeader eyebrow="System Alerts" title="Notifications" subtitle="MongoDB-persisted alerts across registrations, claims, transfers, inquiries, and audit actions." actions={<button className="ls-btn ls-btn-outline ls-btn-sm" onClick={markAllRead}><CheckCheck size={14} /> Mark All Read</button>} />
          <div className="ls-card" style={{ overflow: "hidden" }}>
            {notifications.length === 0 ? (
              <div style={{ padding: 36, textAlign: "center", color: "var(--ls-grey)" }}>No notifications available.</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} onClick={() => { if (!n.read) markRead(n.id); if (n.linkTab) setActiveTab(n.linkTab); }} style={{ padding: "15px 20px", borderBottom: "1px solid var(--ls-border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: n.read ? "#FFFFFF" : "var(--ls-sage-tint)", cursor: "pointer" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{n.title}</div>
                    <div style={{ fontSize: 13, color: "var(--ls-grey)" }}>{n.message}</div>
                    <div style={{ fontSize: 11.5, color: "var(--ls-grey-light)", marginTop: 3, textTransform: "capitalize" }}>{n.category} · {n.date} · {n.time}</div>
                  </div>
                  {!n.read && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#E8BD08" }} />}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {activeTab === "settings" && (
        <div>
          <PageHeader eyebrow="Enterprise Configuration" title="Admin Settings" subtitle="Session details and strict role separation." />
          <div className="ls-card ls-card-pad" style={{ maxWidth: 640, display: "flex", flexDirection: "column", gap: 14 }}>
            <div><div className="ls-label">Administrator Account</div><div style={{ fontWeight: 700, fontSize: 15 }}>{user?.name} ({user?.email})</div></div>
            <div><div className="ls-label">Role Authorization</div><StatusBadge status="approved" label="SYSTEM ADMINISTRATOR" /></div>
            <div style={{ padding: 14, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)", fontSize: 13, color: "var(--ls-grey)", lineHeight: 1.65 }}>
              All administrative API endpoints enforce server-side JWT verification and role checks. Citizens and officers cannot access admin routes, officer management, audit logs, review moderation, or global inquiry reassignment.
            </div>
          </div>
        </div>
      )}

      {officerModal && (
        <div className="ls-modal-backdrop" onClick={() => setOfficerModal(null)}>
          <div className="ls-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <h4 style={{ margin: 0 }}>{officerModal.mode === "add" ? "Add New Officer" : "Edit Officer"}</h4>
              <button className="ls-icon-btn" onClick={() => setOfficerModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveOfficer}>
              <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div><label className="ls-label">Full Name *</label><input className="ls-input" required value={officerForm.name} onChange={(e) => setOfficerForm({ ...officerForm, name: e.target.value })} /></div>
                <div><label className="ls-label">Email Address *</label><input type="email" className="ls-input" required value={officerForm.email} onChange={(e) => setOfficerForm({ ...officerForm, email: e.target.value })} /></div>
                {officerModal.mode === "add" && (
                  <div><label className="ls-label">Initial Password *</label><input type="password" className="ls-input" required minLength={6} value={officerForm.password} onChange={(e) => setOfficerForm({ ...officerForm, password: e.target.value })} /></div>
                )}
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setOfficerModal(null)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn-primary" disabled={savingOfficer}>{savingOfficer ? "Saving..." : "Save Officer"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mapLand && (
        <div className="ls-modal-backdrop" onClick={() => setMapLand(null)}>
          <div className="ls-modal ls-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-body" style={{ padding: 0 }}><MapSection land={mapLand} height={420} /></div>
            <div className="ls-modal-footer"><button className="ls-btn ls-btn-primary" onClick={() => setMapLand(null)}>Close</button></div>
          </div>
        </div>
      )}

      <DocumentViewer open={docPreview.open} filename={docPreview.filename} title={docPreview.title} onClose={() => setDocPreview({ open: false, filename: "", title: "" })} />

      <ConfirmationModal
        open={Boolean(confirmDelete)}
        title="Confirm Removal"
        message={`Are you sure you want to remove this ${confirmDelete?.type}? Active or approved ownership history is protected on the backend.`}
        confirmLabel="Remove"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </PortalLayout>
  );
}
