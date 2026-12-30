import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import { Search, Eye, FileText, X } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import DocumentViewer from "../components/ui/DocumentViewer";
import Pagination from "../components/Pagination";
import { API_ORIGIN, formatDate, formatINR } from "../utils/helpers";

const PAGE_SIZE = 8;

export default function MyRequests({ allRequests: propRequests }) {
  const token = localStorage.getItem("token");
  const [requests, setRequests] = useState(propRequests || []);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });

  useEffect(() => {
    if (propRequests) {
      setRequests(propRequests);
      return;
    }
    const fetchMy = async () => {
      try {
        const res = await axios.get(`${API_ORIGIN}/api/ownership/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRequests(res.data || []);
      } catch (_) {}
    };
    if (token) fetchMy();
  }, [propRequests, token]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...requests]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .filter((r) => {
        const loc = (r.land?.location || r.landSnapshot?.location || "").toLowerCase();
        const area = (r.land?.area || r.landSnapshot?.area || "").toLowerCase();
        const rid = (r.requestId || "").toLowerCase();
        const matchQ = !q || loc.includes(q) || area.includes(q) || rid.includes(q);
        const matchS = !statusFilter || r.status === statusFilter;
        return matchQ && matchS;
      });
  }, [requests, search, statusFilter]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        eyebrow="Applications"
        title="My Ownership Requests"
        subtitle="Track the verification progress of every ownership application you have submitted."
        breadcrumbs={[{ label: "Overview" }, { label: "My Requests" }]}
      />

      <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 20, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div className="ls-input-icon-wrap" style={{ flex: 1, minWidth: 220 }}>
          <span className="ls-input-icon"><Search size={15} /></span>
          <input
            className="ls-input ls-input-with-icon"
            placeholder="Search by Request ID, city, or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="ls-select" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No ownership requests found"
          description={
            requests.length === 0
              ? "When you apply for ownership on a land parcel, your application will appear here."
              : "No requests match your current search or status filter."
          }
        />
      ) : (
        <div className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-table-wrap">
            <table className="ls-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Land Parcel</th>
                  <th>Valuation</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                  <th>Document</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((r) => {
                  const land = r.land || r.landSnapshot || {};
                  const removed = !r.land && Boolean(r.landSnapshot);
                  return (
                    <tr key={r._id}>
                      <td style={{ fontWeight: 700, color: "var(--ls-charcoal)" }}>{r.requestId || "—"}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {land.area || land.location || "—"}
                          {removed && (
                            <span style={{ marginLeft: 6, fontSize: 10.5, color: "var(--ls-grey-light)" }}>(Archived)</span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>
                          {land.landId ? `${land.landId} · ` : ""}{land.location || "—"}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{land.price ? formatINR(land.price) : "—"}</td>
                      <td>{formatDate(r.createdAt)}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>
                        {r.aadhar ? (
                          <button
                            className="ls-btn ls-btn-outline ls-btn-sm"
                            onClick={() =>
                              setDocPreview({
                                open: true,
                                filename: r.aadhar,
                                title: `Aadhaar — ${r.requestId || "Request"}`,
                              })
                            }
                          >
                            <FileText size={13} /> View
                          </button>
                        ) : (
                          <span className="ls-muted ls-xs">—</span>
                        )}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button className="ls-btn ls-btn-ghost ls-btn-sm" onClick={() => setDetail(r)}>
                          <Eye size={14} /> Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* DETAIL MODAL */}
      {detail && (
        <div className="ls-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="ls-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div>
                <h4 style={{ margin: 0, fontSize: 18 }}>Request Details</h4>
                <div style={{ fontSize: 12, color: "var(--ls-grey)", marginTop: 2 }}>{detail.requestId || detail._id}</div>
              </div>
              <button className="ls-icon-btn" onClick={() => setDetail(null)}><X size={16} /></button>
            </div>
            <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="ls-label" style={{ margin: 0 }}>Current Status</span>
                <StatusBadge status={detail.status} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {[
                  { label: "Applicant Name", value: detail.fullName },
                  { label: "Email", value: detail.email },
                  { label: "Contact", value: detail.contact },
                  { label: "Submitted", value: formatDate(detail.createdAt) },
                  { label: "Land Location", value: detail.land?.location || detail.landSnapshot?.location || "—" },
                  { label: "Area / Size", value: `${detail.land?.area || detail.landSnapshot?.area || "—"} (${detail.land?.size || detail.landSnapshot?.size || "—"} sq.ft)` },
                ].map((f, i) => (
                  <div key={i} style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>{f.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>{f.value || "—"}</div>
                  </div>
                ))}
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>Address</div>
                <div style={{ fontSize: 13.5, marginTop: 2 }}>{detail.address || "—"}</div>
              </div>
              {detail.status === "rejected" && detail.rejectionReason && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--ls-danger-bg)", border: "1px solid var(--ls-danger-border)", color: "var(--ls-danger)", fontSize: 13 }}>
                  <strong>Rejection Reason:</strong> {detail.rejectionReason}
                </div>
              )}
            </div>
            <div className="ls-modal-footer">
              {detail.aadhar && (
                <button
                  className="ls-btn ls-btn-outline"
                  onClick={() => setDocPreview({ open: true, filename: detail.aadhar, title: `Aadhaar — ${detail.requestId || ""}` })}
                >
                  <FileText size={14} /> Open Document
                </button>
              )}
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
