import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
  Search,
  MessageSquare,
  Send,
  Paperclip,
  FileText,
  ArrowLeft,
  Lock,
  UserCheck,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import DocumentViewer from "../components/ui/DocumentViewer";
import { SkeletonTable } from "../components/ui/LoadingSkeleton";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatDate, relativeTime } from "../utils/helpers";

const CATEGORIES = [
  "Land Registration",
  "Ownership Transfer",
  "Document Verification",
  "Application Status",
  "Technical Issue",
  "General Inquiry",
  "Other",
];

const STATUSES = [
  { value: "new", label: "New" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "awaiting_citizen_response", label: "Awaiting Citizen Response" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

export default function InquiryManagement({ isAdmin = false, officers = [], onUpdated }) {
  const toast = useToast();
  const token = localStorage.getItem("token");

  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyFile, setReplyFile] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [sending, setSending] = useState(false);
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const endpoint = isAdmin ? "/api/inquiries/admin/all" : "/api/inquiries/officer";
      const res = await axios.get(`${API_ORIGIN}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const list = res.data || [];
      setInquiries(list);
      if (selected) {
        const refreshed = list.find((i) => i._id === selected._id);
        if (refreshed) setSelected(refreshed);
      }
    } catch (err) {
      toast.error("Failed to fetch inquiries.");
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin, selected?._id]);

  useEffect(() => {
    load();
  }, [token, isAdmin]);

  const filtered = inquiries.filter((inq) => {
    const q = search.trim().toLowerCase();
    const mQ =
      !q ||
      inq.inquiryId?.toLowerCase().includes(q) ||
      inq.fullName?.toLowerCase().includes(q) ||
      inq.email?.toLowerCase().includes(q) ||
      inq.subject?.toLowerCase().includes(q) ||
      inq.relatedLandId?.toLowerCase().includes(q);
    const mC = !categoryFilter || inq.category === categoryFilter;
    const mS = !statusFilter || inq.status === statusFilter;
    return mQ && mC && mS;
  });

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) {
      toast.error("Reply message cannot be empty.");
      return;
    }
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("message", replyText.trim());
      if (replyFile) fd.append("attachment", replyFile);
      const res = await axios.post(`${API_ORIGIN}/api/inquiries/${selected._id}/reply`, fd, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelected(res.data.inquiry);
      setInquiries((prev) => prev.map((i) => (i._id === res.data.inquiry._id ? res.data.inquiry : i)));
      setReplyText("");
      setReplyFile(null);
      toast.success("Reply sent to citizen.");
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send reply.");
    } finally {
      setSending(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      const res = await axios.post(
        `${API_ORIGIN}/api/inquiries/${selected._id}/note`,
        { note: noteText.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelected(res.data.inquiry);
      setNoteText("");
      toast.success("Internal note saved.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save note.");
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await axios.put(
        `${API_ORIGIN}/api/inquiries/${selected._id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelected(res.data.inquiry);
      setInquiries((prev) => prev.map((i) => (i._id === res.data.inquiry._id ? res.data.inquiry : i)));
      toast.success("Inquiry status updated.");
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status.");
    }
  };

  const handleReassign = async (inquiryId, officerId) => {
    if (!officerId) return;
    try {
      const res = await axios.put(
        `${API_ORIGIN}/api/inquiries/${inquiryId}/assign`,
        { officerId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setInquiries((prev) => prev.map((i) => (i._id === inquiryId ? res.data.inquiry : i)));
      if (selected?._id === inquiryId) setSelected(res.data.inquiry);
      toast.success(res.data.message);
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Reassignment failed.");
    }
  };

  if (selected) {
    return (
      <div>
        <button className="ls-btn ls-btn-outline ls-btn-sm" style={{ marginBottom: 18 }} onClick={() => setSelected(null)}>
          <ArrowLeft size={14} /> Back to Inquiries
        </button>

        <div className="ls-card ls-card-pad" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, marginBottom: 16 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 6, background: "var(--ls-charcoal)", color: "#FFFFFF" }}>
                  {selected.inquiryId}
                </span>
                <StatusBadge status={selected.status} />
                <span className="ls-xs ls-muted">{selected.category}</span>
              </div>
              <h3 style={{ margin: "10px 0 4px", fontSize: 22, fontWeight: 700 }}>{selected.subject}</h3>
              <div style={{ fontSize: 13, color: "var(--ls-grey)" }}>
                From <strong>{selected.fullName}</strong> ({selected.email}) · {formatDate(selected.createdAt)}
                {selected.relatedLandId ? ` · Land: ${selected.relatedLandId}` : ""}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <select
                className="ls-select"
                style={{ width: 210 }}
                value={selected.status}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>

              {isAdmin && officers.length > 0 && (
                <select
                  className="ls-select"
                  style={{ width: 200 }}
                  value={selected.assignedOfficer?._id || selected.assignedOfficer || ""}
                  onChange={(e) => handleReassign(selected._id, e.target.value)}
                >
                  <option value="">Assign Officer...</option>
                  {officers.map((o) => (
                    <option key={o._id} value={o._id}>{o.fullName || o.name}</option>
                  ))}
                </select>
              )}

              {selected.attachment && (
                <button
                  className="ls-btn ls-btn-outline ls-btn-sm"
                  onClick={() => setDocPreview({ open: true, filename: selected.attachment, title: `${selected.inquiryId} Attachment` })}
                >
                  <FileText size={14} /> Attachment
                </button>
              )}
            </div>
          </div>

          <div style={{ padding: 16, borderRadius: 12, background: "var(--ls-surface)", border: "1px solid var(--ls-border)", fontSize: 14, lineHeight: 1.65 }}>
            {selected.message}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 20, alignItems: "start" }}>
          {/* Conversation & Reply */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 16px", fontSize: 16 }}>Conversation Thread ({selected.replies?.length || 0})</h4>
              {(!selected.replies || selected.replies.length === 0) ? (
                <p className="ls-muted ls-small" style={{ margin: 0 }}>No replies yet. Send the first response below.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {selected.replies.map((r, i) => {
                    const isStaff = r.senderRole === "officer" || r.senderRole === "admin";
                    return (
                      <div
                        key={r._id || i}
                        style={{
                          alignSelf: isStaff ? "flex-end" : "flex-start",
                          maxWidth: "88%",
                          padding: "12px 15px",
                          borderRadius: 12,
                          background: isStaff ? "var(--ls-charcoal)" : "var(--ls-surface)",
                          color: isStaff ? "#FFFFFF" : "var(--ls-charcoal)",
                          border: isStaff ? "none" : "1px solid var(--ls-border)",
                        }}
                      >
                        <div style={{ fontSize: 11.5, opacity: 0.78, marginBottom: 4 }}>
                          <strong>{r.senderName}</strong> ({r.senderRole}) · {relativeTime(r.createdAt)}
                        </div>
                        <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>{r.message}</div>
                        {r.attachment && (
                          <button
                            className="ls-btn ls-btn-sm"
                            style={{ marginTop: 8, background: "rgba(255,255,255,0.16)", color: isStaff ? "#FFFFFF" : "var(--ls-charcoal)", border: "1px solid rgba(255,255,255,0.28)" }}
                            onClick={() => setDocPreview({ open: true, filename: r.attachment, title: "Reply Attachment" })}
                          >
                            <FileText size={12} /> View Attachment
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form onSubmit={handleSendReply} className="ls-card ls-card-pad" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h4 style={{ margin: 0, fontSize: 15 }}>Reply to Citizen</h4>
              <textarea
                className="ls-textarea"
                rows={3}
                placeholder="Write a clear, helpful response..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <label className="ls-btn ls-btn-outline ls-btn-sm" style={{ cursor: "pointer" }}>
                  <Paperclip size={14} /> {replyFile ? replyFile.name : "Attach File"}
                  <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => setReplyFile(e.target.files?.[0] || null)} />
                </label>
                <button type="submit" className="ls-btn ls-btn-primary" disabled={sending}>
                  <Send size={14} /> {sending ? "Sending..." : "Send Reply"}
                </button>
              </div>
            </form>
          </div>

          {/* Internal Notes (Staff only) */}
          <div className="ls-card ls-card-pad">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <Lock size={15} color="#586D69" />
              <h4 style={{ margin: 0, fontSize: 15 }}>Internal Staff Notes</h4>
            </div>
            <p className="ls-xs ls-muted" style={{ margin: "0 0 14px" }}>
              Private notes visible only to authorized officers and administrators.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
              {(selected.internalNotes || []).length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--ls-grey-light)" }}>No internal notes added yet.</div>
              ) : (
                selected.internalNotes.map((n, i) => (
                  <div key={n._id || i} style={{ padding: "10px 12px", borderRadius: 9, background: "#FFFBEB", border: "1px solid #FDE68A", fontSize: 13 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#B45309", marginBottom: 3 }}>
                      {n.authorName} · {relativeTime(n.createdAt)}
                    </div>
                    <div style={{ color: "var(--ls-charcoal)" }}>{n.note}</div>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddNote} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <textarea
                className="ls-textarea"
                rows={2}
                placeholder="Add internal verification note..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button type="submit" className="ls-btn ls-btn-outline ls-btn-sm" style={{ alignSelf: "flex-end" }}>
                Save Internal Note
              </button>
            </form>
          </div>
        </div>

        <DocumentViewer
          open={docPreview.open}
          filename={docPreview.filename}
          title={docPreview.title}
          onClose={() => setDocPreview({ open: false, filename: "", title: "" })}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={isAdmin ? "All Inquiries Oversight" : "Assigned Support Queue"}
        title="Inquiry Management"
        subtitle={
          isAdmin
            ? "Monitor all citizen inquiries across officers and reassign workloads as needed."
            : "Review assigned citizen inquiries, add internal notes, send replies, and update resolution statuses."
        }
      />

      <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <div className="ls-input-icon-wrap" style={{ flex: 1, minWidth: 220 }}>
          <span className="ls-input-icon"><Search size={15} /></span>
          <input className="ls-input ls-input-with-icon" placeholder="Search inquiry ID, citizen name, subject, or Land ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="ls-select" style={{ width: 190 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="ls-select" style={{ width: 185 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No inquiries found"
          description={isAdmin ? "No submitted inquiries match your filters." : "No inquiries are currently assigned to you."}
        />
      ) : (
        <div className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-table-wrap">
            <table className="ls-table">
              <thead>
                <tr>
                  <th>Inquiry ID</th>
                  <th>Citizen</th>
                  <th>Subject &amp; Category</th>
                  {isAdmin && <th>Assigned Officer</th>}
                  <th>Status</th>
                  <th>Replies</th>
                  <th>Date</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inq) => (
                  <tr key={inq._id}>
                    <td style={{ fontWeight: 700 }}>{inq.inquiryId}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inq.fullName}</div>
                      <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{inq.email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inq.subject}</div>
                      <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>
                        {inq.category}{inq.relatedLandId ? ` · Land ${inq.relatedLandId}` : ""}
                      </div>
                    </td>
                    {isAdmin && (
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <UserCheck size={14} color="#619386" />
                          <select
                            className="ls-select"
                            style={{ padding: "5px 8px", fontSize: 12.5, minWidth: 150 }}
                            value={inq.assignedOfficer?._id || ""}
                            onChange={(e) => handleReassign(inq._id, e.target.value)}
                          >
                            <option value="">Unassigned</option>
                            {officers.map((o) => (
                              <option key={o._id} value={o._id}>{o.fullName || o.name}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                    )}
                    <td><StatusBadge status={inq.status} /></td>
                    <td>{inq.replies?.length || 0}</td>
                    <td>{formatDate(inq.createdAt)}</td>
                    <td style={{ textAlign: "right" }}>
                      <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={() => setSelected(inq)}>
                        Open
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
  );
}
