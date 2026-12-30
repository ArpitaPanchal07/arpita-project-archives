import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Search, FileText, ArrowLeftRight, Send, Inbox, PlusCircle, CheckCircle2, Clock, XCircle } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import DocumentViewer from "../components/ui/DocumentViewer";
import { SkeletonTable } from "../components/ui/LoadingSkeleton";
import { API_ORIGIN, formatDate } from "../utils/helpers";

export default function MyTransfers({ embedded = false, onNavigateApply }) {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [tab, setTab] = useState("sent");
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [docPreview, setDocPreview] = useState({ open: false, filename: "", title: "" });

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, rRes] = await Promise.all([
          axios.get(`${API_ORIGIN}/api/transfer/my`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_ORIGIN}/api/transfer/received`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        setSent(sRes.data || []);
        setReceived(rRes.data || []);
      } catch (_) {}
      finally {
        setLoading(false);
      }
    };
    if (token) load();
  }, [token]);

  const activeList = tab === "sent" ? sent : received;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeList.filter((t) => {
      const mQ =
        !q ||
        t.currentOwnerName?.toLowerCase().includes(q) ||
        t.newOwnerName?.toLowerCase().includes(q) ||
        t.newOwnerEmail?.toLowerCase().includes(q) ||
        t.landId?.location?.toLowerCase().includes(q) ||
        t.landId?.landId?.toLowerCase().includes(q);
      const mS = statusFilter === "all" || t.status === statusFilter;
      return mQ && mS;
    });
  }, [activeList, search, statusFilter]);

  const content = (
    <div>
      <PageHeader
        eyebrow="Ownership Transfers"
        title="My Transfers"
        subtitle="Review outgoing and incoming property ownership transfers along with their verification timeline."
        breadcrumbs={[{ label: "Overview" }, { label: "My Transfers" }]}
        actions={
          <button
            className="ls-btn ls-btn-mustard"
            onClick={() => (onNavigateApply ? onNavigateApply() : navigate("/citizen/apply-transfer"))}
          >
            <PlusCircle size={15} /> Apply Transfer
          </button>
        }
      />

      {/* Tabs + Filters */}
      <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 6, background: "var(--ls-surface-alt)", padding: 4, borderRadius: 10 }}>
          {[
            { id: "sent", label: `Sent (${sent.length})`, icon: Send },
            { id: "received", label: `Received (${received.length})`, icon: Inbox },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className="ls-btn ls-btn-sm"
                style={{
                  background: tab === item.id ? "#FFFFFF" : "transparent",
                  color: tab === item.id ? "var(--ls-charcoal)" : "var(--ls-grey)",
                  borderColor: "transparent",
                  boxShadow: tab === item.id ? "var(--ls-shadow-xs)" : "none",
                }}
              >
                <Icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", flex: 1, justifyContent: "flex-end", minWidth: 240 }}>
          <div className="ls-input-icon-wrap" style={{ flex: 1, maxWidth: 320 }}>
            <span className="ls-input-icon"><Search size={15} /></span>
            <input className="ls-input ls-input-with-icon" placeholder="Search owner, email, or land..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="ls-select" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title={tab === "sent" ? "No outgoing transfers" : "No incoming transfers"}
          description={
            tab === "sent"
              ? "When you initiate a transfer on one of your registered lands, it will appear here."
              : "Transfers directed to your registered email address will appear here."
          }
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {filtered.map((t) => {
            const steps = [
              { label: "Submitted", done: true, icon: CheckCircle2 },
              {
                label: "Officer Review",
                done: t.status !== "pending",
                active: t.status === "pending",
                icon: Clock,
              },
              {
                label: t.status === "rejected" ? "Rejected" : "Completed",
                done: t.status === "approved",
                rejected: t.status === "rejected",
                icon: t.status === "rejected" ? XCircle : CheckCircle2,
              },
            ];

            return (
              <div key={t._id} className="ls-card ls-card-pad">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <h4 style={{ margin: 0, fontSize: 16 }}>
                        {t.landId?.area || t.landId?.location || "Land Property"}
                      </h4>
                      <StatusBadge status={t.status} />
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 4 }}>
                      {t.landId?.landId ? `${t.landId.landId} · ` : ""}
                      {t.landId?.location || "—"} · Transfer Date: {t.date || formatDate(t.createdAt)}
                    </div>
                  </div>

                  {t.document && (
                    <button
                      className="ls-btn ls-btn-outline ls-btn-sm"
                      onClick={() =>
                        setDocPreview({
                          open: true,
                          filename: t.document,
                          title: `Transfer Deed — ${t.landId?.landId || ""}`,
                        })
                      }
                    >
                      <FileText size={14} /> View Document
                    </button>
                  )}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, padding: 14, borderRadius: 12, background: "var(--ls-surface)", border: "1px solid var(--ls-border)", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>Current Owner</div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{t.currentOwnerName}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>Proposed New Owner</div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{t.newOwnerName}</div>
                    {t.newOwnerEmail && <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>{t.newOwnerEmail}</div>}
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>Reason</div>
                    <div style={{ fontSize: 13.5, marginTop: 2 }}>{t.reason || "Ownership transfer"}</div>
                  </div>
                </div>

                {/* Timeline */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  {steps.map((s, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && (
                        <div style={{ flex: 1, minWidth: 24, height: 2, background: s.done || s.rejected ? "var(--ls-sage)" : "var(--ls-border)" }} />
                      )}
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          color: s.rejected ? "var(--ls-danger)" : s.done ? "var(--ls-success)" : s.active ? "var(--ls-warning)" : "var(--ls-grey-light)",
                        }}
                      >
                        <s.icon size={15} /> {s.label}
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            );
          })}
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

  if (embedded) return content;

  return (
    <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "28px 0" }}>
      <div className="ls-container">{content}</div>
    </div>
  );
}
