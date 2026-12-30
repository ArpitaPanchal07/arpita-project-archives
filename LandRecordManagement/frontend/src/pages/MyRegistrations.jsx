import React, { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import {
  FileText,
  PlusCircle,
  AlertCircle,
  CheckCircle2,
  Eye,
  X,
  RefreshCw,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import DocumentViewer from "../components/ui/DocumentViewer";
import MapSection from "../components/ui/MapSection";
import { SkeletonTable } from "../components/ui/LoadingSkeleton";
import { API_ORIGIN, formatDate, formatINR } from "../utils/helpers";

const getStatus = (l) => {
  if (l.registrationStatus) return l.registrationStatus;
  if (l.status === "owned") return "approved";
  if (l.status === "rejected") return "rejected";
  if (l.status === "under_review") return "under_review";
  return "pending";
};

export default function MyRegistrations({ registrations: propRegs, onRefresh, onNewRegistration }) {
  const token = localStorage.getItem("token");
  const [items, setItems] = useState(propRegs || []);
  const [loading, setLoading] = useState(!propRegs);
  const [error, setError] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [detail, setDetail] = useState(null);
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_ORIGIN}/api/land/my-registrations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setItems((res.data || []).map((l) => ({ ...l, registrationStatus: getStatus(l) })));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your registered lands.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (propRegs) setItems(propRegs.map((l) => ({ ...l, registrationStatus: getStatus(l) })));
  }, [propRegs]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { all: items.length, pending: 0, under_review: 0, approved: 0, rejected: 0 };
    items.forEach((l) => {
      const s = getStatus(l);
      if (c[s] !== undefined) c[s] += 1;
    });
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    if (statusTab === "all") return items;
    return items.filter((l) => getStatus(l) === statusTab);
  }, [items, statusTab]);

  return (
    <div>
      <PageHeader
        eyebrow="Citizen Submissions"
        title="My Registered Lands"
        subtitle="Track every land registration submitted under your account, view officer remarks, and access uploaded documents."
        breadcrumbs={[{ label: "Overview" }, { label: "My Registered Lands" }]}
        actions={
          <>
            <button
              className="ls-btn ls-btn-outline ls-btn-sm"
              onClick={() => { load(); onRefresh?.(); }}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button className="ls-btn ls-btn-primary" onClick={onNewRegistration}>
              <PlusCircle size={15} /> Register New Land
            </button>
          </>
        }
      />

      {error && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 16px", borderRadius: 10, background: "var(--ls-danger-bg)", border: "1px solid var(--ls-danger-border)", color: "var(--ls-danger)", fontSize: 13.5, marginBottom: 18 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><AlertCircle size={16} /> {error}</span>
          <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={load}>Retry</button>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
        {[
          { id: "all", label: `All Registrations (${counts.all})` },
          { id: "pending", label: `Pending (${counts.pending})` },
          { id: "under_review", label: `Under Review (${counts.under_review})` },
          { id: "approved", label: `Approved (${counts.approved})` },
          { id: "rejected", label: `Rejected (${counts.rejected})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusTab(tab.id)}
            className="ls-btn ls-btn-sm"
            style={{
              background: statusTab === tab.id ? "var(--ls-charcoal)" : "#FFFFFF",
              color: statusTab === tab.id ? "#FFFFFF" : "var(--ls-grey)",
              borderColor: statusTab === tab.id ? "var(--ls-charcoal)" : "var(--ls-border)",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonTable rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={statusTab === "all" ? "No land registrations yet" : `No ${statusTab.replace("_", " ")} registrations`}
          description={
            statusTab === "all"
              ? "Register a new land parcel with survey number and ownership documents to track it here."
              : "No applications match the selected status filter."
          }
          action={
            statusTab === "all" ? (
              <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={onNewRegistration}>
                Register New Land
              </button>
            ) : (
              <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setStatusTab("all")}>
                Show All Registrations
              </button>
            )
          }
        />
      ) : (
        <div className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-table-wrap">
            <table className="ls-table">
              <thead>
                <tr>
                  <th>Land ID</th>
                  <th>Land Title &amp; Location</th>
                  <th>Survey No</th>
                  <th>Land Area</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((land) => {
                  const st = getStatus(land);
                  const verificationLabel =
                    st === "approved"
                      ? "Verified"
                      : st === "under_review"
                      ? "In Review"
                      : st === "rejected"
                      ? "Rejected"
                      : "Awaiting Review";

                  return (
                    <tr key={land._id}>
                      <td style={{ fontWeight: 700 }}>{land.landId || "—"}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{land.area}, {land.location}</div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)", textTransform: "capitalize" }}>
                          {land.landType || "residential"} · {formatINR(land.price)}
                        </div>
                      </td>
                      <td>{land.surveyNumber || "—"}</td>
                      <td>{land.size} sq.ft</td>
                      <td>{formatDate(land.createdAt)}</td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                          <StatusBadge status={st} />
                          <span style={{ fontSize: 11, color: "var(--ls-grey)" }}>{verificationLabel}</span>
                        </div>
                      </td>
                      <td style={{ maxWidth: 200 }}>
                        {st === "rejected" && land.rejectionReason ? (
                          <span style={{ fontSize: 12, color: "var(--ls-danger)" }}>{land.rejectionReason}</span>
                        ) : land.verificationNotes ? (
                          <span style={{ fontSize: 12, color: "var(--ls-grey)" }}>{land.verificationNotes}</span>
                        ) : (
                          <span className="ls-xs ls-muted">—</span>
                        )}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button
                            className="ls-btn ls-btn-outline ls-btn-sm"
                            onClick={() => setDetail(land)}
                          >
                            <Eye size={13} /> Details
                          </button>
                          {land.document && (
                            <button
                              className="ls-icon-btn"
                              style={{ width: 32, height: 32 }}
                              title="View Uploaded Document"
                              onClick={() =>
                                setDocPreview({
                                  open: true,
                                  filename: land.document,
                                  title: `${land.landId || "Land"} Ownership Document`,
                                })
                              }
                            >
                              <FileText size={14} />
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
        </div>
      )}

      {/* DETAIL MODAL */}
      {detail && (
        <div className="ls-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="ls-modal ls-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div>
                <h4 style={{ margin: 0, fontSize: 18 }}>
                  {detail.landId} — {detail.area}, {detail.location}
                </h4>
                <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2 }}>
                  Submitted on {formatDate(detail.createdAt)}
                </div>
              </div>
              <button className="ls-icon-btn" onClick={() => setDetail(null)}><X size={16} /></button>
            </div>
            <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="ls-label" style={{ margin: 0 }}>Application Status</span>
                <StatusBadge status={getStatus(detail)} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
                {[
                  { label: "Land ID", value: detail.landId || "—" },
                  { label: "Survey Number", value: detail.surveyNumber || "—" },
                  { label: "Land Type", value: detail.landType || "residential" },
                  { label: "Size", value: `${detail.size} sq.ft` },
                  { label: "Valuation", value: formatINR(detail.price) },
                  { label: "State / Pincode", value: [detail.state, detail.pincode].filter(Boolean).join(" ") || "—" },
                ].map((f, i) => (
                  <div key={i} style={{ padding: 11, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>{f.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2, textTransform: f.label === "Land Type" ? "capitalize" : "none" }}>{f.value}</div>
                  </div>
                ))}
              </div>

              {getStatus(detail) === "approved" && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "var(--ls-success-bg)", border: "1px solid var(--ls-success-border)", color: "var(--ls-success)", fontSize: 13, fontWeight: 600 }}>
                  <CheckCircle2 size={16} />
                  Verified and approved! This property is now registered in your My Lands portfolio.
                </div>
              )}

              {detail.verificationNotes && (
                <div style={{ padding: "11px 14px", borderRadius: 10, background: "var(--ls-info-bg)", border: "1px solid var(--ls-info-border)", color: "var(--ls-info)", fontSize: 13 }}>
                  <strong>Officer Verification Notes:</strong> {detail.verificationNotes}
                </div>
              )}

              {detail.rejectionReason && (
                <div style={{ padding: "11px 14px", borderRadius: 10, background: "var(--ls-danger-bg)", border: "1px solid var(--ls-danger-border)", color: "var(--ls-danger)", fontSize: 13 }}>
                  <strong>Rejection Reason:</strong> {detail.rejectionReason}
                </div>
              )}

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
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
            </div>
            <div className="ls-modal-footer">
              <button className="ls-btn ls-btn-primary" onClick={() => setDetail(null)}>Close</button>
            </div>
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
