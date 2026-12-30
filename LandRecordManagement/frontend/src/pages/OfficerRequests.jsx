import React, { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";
import {
  Search,
  FileText,
  Check,
  X,
  Eye,
  Clock,
  Users,
  Layers,
  List,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import DocumentViewer from "../components/ui/DocumentViewer";
import { SkeletonTable } from "../components/ui/LoadingSkeleton";
import Pagination from "../components/Pagination";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatDate, formatINR } from "../utils/helpers";

const PAGE_SIZE = 10;

export default function OfficerRequests({ mode = "ownership", onUpdated }) {
  const toast = useToast();
  const token = localStorage.getItem("token");

  const [tab, setTab] = useState(mode);
  const [viewLayout, setViewLayout] = useState("grouped"); // grouped | table
  const [groups, setGroups] = useState([]);
  const [requests, setRequests] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState(null);
  const [notes, setNotes] = useState("");
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });
  const [approveConfirm, setApproveConfirm] = useState(null); // { kind, item }
  const [rejectModal, setRejectModal] = useState(null); // { kind, item }
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    setTab(mode);
    setPage(1);
  }, [mode]);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [grpRes, reqRes, trRes] = await Promise.all([
        axios.get(`${API_ORIGIN}/api/ownership/grouped`, { headers }),
        axios.get(`${API_ORIGIN}/api/ownership/all`, { headers }),
        axios.get(`${API_ORIGIN}/api/transfer`, { headers }),
      ]);
      setGroups(grpRes.data || []);
      setRequests(reqRes.data || []);
      setTransfers(trRes.data || []);
    } catch (_) {
      toast.error("Failed to fetch verification requests.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkUnderReview = async (reqItem) => {
    setProcessing(true);
    try {
      await axios.put(
        `${API_ORIGIN}/api/ownership/review/${reqItem._id}`,
        { verificationNotes: notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Application ${reqItem.requestId} marked as Under Review.`);
      setDetail(null);
      await loadData();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update status.");
    } finally {
      setProcessing(false);
    }
  };

  const executeApprove = async () => {
    if (!approveConfirm) return;
    setProcessing(true);
    try {
      const { kind, item } = approveConfirm;
      if (kind === "ownership") {
        const res = await axios.put(
          `${API_ORIGIN}/api/ownership/approve/${item._id}`,
          { verificationNotes: notes },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success(res.data.message || "Ownership request approved!");
      } else {
        await axios.put(
          `${API_ORIGIN}/api/transfer/${item._id}`,
          { status: "approved" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Transfer approved and ownership updated.");
      }
      setApproveConfirm(null);
      setDetail(null);
      setNotes("");
      await loadData();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Approval failed.");
      await loadData();
    } finally {
      setProcessing(false);
    }
  };

  const executeReject = async (e) => {
    e.preventDefault();
    if (!rejectModal) return;
    if (rejectModal.kind === "ownership" && !rejectionReason.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }
    setProcessing(true);
    try {
      const { kind, item } = rejectModal;
      if (kind === "ownership") {
        await axios.put(
          `${API_ORIGIN}/api/ownership/reject/${item._id}`,
          { rejectionReason: rejectionReason.trim(), verificationNotes: notes },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Ownership request rejected.");
      } else {
        await axios.put(
          `${API_ORIGIN}/api/transfer/${item._id}`,
          { status: "rejected" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Transfer request rejected.");
      }
      setRejectModal(null);
      setRejectionReason("");
      setDetail(null);
      setNotes("");
      await loadData();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Rejection failed.");
    } finally {
      setProcessing(false);
    }
  };

  const q = search.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    return groups
      .map((g) => {
        const applicants = g.applicants.filter((r) => {
          const mS = !statusFilter || r.status === statusFilter;
          const mQ =
            !q ||
            g.land?.landId?.toLowerCase().includes(q) ||
            g.land?.location?.toLowerCase().includes(q) ||
            g.land?.area?.toLowerCase().includes(q) ||
            r.requestId?.toLowerCase().includes(q) ||
            r.fullName?.toLowerCase().includes(q) ||
            r.citizen?.name?.toLowerCase().includes(q);
          return mS && mQ;
        });
        return { ...g, applicants };
      })
      .filter((g) => g.applicants.length > 0);
  }, [groups, search, statusFilter]);

  const filteredOwn = useMemo(() => {
    return requests.filter((r) => {
      const mQ =
        !q ||
        r.requestId?.toLowerCase().includes(q) ||
        r.fullName?.toLowerCase().includes(q) ||
        r.land?.landId?.toLowerCase().includes(q) ||
        (r.land?.location || r.landSnapshot?.location || "").toLowerCase().includes(q);
      const mS = !statusFilter || r.status === statusFilter;
      return mQ && mS;
    });
  }, [requests, q, statusFilter]);

  const filteredTr = useMemo(() => {
    return transfers.filter((t) => {
      const mQ =
        !q ||
        t.currentOwnerName?.toLowerCase().includes(q) ||
        t.newOwnerName?.toLowerCase().includes(q) ||
        t.newOwnerEmail?.toLowerCase().includes(q) ||
        t.landId?.location?.toLowerCase().includes(q);
      const mS = !statusFilter || t.status === statusFilter;
      return mQ && mS;
    });
  }, [transfers, q, statusFilter]);

  const activeList = tab === "ownership" ? filteredOwn : filteredTr;
  const paged = activeList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        eyebrow="Verification Workspace"
        title={tab === "ownership" ? "Ownership Requests" : "Transfer Requests"}
        subtitle={
          tab === "ownership"
            ? "Competing applications for the same land parcel are grouped together. Approving one atomically allocates the land and closes other pending claims."
            : "Inspect signed transfer deeds, confirm buyer records, and authorize ownership transfers."
        }
        actions={
          tab === "ownership" && (
            <div style={{ display: "flex", gap: 6, background: "var(--ls-surface-alt)", padding: 4, borderRadius: 10 }}>
              <button
                className="ls-btn ls-btn-sm"
                style={{
                  background: viewLayout === "grouped" ? "#FFFFFF" : "transparent",
                  color: viewLayout === "grouped" ? "var(--ls-charcoal)" : "var(--ls-grey)",
                  borderColor: "transparent",
                  boxShadow: viewLayout === "grouped" ? "var(--ls-shadow-xs)" : "none",
                }}
                onClick={() => setViewLayout("grouped")}
              >
                <Layers size={14} /> Grouped by Land
              </button>
              <button
                className="ls-btn ls-btn-sm"
                style={{
                  background: viewLayout === "table" ? "#FFFFFF" : "transparent",
                  color: viewLayout === "table" ? "var(--ls-charcoal)" : "var(--ls-grey)",
                  borderColor: "transparent",
                  boxShadow: viewLayout === "table" ? "var(--ls-shadow-xs)" : "none",
                }}
                onClick={() => setViewLayout("table")}
              >
                <List size={14} /> All Rows
              </button>
            </div>
          )
        }
      />

      <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <div className="ls-input-icon-wrap" style={{ flex: 1, minWidth: 220 }}>
          <span className="ls-input-icon"><Search size={15} /></span>
          <input className="ls-input ls-input-with-icon" placeholder="Search Land ID, Request ID, applicant, or location..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="ls-select" style={{ width: 175 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          {tab === "ownership" && <option value="under_review">Under Review</option>}
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : tab === "ownership" && viewLayout === "grouped" ? (
        filteredGroups.length === 0 ? (
          <EmptyState title="No ownership applications found" description="No land parcels have matching ownership requests." />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {filteredGroups.map((g) => {
              const competing = g.totalApplicants >= 2;
              return (
                <div key={g.groupKey} className="ls-card" style={{ overflow: "hidden" }}>
                  {/* Land Group Header */}
                  <div
                    style={{
                      padding: "16px 22px",
                      background: competing && !g.isAllocated ? "#FFFBEB" : "var(--ls-surface)",
                      borderBottom: "1px solid var(--ls-border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 6, background: "var(--ls-charcoal)", color: "#FFFFFF" }}>
                          {g.land?.landId || "Land"}
                        </span>
                        <h4 style={{ margin: 0, fontSize: 16 }}>
                          {g.land?.area}, {g.land?.location}
                        </h4>
                        <StatusBadge status={g.isAllocated ? "owned" : "available"} label={g.isAllocated ? "Allocated" : "Open for Review"} />
                        {competing && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: "#FEF3C7", color: "#92400E", border: "1px solid #FDE68A" }}>
                            <AlertTriangle size={12} /> {g.totalApplicants} Competing Applicants
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 4 }}>
                        Size: {g.land?.size || "—"} sq.ft · Valuation: {g.land?.price ? formatINR(g.land.price) : "—"} ·{" "}
                        <Users size={12} style={{ verticalAlign: "middle" }} /> {g.totalApplicants} total application(s)
                      </div>
                    </div>
                  </div>

                  {/* Applicants Table within this Land */}
                  <div className="ls-table-wrap">
                    <table className="ls-table">
                      <thead>
                        <tr>
                          <th>Request ID</th>
                          <th>Applicant</th>
                          <th>Applied Date</th>
                          <th>Document</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {g.applicants.map((r) => {
                          const actionable = !g.isAllocated && (r.status === "pending" || r.status === "under_review");
                          return (
                            <tr key={r._id}>
                              <td style={{ fontWeight: 700 }}>{r.requestId || "—"}</td>
                              <td>
                                <div style={{ fontWeight: 600 }}>{r.fullName || r.citizen?.name}</div>
                                <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{r.email} · {r.contact}</div>
                              </td>
                              <td>{formatDate(r.createdAt)}</td>
                              <td>
                                {r.aadhar ? (
                                  <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setDocPreview({ open: true, filename: r.aadhar, title: `Aadhaar — ${r.fullName}` })}>
                                    <FileText size={13} /> View
                                  </button>
                                ) : "—"}
                              </td>
                              <td>
                                <StatusBadge status={r.status} />
                                {r.status === "rejected" && r.rejectionReason && (
                                  <div style={{ fontSize: 11.5, color: "var(--ls-danger)", marginTop: 3, maxWidth: 220 }}>
                                    {r.rejectionReason}
                                  </div>
                                )}
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                                  <button
                                    className="ls-icon-btn"
                                    style={{ width: 32, height: 32 }}
                                    title="Details"
                                    onClick={() => { setDetail({ kind: "ownership", item: r }); setNotes(r.verificationNotes || ""); }}
                                  >
                                    <Eye size={14} />
                                  </button>
                                  {actionable && (
                                    <>
                                      {r.status === "pending" && (
                                        <button className="ls-btn ls-btn-outline ls-btn-sm" style={{ color: "#1D4ED8", borderColor: "#BFDBFE" }} onClick={() => handleMarkUnderReview(r)}>
                                          <Clock size={12} /> Review
                                        </button>
                                      )}
                                      <button className="ls-btn ls-btn-success ls-btn-sm" onClick={() => { setNotes(r.verificationNotes || ""); setApproveConfirm({ kind: "ownership", item: r }); }}>
                                        <Check size={13} /> Approve
                                      </button>
                                      <button className="ls-btn ls-btn-danger ls-btn-sm" onClick={() => { setNotes(r.verificationNotes || ""); setRejectionReason(""); setRejectModal({ kind: "ownership", item: r }); }}>
                                        <X size={13} /> Reject
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeList.length === 0 ? (
        <EmptyState title="No requests found" description="No records match your current search or filter." />
      ) : (
        <div className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-table-wrap">
            {tab === "ownership" ? (
              <table className="ls-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Applicant</th>
                    <th>Land Parcel</th>
                    <th>Date</th>
                    <th>Aadhaar</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((r) => {
                    const land = r.land || r.landSnapshot || {};
                    const actionable = r.status === "pending" || r.status === "under_review";
                    return (
                      <tr key={r._id}>
                        <td style={{ fontWeight: 700 }}>{r.requestId || "—"}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{r.fullName || r.citizen?.name || "—"}</div>
                          <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{r.contact || r.email}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{land.area || "—"}</div>
                          <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{land.landId ? `${land.landId} · ` : ""}{land.location || "—"}</div>
                        </td>
                        <td>{formatDate(r.createdAt)}</td>
                        <td>
                          {r.aadhar ? (
                            <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setDocPreview({ open: true, filename: r.aadhar, title: `Aadhaar — ${r.fullName}` })}>
                              <FileText size={13} /> View
                            </button>
                          ) : "—"}
                        </td>
                        <td><StatusBadge status={r.status} /></td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <button className="ls-icon-btn" style={{ width: 32, height: 32 }} onClick={() => { setDetail({ kind: "ownership", item: r }); setNotes(r.verificationNotes || ""); }}><Eye size={14} /></button>
                            {actionable && (
                              <>
                                <button className="ls-btn ls-btn-success ls-btn-sm" onClick={() => setApproveConfirm({ kind: "ownership", item: r })}><Check size={13} /> Approve</button>
                                <button className="ls-btn ls-btn-danger ls-btn-sm" onClick={() => { setRejectionReason(""); setRejectModal({ kind: "ownership", item: r }); }}><X size={13} /> Reject</button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="ls-table">
                <thead>
                  <tr>
                    <th>Land Parcel</th>
                    <th>Current Owner</th>
                    <th>Proposed New Owner</th>
                    <th>Date</th>
                    <th>Document</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((t) => (
                    <tr key={t._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t.landId?.area || t.landId?.location || "—"}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{t.landId?.landId || ""} {t.landId?.location || ""}</div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{t.currentOwnerName}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t.newOwnerName}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{t.newOwnerEmail}</div>
                      </td>
                      <td>{t.date || formatDate(t.createdAt)}</td>
                      <td>
                        {t.document ? (
                          <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setDocPreview({ open: true, filename: t.document, title: `Transfer Deed — ${t.landId?.landId || ""}` })}>
                            <FileText size={13} /> View
                          </button>
                        ) : "—"}
                      </td>
                      <td><StatusBadge status={t.status} /></td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button className="ls-icon-btn" style={{ width: 32, height: 32 }} onClick={() => setDetail({ kind: "transfer", item: t })}><Eye size={14} /></button>
                          {t.status === "pending" && (
                            <>
                              <button className="ls-btn ls-btn-success ls-btn-sm" onClick={() => setApproveConfirm({ kind: "transfer", item: t })}><Check size={13} /> Approve</button>
                              <button className="ls-btn ls-btn-danger ls-btn-sm" onClick={() => setRejectModal({ kind: "transfer", item: t })}><X size={13} /> Reject</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pagination currentPage={page} totalPages={Math.ceil(activeList.length / PAGE_SIZE)} totalItems={activeList.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </div>
      )}

      {/* DETAIL MODAL */}
      {detail && (
        <div className="ls-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="ls-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <h4 style={{ margin: 0, fontSize: 18 }}>
                {detail.kind === "ownership" ? `Application ${detail.item.requestId}` : "Transfer Request Details"}
              </h4>
              <button className="ls-icon-btn" onClick={() => setDetail(null)}><X size={16} /></button>
            </div>
            <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="ls-label" style={{ margin: 0 }}>Status</span>
                <StatusBadge status={detail.item.status} />
              </div>
              {detail.kind === "ownership" ? (
                <>
                  <div style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                    <div className="ls-label">Applicant</div>
                    <div style={{ fontWeight: 700 }}>{detail.item.fullName}</div>
                    <div className="ls-small ls-muted">{detail.item.email} · {detail.item.contact}</div>
                    <div className="ls-small ls-muted" style={{ marginTop: 4 }}>{detail.item.address}</div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                    <div className="ls-label">Land Parcel</div>
                    <div style={{ fontWeight: 700 }}>{detail.item.land?.area || detail.item.landSnapshot?.area} — {detail.item.land?.location || detail.item.landSnapshot?.location}</div>
                    <div className="ls-small ls-muted">ID: {detail.item.land?.landId || detail.item.landSnapshot?.landId || "—"}</div>
                  </div>
                  {(detail.item.status === "pending" || detail.item.status === "under_review") && (
                    <div>
                      <label className="ls-label">Internal Verification Notes</label>
                      <textarea className="ls-textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add verification remarks..." />
                    </div>
                  )}
                  {detail.item.rejectionReason && (
                    <div style={{ padding: 11, borderRadius: 10, background: "var(--ls-danger-bg)", border: "1px solid var(--ls-danger-border)", color: "var(--ls-danger)", fontSize: 13 }}>
                      <strong>Rejection Reason:</strong> {detail.item.rejectionReason}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                    <div className="ls-label">Parties</div>
                    <div style={{ fontWeight: 700 }}>{detail.item.currentOwnerName} → {detail.item.newOwnerName}</div>
                    <div className="ls-small ls-muted">Buyer Email: {detail.item.newOwnerEmail}</div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                    <div className="ls-label">Reason &amp; Transfer Date</div>
                    <div style={{ fontWeight: 600 }}>{detail.item.reason || "Ownership transfer"}</div>
                    <div className="ls-small ls-muted">{detail.item.date || formatDate(detail.item.createdAt)}</div>
                  </div>
                </>
              )}
            </div>
            <div className="ls-modal-footer">
              {(detail.item.aadhar || detail.item.document) && (
                <button className="ls-btn ls-btn-outline" onClick={() => setDocPreview({ open: true, filename: detail.item.aadhar || detail.item.document, title: "Submitted Document" })}>
                  <FileText size={14} /> Open Document
                </button>
              )}
              <button className="ls-btn ls-btn-primary" onClick={() => setDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* APPROVE CONFIRMATION */}
      {approveConfirm && (
        <div className="ls-modal-backdrop" onClick={() => setApproveConfirm(null)}>
          <div className="ls-modal" style={{ maxWidth: 470 }} onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <CheckCircle2 size={20} color="#15803D" />
                <h4 style={{ margin: 0 }}>Confirm Approval</h4>
              </div>
              <button className="ls-icon-btn" onClick={() => setApproveConfirm(null)}><X size={16} /></button>
            </div>
            <div className="ls-modal-body">
              <p style={{ margin: 0, fontSize: 14, color: "var(--ls-grey)", lineHeight: 1.65 }}>
                {approveConfirm.kind === "ownership"
                  ? "Approving this applicant atomically assigns ownership of the parcel, removes it from Explore Lands, and automatically rejects all other competing pending applications with a notification explaining why."
                  : `Approving this transfer will reassign ownership to ${approveConfirm.item.newOwnerName} (${approveConfirm.item.newOwnerEmail}).`}
              </p>
            </div>
            <div className="ls-modal-footer">
              <button className="ls-btn ls-btn-outline" onClick={() => setApproveConfirm(null)}>Cancel</button>
              <button className="ls-btn ls-btn-sage" disabled={processing} onClick={executeApprove}>
                {processing ? "Processing..." : "Confirm & Approve"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT MODAL */}
      {rejectModal && (
        <div className="ls-modal-backdrop" onClick={() => setRejectModal(null)}>
          <div className="ls-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <AlertCircle size={20} color="#B91C1C" />
                <h4 style={{ margin: 0 }}>Confirm Rejection</h4>
              </div>
              <button className="ls-icon-btn" onClick={() => setRejectModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={executeReject}>
              <div className="ls-modal-body">
                {rejectModal.kind === "ownership" ? (
                  <>
                    <label className="ls-label">Mandatory Rejection Reason *</label>
                    <textarea
                      className="ls-textarea"
                      rows={3}
                      required
                      placeholder="Explain why this ownership request is being rejected..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                    />
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: 14, color: "var(--ls-grey)" }}>
                    Are you sure you want to reject this ownership transfer request?
                  </p>
                )}
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setRejectModal(null)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn-danger" disabled={processing}>
                  {processing ? "Rejecting..." : "Confirm & Reject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DocumentViewer
        open={docPreview.open}
        filename={docPreview.filename}
        title={docPreview.title}
        onClose={() => setDocPreview({ open: false, filename: "", title: "" })}
      />
    </div>
  );
}
