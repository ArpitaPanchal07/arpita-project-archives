import React, { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Layers,
  ClipboardList,
  ClipboardCheck,
  ArrowLeftRight,
  Landmark,
  Bell,
  User,
  Search,
  Plus,
  Edit3,
  Trash2,
  Archive,
  Eye,
  FileText,
  MapPin,
  Clock,
  CheckCircle2,
  MessageSquare,
  X,
  CheckCheck,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import PortalLayout from "../components/ui/PortalLayout";
import PageHeader from "../components/ui/PageHeader";
import StatCard from "../components/ui/StatCard";
import StatusBadge from "../components/ui/StatusBadge";
import DocumentViewer from "../components/ui/DocumentViewer";
import MapSection from "../components/ui/MapSection";
import EmptyState from "../components/ui/EmptyState";
import Pagination from "../components/Pagination";
import OfficerRequests from "./OfficerRequests";
import LandRegistrationRequests from "./LandRegistrationRequests";
import InquiryManagement from "./InquiryManagement";
import AddLand from "./AddLand";
import MyProfile from "./MyProfile";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatDate, formatINR, relativeTime } from "../utils/helpers";

const PAGE_SIZE = 8;

export default function OfficerDashboard() {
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
  const [lands, setLands] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiErrors, setApiErrors] = useState([]);

  const [landCity, setLandCity] = useState("");
  const [landStatus, setLandStatus] = useState("");
  const [archiveView, setArchiveView] = useState("active"); // active | archived | all
  const [landPage, setLandPage] = useState(1);

  const [viewLand, setViewLand] = useState(null);
  const [editLand, setEditLand] = useState(null);
  const [editForm, setEditForm] = useState({ location: "", area: "", size: "", price: "", description: "", lat: "", lng: "", reason: "" });
  const [savingEdit, setSavingEdit] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiveReason, setArchiveReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });

  const fetchAll = useCallback(async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const errs = [];

    const results = await Promise.allSettled([
      axios.get(`${API_ORIGIN}/api/land`, { headers }),
      axios.get(`${API_ORIGIN}/api/land/registrations`, { headers }),
      axios.get(`${API_ORIGIN}/api/ownership/all`, { headers }),
      axios.get(`${API_ORIGIN}/api/transfer`, { headers }),
      axios.get(`${API_ORIGIN}/api/inquiries/officer`, { headers }),
      axios.get(`${API_ORIGIN}/api/notifications`, { headers }),
    ]);

    const [landR, regR, reqR, trR, inqR, notifR] = results;

    if (landR.status === "fulfilled") setLands(landR.value.data || []);
    else {
      if (landR.reason?.response?.status === 401 || landR.reason?.response?.status === 403) {
        toast.error("Session expired or unauthorized. Please sign in again.");
        navigate("/officer/login");
        return;
      }
      errs.push("Land Records");
    }

    if (regR.status === "fulfilled") setRegistrations(regR.value.data || []);
    else errs.push("Land Registrations");

    if (reqR.status === "fulfilled") setRequests(reqR.value.data || []);
    else errs.push("Ownership Requests");

    if (trR.status === "fulfilled") setTransfers(trR.value.data || []);
    else errs.push("Transfers");

    if (inqR.status === "fulfilled") setInquiries(inqR.value.data || []);
    else errs.push("Inquiries");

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
    } else {
      errs.push("Notifications");
    }

    setApiErrors(errs);
    setLoading(false);
  }, [token, navigate]);

  useEffect(() => {
    if (!token || !user || user.role !== "officer") {
      navigate("/officer/login");
      return;
    }
    fetchAll();
  }, [token, navigate, fetchAll]);

  const markNotifRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await axios.put(`${API_ORIGIN}/api/notifications/${id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch (_) {}
  };

  const markAllNotifRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await axios.put(`${API_ORIGIN}/api/notifications/read-all`, {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch (_) {}
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    navigate("/");
  };

  const openEditModal = (land) => {
    setEditLand(land);
    setEditForm({
      location: land.location || "",
      area: land.area || "",
      size: land.size || "",
      price: land.price || "",
      description: land.description || "",
      lat: land.coordinates?.lat ?? "",
      lng: land.coordinates?.lng ?? "",
      reason: "",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const fd = new FormData();
      Object.entries(editForm).forEach(([k, v]) => {
        if (v !== "") fd.append(k, v);
      });
      await axios.put(`${API_ORIGIN}/api/land/update/${editLand._id}`, fd, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Land record updated and logged.");
      setEditLand(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update land.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleArchiveLand = async (e) => {
    e.preventDefault();
    if (!archiveTarget || !archiveReason.trim()) {
      toast.error("Please enter a reason to archive this land record.");
      return;
    }
    setActionLoading(true);
    try {
      const res = await axios.put(
        `${API_ORIGIN}/api/land/${archiveTarget._id}/archive`,
        { reason: archiveReason.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(res.data.message || "Land record archived safely.");
      setArchiveTarget(null);
      setArchiveReason("");
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not archive land record.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteLand = async (e) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      const res = await axios.delete(`${API_ORIGIN}/api/land/${deleteTarget._id}`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { reason: deleteReason.trim() || "Removed incorrect/duplicate unverified record" },
      });
      toast.success(res.data.message || "Land record deleted.");
      setDeleteTarget(null);
      setDeleteReason("");
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Deletion blocked by backend protection rules.");
    } finally {
      setActionLoading(false);
    }
  };

  const pendingRegs = registrations.filter((l) => ["pending", "under_review"].includes(l.registrationStatus)).length;
  const pendingReqs = requests.filter((r) => ["pending", "under_review"].includes(r.status)).length;
  const approvedReqs = requests.filter((r) => r.status === "approved").length;
  const pendingTrs = transfers.filter((t) => t.status === "pending").length;
  const openInquiries = inquiries.filter((i) => !["resolved", "closed"].includes(i.status)).length;
  const registeredLands = lands.filter((l) => l.status === "owned" && !l.archived);

  const cities = useMemo(() => [...new Set(lands.map((l) => l.location).filter(Boolean))].sort(), [lands]);

  const filteredLands = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return lands.filter((l) => {
      if (archiveView === "active" && l.archived) return false;
      if (archiveView === "archived" && !l.archived) return false;
      const mQ =
        !q ||
        l.location?.toLowerCase().includes(q) ||
        l.area?.toLowerCase().includes(q) ||
        l.landId?.toLowerCase().includes(q) ||
        l.surveyNumber?.toLowerCase().includes(q);
      const mC = !landCity || l.location === landCity;
      const mS = !landStatus || l.status === landStatus;
      return mQ && mC && mS;
    });
  }, [lands, globalSearch, landCity, landStatus, archiveView]);

  const pagedLands = filteredLands.slice((landPage - 1) * PAGE_SIZE, landPage * PAGE_SIZE);

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "registrations", label: "Land Registrations", icon: ClipboardCheck, badge: pendingRegs },
    { id: "requests", label: "Ownership Requests", icon: ClipboardList, badge: pendingReqs },
    { id: "transfers", label: "Transfer Requests", icon: ArrowLeftRight, badge: pendingTrs },
    { id: "inquiries", label: "Inquiry Management", icon: MessageSquare, badge: openInquiries },
    { id: "lands", label: "Manage Land Records", icon: Layers },
    { id: "add-land", label: "Add Land Record", icon: Plus },
    { id: "registered", label: "Registered Properties", icon: Landmark },
    { id: "notifications", label: "Notifications", icon: Bell, badge: notifications.filter((n) => !n.read).length },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <PortalLayout
      portalLabel="Officer Portal"
      navItems={navItems}
      activeId={activeTab}
      onSelectNav={setActiveTab}
      user={user}
      onLogout={handleLogout}
      onOpenProfile={() => setActiveTab("profile")}
      searchValue={globalSearch}
      onSearchChange={setGlobalSearch}
      searchPlaceholder="Search land IDs, survey numbers, locations..."
      notifications={notifications}
      notifLoading={loading}
      onMarkNotifRead={markNotifRead}
      onMarkAllNotifRead={markAllNotifRead}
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
            <span>
              Failed to load: <strong>{apiErrors.join(", ")}</strong>. Confirm the updated backend server is running on port 5000.
            </span>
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
            eyebrow="Land Administration"
            title="Officer Verification Console"
            subtitle="Review citizen land registrations, grouped ownership claims, transfers, and assigned inquiries."
            actions={
              <button className="ls-btn ls-btn-primary" onClick={() => setActiveTab("add-land")}>
                <Plus size={15} /> Add Land Record
              </button>
            }
          />

          <div className="ls-grid-stats" style={{ marginBottom: 26 }}>
            <StatCard label="Land Registrations" value={pendingRegs} sublabel="Pending verification" icon={ClipboardCheck} accent="info" onClick={() => setActiveTab("registrations")} />
            <StatCard label="Ownership Requests" value={pendingReqs} sublabel={`${approvedReqs} approved total`} icon={Clock} accent="mustard" onClick={() => setActiveTab("requests")} />
            <StatCard label="Pending Transfers" value={pendingTrs} sublabel="Awaiting review" icon={ArrowLeftRight} accent="sage" onClick={() => setActiveTab("transfers")} />
            <StatCard label="Open Inquiries" value={openInquiries} sublabel={`${inquiries.length} assigned to you`} icon={MessageSquare} accent="info" onClick={() => setActiveTab("inquiries")} />
            <StatCard label="Registered Lands" value={registeredLands.length} sublabel={`${lands.filter((l) => !l.archived).length} active records`} icon={CheckCircle2} accent="success" onClick={() => setActiveTab("registered")} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 22 }}>
            <div className="ls-card ls-card-pad">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h4 style={{ margin: 0, fontSize: 16 }}>Recent Land Registration Requests</h4>
                <button className="ls-btn ls-btn-ghost ls-btn-sm" onClick={() => setActiveTab("registrations")}>Open all</button>
              </div>
              {registrations.length === 0 ? (
                <p className="ls-muted ls-small">No citizen registrations submitted yet.</p>
              ) : (
                registrations.slice(0, 5).map((r) => (
                  <div key={r._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: "1px solid var(--ls-border)" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.landId} — {r.area}, {r.location}</div>
                      <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{r.owner?.name || "Citizen"} · {formatDate(r.createdAt)}</div>
                    </div>
                    <StatusBadge status={r.registrationStatus} />
                  </div>
                ))
              )}
            </div>

            <div className="ls-card ls-card-pad">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h4 style={{ margin: 0, fontSize: 16 }}>Assigned Inquiries</h4>
                <button className="ls-btn ls-btn-ghost ls-btn-sm" onClick={() => setActiveTab("inquiries")}>Manage</button>
              </div>
              {inquiries.length === 0 ? (
                <p className="ls-muted ls-small">No inquiries assigned to you yet.</p>
              ) : (
                inquiries.slice(0, 5).map((inq) => (
                  <div key={inq._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: "1px solid var(--ls-border)" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{inq.inquiryId}: {inq.subject}</div>
                      <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{inq.fullName} · {inq.category}</div>
                    </div>
                    <StatusBadge status={inq.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "registrations" && <LandRegistrationRequests onUpdated={fetchAll} />}
      {activeTab === "requests" && <OfficerRequests mode="ownership" onUpdated={fetchAll} />}
      {activeTab === "transfers" && <OfficerRequests mode="transfers" onUpdated={fetchAll} />}
      {activeTab === "inquiries" && <InquiryManagement onUpdated={fetchAll} />}

      {activeTab === "add-land" && (
        <AddLand
          embedded
          onSuccess={() => {
            fetchAll();
            setActiveTab("lands");
          }}
        />
      )}

      {/* MANAGE LAND RECORDS (WITH SAFE DELETE & ARCHIVE) */}
      {activeTab === "lands" && (
        <div>
          <PageHeader
            eyebrow="Registry Inventory"
            title="Manage Land Records"
            subtitle="Edit permitted land details, safely archive records to preserve history, or delete unverified incorrect entries."
            actions={
              <button className="ls-btn ls-btn-primary" onClick={() => setActiveTab("add-land")}>
                <Plus size={15} /> Add Land Record
              </button>
            }
          />

          <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <div className="ls-input-icon-wrap" style={{ flex: 1, minWidth: 210 }}>
              <span className="ls-input-icon"><Search size={15} /></span>
              <input className="ls-input ls-input-with-icon" placeholder="Search by Land ID, survey #, city, or area..." value={globalSearch} onChange={(e) => { setGlobalSearch(e.target.value); setLandPage(1); }} />
            </div>
            <select className="ls-select" style={{ width: 155 }} value={archiveView} onChange={(e) => { setArchiveView(e.target.value); setLandPage(1); }}>
              <option value="active">Active Records</option>
              <option value="archived">Archived Only</option>
              <option value="all">All Records</option>
            </select>
            <select className="ls-select" style={{ width: 160 }} value={landCity} onChange={(e) => { setLandCity(e.target.value); setLandPage(1); }}>
              <option value="">All Cities</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="ls-select" style={{ width: 165 }} value={landStatus} onChange={(e) => { setLandStatus(e.target.value); setLandPage(1); }}>
              <option value="">All Status</option>
              <option value="pending">Available / Pending</option>
              <option value="owned">Allocated / Owned</option>
              <option value="under_review">Under Review</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {filteredLands.length === 0 ? (
            <EmptyState title="No land records match" description="Try adjusting your search or filter selections." />
          ) : (
            <div className="ls-card" style={{ overflow: "hidden" }}>
              <div className="ls-table-wrap">
                <table className="ls-table">
                  <thead>
                    <tr>
                      <th>Land ID</th>
                      <th>Location &amp; Area</th>
                      <th>Size</th>
                      <th>Valuation</th>
                      <th>Status</th>
                      <th>Document</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedLands.map((l) => {
                      const isAllocated = l.status === "owned" || Boolean(l.allocatedTo);
                      return (
                        <tr key={l._id} style={{ opacity: l.archived ? 0.72 : 1 }}>
                          <td style={{ fontWeight: 700 }}>{l.landId || "—"}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{l.area}</div>
                            <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{l.location}</div>
                          </td>
                          <td>{l.size} sq.ft</td>
                          <td style={{ fontWeight: 600 }}>{formatINR(l.price)}</td>
                          <td>
                            {l.archived ? (
                              <StatusBadge status="archived" label="Archived" />
                            ) : (
                              <StatusBadge status={l.status === "pending" && l.registrationStatus === "approved" ? "available" : l.status} />
                            )}
                          </td>
                          <td>
                            {l.document ? (
                              <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setDocPreview({ open: true, filename: l.document, title: `${l.landId || "Land"} Document` })}>
                                <FileText size={13} /> View
                              </button>
                            ) : "—"}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div style={{ display: "inline-flex", gap: 6 }}>
                              <button className="ls-icon-btn" style={{ width: 32, height: 32 }} title="View Details & Map" onClick={() => setViewLand(l)}><Eye size={14} /></button>
                              {!l.archived && (
                                <button className="ls-icon-btn" style={{ width: 32, height: 32 }} title="Edit Land" onClick={() => openEditModal(l)}><Edit3 size={14} /></button>
                              )}
                              {!l.archived && (
                                <button
                                  className="ls-icon-btn"
                                  style={{ width: 32, height: 32, color: "var(--ls-warning)" }}
                                  title="Archive / Deactivate (preserves history)"
                                  onClick={() => { setArchiveReason(""); setArchiveTarget(l); }}
                                >
                                  <Archive size={14} />
                                </button>
                              )}
                              {!isAllocated && (
                                <button
                                  className="ls-icon-btn"
                                  style={{ width: 32, height: 32, color: "var(--ls-danger)" }}
                                  title="Delete Unverified Record"
                                  onClick={() => { setDeleteReason(""); setDeleteTarget(l); }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination currentPage={landPage} totalPages={Math.ceil(filteredLands.length / PAGE_SIZE)} totalItems={filteredLands.length} pageSize={PAGE_SIZE} onPageChange={setLandPage} />
            </div>
          )}
        </div>
      )}

      {/* REGISTERED PROPERTIES */}
      {activeTab === "registered" && (
        <div>
          <PageHeader eyebrow="Allocated Titles" title="Registered Properties" subtitle="All active land parcels allocated to verified citizens." />
          {registeredLands.length === 0 ? (
            <EmptyState icon={Landmark} title="No allocated properties yet" description="Approved claims and registrations will appear here." />
          ) : (
            <div className="ls-card" style={{ overflow: "hidden" }}>
              <div className="ls-table-wrap">
                <table className="ls-table">
                  <thead>
                    <tr>
                      <th>Land ID</th>
                      <th>Property</th>
                      <th>Registered Owner</th>
                      <th>Size</th>
                      <th>Valuation</th>
                      <th style={{ textAlign: "right" }}>Inspect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registeredLands.map((l) => (
                      <tr key={l._id}>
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
                        <td style={{ textAlign: "right" }}>
                          <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setViewLand(l)}>
                            <MapPin size={13} /> Details &amp; Map
                          </button>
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

      {/* NOTIFICATIONS FEED */}
      {activeTab === "notifications" && (
        <div>
          <PageHeader
            eyebrow="Alerts & Updates"
            title="Notifications"
            subtitle="Complete feed stored in MongoDB."
            actions={<button className="ls-btn ls-btn-outline ls-btn-sm" onClick={markAllNotifRead}><CheckCheck size={14} /> Mark All Read</button>}
          />
          {notifications.length === 0 ? (
            <EmptyState icon={Bell} title="No notifications" description="Activity updates will appear here automatically." />
          ) : (
            <div className="ls-card" style={{ overflow: "hidden" }}>
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.read) markNotifRead(n.id);
                    if (n.linkTab) setActiveTab(n.linkTab);
                  }}
                  style={{
                    padding: "16px 20px",
                    borderBottom: "1px solid var(--ls-border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                    background: n.read ? "#FFFFFF" : "var(--ls-sage-tint)",
                    cursor: "pointer",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ls-charcoal)" }}>{n.title}</div>
                    <div style={{ fontSize: 13, color: "var(--ls-grey)", marginTop: 2 }}>{n.message}</div>
                    <div style={{ fontSize: 11.5, color: "var(--ls-grey-light)", marginTop: 4, textTransform: "capitalize" }}>{n.category} · {n.date} · {n.time}</div>
                  </div>
                  {!n.read && <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#E8BD08", flexShrink: 0 }} />}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "profile" && <MyProfile onBack={() => setActiveTab("overview")} />}

      {/* MAP & DETAIL MODAL */}
      {viewLand && (
        <div className="ls-modal-backdrop" onClick={() => setViewLand(null)}>
          <div className="ls-modal ls-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div>
                <h4 style={{ margin: 0, fontSize: 18 }}>{viewLand.area}, {viewLand.location}</h4>
                <div style={{ fontSize: 12.5, color: "var(--ls-grey)" }}>{viewLand.landId} · {formatINR(viewLand.price)} · {viewLand.size} sq.ft</div>
              </div>
              <button className="ls-icon-btn" onClick={() => setViewLand(null)}><X size={16} /></button>
            </div>
            <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {viewLand.archived && (
                <div style={{ padding: 12, borderRadius: 10, background: "#F3F4F6", border: "1px solid #E5E7EB", fontSize: 13 }}>
                  <strong>Archived Reason:</strong> {viewLand.archivedReason || "Deactivated"}
                </div>
              )}
              <MapSection land={viewLand} height={320} compact />
            </div>
            <div className="ls-modal-footer">
              {viewLand.document && (
                <button className="ls-btn ls-btn-outline" onClick={() => setDocPreview({ open: true, filename: viewLand.document, title: `${viewLand.landId} Document` })}>
                  <FileText size={14} /> View Document
                </button>
              )}
              <button className="ls-btn ls-btn-primary" onClick={() => setViewLand(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT LAND MODAL */}
      {editLand && (
        <div className="ls-modal-backdrop" onClick={() => setEditLand(null)}>
          <div className="ls-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <h4 style={{ margin: 0, fontSize: 18 }}>Edit Land Record ({editLand.landId})</h4>
              <button className="ls-icon-btn" onClick={() => setEditLand(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="ls-modal-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label className="ls-label">Location / City</label>
                  <input className="ls-input" value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Area / Locality</label>
                  <input className="ls-input" value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Size (sq.ft)</label>
                  <input className="ls-input" value={editForm.size} onChange={(e) => setEditForm({ ...editForm, size: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Price (₹)</label>
                  <input type="number" className="ls-input" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Latitude</label>
                  <input type="number" step="any" className="ls-input" value={editForm.lat} onChange={(e) => setEditForm({ ...editForm, lat: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Longitude</label>
                  <input type="number" step="any" className="ls-input" value={editForm.lng} onChange={(e) => setEditForm({ ...editForm, lng: e.target.value })} />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="ls-label">Description</label>
                  <textarea className="ls-textarea" rows={2} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="ls-label">Reason for Modification (Audit Log)</label>
                  <input className="ls-input" placeholder="e.g. Corrected valuation or area typo" value={editForm.reason} onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })} />
                </div>
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setEditLand(null)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn-primary" disabled={savingEdit}>{savingEdit ? "Saving..." : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVE MODAL */}
      {archiveTarget && (
        <div className="ls-modal-backdrop" onClick={() => setArchiveTarget(null)}>
          <div className="ls-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Archive size={20} color="#B45309" />
                <h4 style={{ margin: 0 }}>Archive / Deactivate Land</h4>
              </div>
              <button className="ls-icon-btn" onClick={() => setArchiveTarget(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleArchiveLand}>
              <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <p style={{ margin: 0, fontSize: 13.5, color: "var(--ls-grey)", lineHeight: 1.6 }}>
                  Archiving <strong>{archiveTarget.landId}</strong> removes it from Explore Lands while preserving all ownership and transfer history in MongoDB. This action is logged in the Admin audit trail.
                </p>
                <div>
                  <label className="ls-label">Mandatory Reason *</label>
                  <textarea className="ls-textarea" rows={3} required placeholder="Explain why this land record is being archived..." value={archiveReason} onChange={(e) => setArchiveReason(e.target.value)} />
                </div>
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setArchiveTarget(null)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn-mustard" disabled={actionLoading}>{actionLoading ? "Archiving..." : "Archive Record"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAFE DELETE MODAL */}
      {deleteTarget && (
        <div className="ls-modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="ls-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <AlertCircle size={20} color="#B91C1C" />
                <h4 style={{ margin: 0 }}>Delete Unverified Record</h4>
              </div>
              <button className="ls-icon-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleDeleteLand}>
              <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <p style={{ margin: 0, fontSize: 13.5, color: "var(--ls-grey)", lineHeight: 1.6 }}>
                  Only unallocated records without active ownership or transfer workflows can be deleted. Approved ownership history is strictly protected on the backend.
                </p>
                <div>
                  <label className="ls-label">Deletion Reason *</label>
                  <textarea className="ls-textarea" rows={2} required placeholder="e.g. Duplicate draft entry / invalid submission" value={deleteReason} onChange={(e) => setDeleteReason(e.target.value)} />
                </div>
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setDeleteTarget(null)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn-danger" disabled={actionLoading}>{actionLoading ? "Deleting..." : "Confirm Delete"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DocumentViewer open={docPreview.open} filename={docPreview.filename} title={docPreview.title} onClose={() => setDocPreview({ open: false, filename: "", title: "" })} />
    </PortalLayout>
  );
}
