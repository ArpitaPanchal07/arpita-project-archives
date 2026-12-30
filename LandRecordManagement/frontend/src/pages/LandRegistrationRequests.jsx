import React, { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import {
  Search,
  FileText,
  Check,
  X,
  Eye,
  Clock,
  AlertCircle,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import DocumentViewer from "../components/ui/DocumentViewer";
import MapSection from "../components/ui/MapSection";
import { SkeletonTable } from "../components/ui/LoadingSkeleton";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatDate, formatINR } from "../utils/helpers";

export default function LandRegistrationRequests({ onUpdated }) {
  const toast = useToast();
  const token = localStorage.getItem("token");

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [detail, setDetail] = useState(null);
  const [notes, setNotes] = useState("");
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [approveModal, setApproveModal] = useState(null);
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API_ORIGIN}/api/land/registrations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setItems(res.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load registration requests.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((l) => {
      const mQ =
        !q ||
        l.landId?.toLowerCase().includes(q) ||
        l.surveyNumber?.toLowerCase().includes(q) ||
        l.location?.toLowerCase().includes(q) ||
        l.area?.toLowerCase().includes(q) ||
        l.owner?.name?.toLowerCase().includes(q) ||
        l.owner?.email?.toLowerCase().includes(q);
      const mS = !statusFilter || l.registrationStatus === statusFilter;
      return mQ && mS;
    });
  }, [items, search, statusFilter]);

  const handleMarkUnderReview = async (land) => {
    setProcessing(true);
    try {
      await axios.put(
        `${API_ORIGIN}/api/land/registrations/${land._id}/review`,
        { verificationNotes: notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Registration ${land.landId} moved to Under Review.`);
      setDetail(null);
      await load();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update status.");
    } finally {
      setProcessing(false);
    }
  };

  const handleApprove = async () => {
    if (!approveModal) return;
    setProcessing(true);
    try {
      await axios.put(
        `${API_ORIGIN}/api/land/registrations/${approveModal._id}/approve`,
        { verificationNotes: notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Registration ${approveModal.landId} approved and registered to owner.`);
      setApproveModal(null);
      setDetail(null);
      setNotes("");
      await load();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Approval failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }
    setProcessing(true);
    try {
      await axios.put(
        `${API_ORIGIN}/api/land/registrations/${rejectModal._id}/reject`,
        { rejectionReason: rejectionReason.trim(), verificationNotes: notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Registration ${rejectModal.landId} rejected.`);
      setRejectModal(null);
      setRejectionReason("");
      setDetail(null);
      setNotes("");
      await load();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Rejection failed.");
    } finally {
      setProcessing(false);
    }
  };

  const counts = {
    all: items.length,
    pending: items.filter((l) => l.registrationStatus === "pending").length,
    under_review: items.filter((l) => l.registrationStatus === "under_review").length,
    approved: items.filter((l) => l.registrationStatus === "approved").length,
    rejected: items.filter((l) => l.registrationStatus === "rejected").length,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Citizen Submissions"
        title="Land Registration Requests"
        subtitle="Review citizen-submitted land parcels, verify survey numbers and ownership deeds, record notes, and approve or reject with a reason."
      />

      {/* Quick Filter Pills */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        {[
          { id: "", label: `All (${counts.all})` },
          { id: "pending", label: `Pending (${counts.pending})` },
          { id: "under_review", label: `Under Review (${counts.under_review})` },
          { id: "approved", label: `Approved (${counts.approved})` },
          { id: "rejected", label: `Rejected (${counts.rejected})` },
        ].map((p) => (
          <button
            key={p.id}
            onClick={() => setStatusFilter(p.id)}
            className="ls-btn ls-btn-sm"
            style={{
              background: statusFilter === p.id ? "var(--ls-charcoal)" : "#FFFFFF",
              color: statusFilter === p.id ? "#FFFFFF" : "var(--ls-grey)",
              borderColor: statusFilter === p.id ? "var(--ls-charcoal)" : "var(--ls-border)",
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 20 }}>
        <div className="ls-input-icon-wrap">
          <span className="ls-input-icon"><Search size={15} /></span>
          <input
            className="ls-input ls-input-with-icon"
            placeholder="Search by Land ID, Survey Number, applicant name, city, or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No land registration requests"
          description="Citizen-submitted land registration applications will appear here for officer review."
        />
      ) : (
        <div className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-table-wrap">
            <table className="ls-table">
              <thead>
                <tr>
                  <th>Land ID / Survey</th>
                  <th>Applicant</th>
                  <th>Location &amp; Type</th>
                  <th>Size / Price</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => {
                  const st = l.registrationStatus || "pending";
                  const actionable = st === "pending" || st === "under_review";
                  return (
                    <tr key={l._id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{l.landId || "—"}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{l.surveyNumber || "No survey #"}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.owner?.fullName || l.owner?.name || "—"}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{l.owner?.email || ""}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.area}, {l.location}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)", textTransform: "capitalize" }}>{l.landType}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.size} sq.ft</div>
                        <div style={{ fontSize: 12, color: "var(--ls-sage-dark)", fontWeight: 600 }}>{formatINR(l.price)}</div>
                      </td>
                      <td>{formatDate(l.createdAt)}</td>
                      <td><StatusBadge status={st} /></td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                          <button
                            className="ls-icon-btn"
                            style={{ width: 32, height: 32 }}
                            title="Inspect Details & Documents"
                            onClick={() => {
                              setDetail(l);
                              setNotes(l.verificationNotes || "");
                            }}
                          >
                            <Eye size={14} />
                          </button>
                          {actionable && (
                            <>
                              <button
                                className="ls-btn ls-btn-success ls-btn-sm"
                                onClick={() => {
                                  setNotes(l.verificationNotes || "");
                                  setApproveModal(l);
                                }}
                              >
                                <Check size={13} /> Approve
                              </button>
                              <button
                                className="ls-btn ls-btn-danger ls-btn-sm"
                                onClick={() => {
                                  setNotes(l.verificationNotes || "");
                                  setRejectionReason("");
                                  setRejectModal(l);
                                }}
                              >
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
      )}

      {/* DETAIL MODAL */}
      {detail && (
        <div className="ls-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="ls-modal ls-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div>
                <h4 style={{ margin: 0, fontSize: 18 }}>
                  Registration {detail.landId} — {detail.area}, {detail.location}
                </h4>
                <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2 }}>
                  Submitted by {detail.owner?.fullName || detail.owner?.name} ({detail.owner?.email})
                </div>
              </div>
              <button className="ls-icon-btn" onClick={() => setDetail(null)}><X size={16} /></button>
            </div>
            <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="ls-label" style={{ margin: 0 }}>Current Status</span>
                <StatusBadge status={detail.registrationStatus} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
                {[
                  { label: "Survey Number", value: detail.surveyNumber || "—" },
                  { label: "Land Type", value: detail.landType },
                  { label: "Plot Size", value: `${detail.size} sq.ft` },
                  { label: "Estimated Price", value: formatINR(detail.price) },
                  { label: "State / Pincode", value: [detail.state, detail.pincode].filter(Boolean).join(" ") || "—" },
                  { label: "Submitted On", value: formatDate(detail.createdAt) },
                ].map((f, i) => (
                  <div key={i} style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>{f.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2, textTransform: f.label === "Land Type" ? "capitalize" : "none" }}>{f.value}</div>
                  </div>
                ))}
              </div>

              {detail.description && (
                <div style={{ fontSize: 13.5, color: "var(--ls-grey)", lineHeight: 1.6 }}>
                  <strong style={{ color: "var(--ls-charcoal)" }}>Description:</strong> {detail.description}
                </div>
              )}

              {/* Documents */}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {detail.document && (
                  <button
                    className="ls-btn ls-btn-outline ls-btn-sm"
                    onClick={() => setDocPreview({ open: true, filename: detail.document, title: `${detail.landId} Ownership Document` })}
                  >
                    <FileText size={14} /> Primary Document
                  </button>
                )}
                {(detail.supportingDocuments || []).map((f, i) => (
                  <button
                    key={i}
                    className="ls-btn ls-btn-outline ls-btn-sm"
                    onClick={() => setDocPreview({ open: true, filename: f, title: `Supporting Document ${i + 1}` })}
                  >
                    <FileText size={14} /> Supporting #{i + 1}
                  </button>
                ))}
              </div>

              <MapSection land={detail} height={240} compact />

              {/* Internal Verification Notes */}
              {(detail.registrationStatus === "pending" || detail.registrationStatus === "under_review") && (
                <div>
                  <label className="ls-label">Internal Verification Notes</label>
                  <textarea
                    className="ls-textarea"
                    rows={2}
                    placeholder="Record verification observations (deed check, survey match, etc.)..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              )}

              {detail.rejectionReason && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--ls-danger-bg)", border: "1px solid var(--ls-danger-border)", color: "var(--ls-danger)", fontSize: 13 }}>
                  <strong>Rejection Reason:</strong> {detail.rejectionReason}
                </div>
              )}
            </div>

            <div className="ls-modal-footer">
              {(detail.registrationStatus === "pending" || detail.registrationStatus === "under_review") && (
                <>
                  {detail.registrationStatus === "pending" && (
                    <button
                      className="ls-btn ls-btn-outline"
                      style={{ color: "#1D4ED8", borderColor: "#BFDBFE" }}
                      disabled={processing}
                      onClick={() => handleMarkUnderReview(detail)}
                    >
                      <Clock size={14} /> Move to Under Review
                    </button>
                  )}
                  <button
                    className="ls-btn ls-btn-danger"
                    disabled={processing}
                    onClick={() => {
                      setRejectionReason("");
                      setRejectModal(detail);
                    }}
                  >
                    <X size={14} /> Reject
                  </button>
                  <button
                    className="ls-btn ls-btn-sage"
                    disabled={processing}
                    onClick={() => setApproveModal(detail)}
                  >
                    <Check size={14} /> Approve Registration
                  </button>
                </>
              )}
              <button className="ls-btn ls-btn-primary" onClick={() => setDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* APPROVE MODAL */}
      {approveModal && (
        <div className="ls-modal-backdrop" onClick={() => setApproveModal(null)}>
          <div className="ls-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <CheckCircle2 size={20} color="#15803D" />
                <h4 style={{ margin: 0 }}>Approve Registration</h4>
              </div>
              <button className="ls-icon-btn" onClick={() => setApproveModal(null)}><X size={16} /></button>
            </div>
            <div className="ls-modal-body">
              <p style={{ margin: 0, fontSize: 14, color: "var(--ls-grey)", lineHeight: 1.6 }}>
                Approving <strong>{approveModal.landId}</strong> ({approveModal.area}, {approveModal.location}) will verify ownership for{" "}
                <strong>{approveModal.owner?.fullName || approveModal.owner?.name}</strong> and add it to their My Lands portfolio.
              </p>
            </div>
            <div className="ls-modal-footer">
              <button className="ls-btn ls-btn-outline" onClick={() => setApproveModal(null)}>Cancel</button>
              <button className="ls-btn ls-btn-sage" disabled={processing} onClick={handleApprove}>
                {processing ? "Approving..." : "Confirm Approval"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT MODAL (MANDATORY REASON) */}
      {rejectModal && (
        <div className="ls-modal-backdrop" onClick={() => setRejectModal(null)}>
          <div className="ls-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <AlertCircle size={20} color="#B91C1C" />
                <h4 style={{ margin: 0 }}>Reject Registration</h4>
              </div>
              <button className="ls-icon-btn" onClick={() => setRejectModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleReject}>
              <div className="ls-modal-body">
                <label className="ls-label">Mandatory Rejection Reason *</label>
                <textarea
                  className="ls-textarea"
                  rows={3}
                  required
                  placeholder="Clearly explain why this land registration is rejected (the citizen will see this reason)..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setRejectModal(null)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn-danger" disabled={processing}>
                  {processing ? "Rejecting..." : "Confirm Rejection"}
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
