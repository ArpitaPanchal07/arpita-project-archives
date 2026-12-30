import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { MessageSquare, Send, Paperclip, FileText, ArrowLeft, PlusCircle } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import DocumentViewer from "../components/ui/DocumentViewer";
import { SkeletonTable } from "../components/ui/LoadingSkeleton";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatDate, relativeTime } from "../utils/helpers";

export default function MyInquiries() {
  const toast = useToast();
  const token = localStorage.getItem("token");

  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyFile, setReplyFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_ORIGIN}/api/inquiries/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInquiries(res.data || []);
      if (selected) {
        const refreshed = (res.data || []).find((i) => i._id === selected._id);
        if (refreshed) setSelected(refreshed);
      }
    } catch (_) {}
    finally {
      setLoading(false);
    }
  }, [token, selected?._id]);

  useEffect(() => {
    load();
  }, [token]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) {
      toast.error("Please enter a reply message.");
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
      toast.success("Reply sent to your assigned officer.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send reply.");
    } finally {
      setSending(false);
    }
  };

  if (selected) {
    return (
      <div>
        <button className="ls-btn ls-btn-outline ls-btn-sm" style={{ marginBottom: 18 }} onClick={() => setSelected(null)}>
          <ArrowLeft size={14} /> Back to My Inquiries
        </button>

        <div className="ls-card ls-card-pad" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 6, background: "var(--ls-charcoal)", color: "#FFFFFF" }}>
                  {selected.inquiryId}
                </span>
                <StatusBadge status={selected.status} />
                <span className="ls-xs ls-muted">{selected.category}</span>
              </div>
              <h3 style={{ margin: "10px 0 4px", fontSize: 22, fontWeight: 700 }}>{selected.subject}</h3>
              <div style={{ fontSize: 12.5, color: "var(--ls-grey)" }}>
                Submitted {formatDate(selected.createdAt)}
                {selected.relatedLandId ? ` · Related Land: ${selected.relatedLandId}` : ""}
                {selected.assignedOfficer ? ` · Assigned Officer: ${selected.assignedOfficer.fullName || selected.assignedOfficer.name}` : ""}
              </div>
            </div>
            {selected.attachment && (
              <button
                className="ls-btn ls-btn-outline ls-btn-sm"
                onClick={() => setDocPreview({ open: true, filename: selected.attachment, title: `${selected.inquiryId} Attachment` })}
              >
                <FileText size={14} /> View Attachment
              </button>
            )}
          </div>

          <div style={{ padding: 16, borderRadius: 12, background: "var(--ls-surface)", border: "1px solid var(--ls-border)", fontSize: 14, lineHeight: 1.65 }}>
            {selected.message}
          </div>
        </div>

        {/* Conversation Timeline */}
        <div className="ls-card ls-card-pad" style={{ marginBottom: 20 }}>
          <h4 style={{ margin: "0 0 18px", fontSize: 16 }}>Conversation History ({selected.replies?.length || 0})</h4>
          {(!selected.replies || selected.replies.length === 0) ? (
            <p className="ls-muted ls-small" style={{ margin: 0 }}>
              No replies yet. Your assigned officer will respond here.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {selected.replies.map((r, idx) => {
                const isMine = r.senderRole === "citizen";
                return (
                  <div
                    key={r._id || idx}
                    style={{
                      alignSelf: isMine ? "flex-end" : "flex-start",
                      maxWidth: "85%",
                      padding: "14px 16px",
                      borderRadius: 12,
                      background: isMine ? "var(--ls-charcoal)" : "var(--ls-sage-tint)",
                      color: isMine ? "#FFFFFF" : "var(--ls-charcoal)",
                      border: isMine ? "none" : "1px solid var(--ls-border)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5, fontSize: 11.5, opacity: 0.8 }}>
                      <strong>{r.senderName}</strong>
                      <span style={{ textTransform: "capitalize" }}>({r.senderRole})</span>
                      <span>· {relativeTime(r.createdAt)}</span>
                    </div>
                    <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>{r.message}</div>
                    {r.attachment && (
                      <button
                        className="ls-btn ls-btn-sm"
                        style={{ marginTop: 8, background: "rgba(255,255,255,0.16)", color: isMine ? "#FFFFFF" : "var(--ls-charcoal)", border: "1px solid rgba(255,255,255,0.25)" }}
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

        {/* Follow-up Reply Form */}
        {selected.status !== "closed" && (
          <form onSubmit={handleSendReply} className="ls-card ls-card-pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h4 style={{ margin: 0, fontSize: 15 }}>Send Follow-Up Reply</h4>
            <textarea
              className="ls-textarea"
              rows={3}
              placeholder="Write your follow-up message to the assigned officer..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <label className="ls-btn ls-btn-outline ls-btn-sm" style={{ cursor: "pointer" }}>
                <Paperclip size={14} /> {replyFile ? replyFile.name : "Attach Document (Optional)"}
                <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => setReplyFile(e.target.files?.[0] || null)} />
              </label>
              <button type="submit" className="ls-btn ls-btn-primary" disabled={sending}>
                <Send size={14} /> {sending ? "Sending..." : "Send Reply"}
              </button>
            </div>
          </form>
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

  return (
    <div>
      <PageHeader
        eyebrow="Support & Communication"
        title="My Inquiries"
        subtitle="Track inquiries you submitted, read officer replies, and send follow-up messages inside the same thread."
        breadcrumbs={[{ label: "Overview" }, { label: "My Inquiries" }]}
        actions={
          <Link to="/contact" className="ls-btn ls-btn-primary">
            <PlusCircle size={15} /> New Inquiry
          </Link>
        }
      />

      {loading ? (
        <SkeletonTable rows={4} />
      ) : inquiries.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No inquiries submitted yet"
          description="Need help with a land registration, verification, or transfer? Submit an inquiry through our contact desk."
          action={
            <Link to="/contact" className="ls-btn ls-btn-primary ls-btn-sm">
              Submit an Inquiry
            </Link>
          }
        />
      ) : (
        <div className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-table-wrap">
            <table className="ls-table">
              <thead>
                <tr>
                  <th>Inquiry ID</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Replies</th>
                  <th>Submitted</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.map((inq) => (
                  <tr key={inq._id}>
                    <td style={{ fontWeight: 700 }}>{inq.inquiryId}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inq.subject}</div>
                      {inq.relatedLandId && <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>Land: {inq.relatedLandId}</div>}
                    </td>
                    <td>{inq.category}</td>
                    <td><StatusBadge status={inq.status} /></td>
                    <td>{inq.replies?.length || 0}</td>
                    <td>{formatDate(inq.createdAt)}</td>
                    <td style={{ textAlign: "right" }}>
                      <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setSelected(inq)}>
                        Open Thread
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
