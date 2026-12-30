import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Landmark,
  Clock,
  CheckCircle2,
  ArrowLeftRight,
  Compass,
  PlusCircle,
  Heart,
  FileText,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import PageHeader from "./ui/PageHeader";
import StatCard from "./ui/StatCard";
import StatusBadge from "./ui/StatusBadge";
import MediaPreview from "./ui/MediaPreview";
import { SkeletonStats } from "./ui/LoadingSkeleton";
import { formatINR, formatDate, relativeTime, getRecentlyViewed } from "../utils/helpers";

ChartJS.register(ArcElement, Tooltip, Legend);

export default function Overview({
  user,
  myLands = [],
  favourites = [],
  allRequests = [],
  sentTransfers = [],
  receivedTransfers = [],
  setActiveTab,
  loading = false,
}) {
  const navigate = useNavigate();

  const pendingReq = allRequests.filter((r) => r.status === "pending").length;
  const approvedReq = allRequests.filter((r) => r.status === "approved").length;
  const rejectedReq = allRequests.filter((r) => r.status === "rejected").length;
  const pendingTransfers = [...sentTransfers, ...receivedTransfers].filter(
    (t) => t.status === "pending"
  ).length;

  const recentViewed = useMemo(() => getRecentlyViewed(user?._id), [user?._id]);

  // Real activity timeline derived strictly from database timestamps
  const activities = useMemo(() => {
    const items = [];
    allRequests.forEach((r) => {
      const loc = r.land?.location || r.landSnapshot?.location || "Land Parcel";
      items.push({
        id: `req-${r._id}`,
        title:
          r.status === "approved"
            ? `Ownership approved — ${loc}`
            : r.status === "rejected"
            ? `Ownership rejected — ${loc}`
            : `Ownership request submitted — ${loc}`,
        status: r.status,
        ts: r.updatedAt || r.createdAt,
      });
    });
    sentTransfers.forEach((t) => {
      items.push({
        id: `trs-${t._id}`,
        title: `Transfer ${t.status} — to ${t.newOwnerName}`,
        status: t.status,
        ts: t.updatedAt || t.createdAt,
      });
    });
    return items.sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 6);
  }, [allRequests, sentTransfers]);

  const chartData = {
    labels: ["Pending", "Approved", "Rejected"],
    datasets: [
      {
        data: [pendingReq, approvedReq, rejectedReq],
        backgroundColor: ["#E8BD08", "#619386", "#B44141"],
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  };

  const hasChartData = pendingReq + approvedReq + rejectedReq > 0;

  return (
    <div>
      <PageHeader
        eyebrow="Citizen Workspace"
        title={`Welcome back, ${(user?.fullName || user?.name || "Citizen").split(" ")[0]}`}
        subtitle="Track your registered land portfolio, active ownership claims, and transfer applications in real time."
        actions={
          <>
            <button className="ls-btn ls-btn-outline" onClick={() => setActiveTab("add-land")}>
              <PlusCircle size={15} /> Add New Land
            </button>
            <button className="ls-btn ls-btn-primary" onClick={() => setActiveTab("all")}>
              <Compass size={15} /> Explore Lands
            </button>
          </>
        }
      />

      {/* STAT CARDS */}
      {loading ? (
        <SkeletonStats count={4} />
      ) : (
        <div className="ls-grid-stats" style={{ marginBottom: 26 }}>
          <StatCard
            label="Owned Lands"
            value={myLands.length}
            sublabel="Registered in your name"
            icon={Landmark}
            accent="charcoal"
            onClick={() => setActiveTab("mylands")}
          />
          <StatCard
            label="Pending Requests"
            value={pendingReq}
            sublabel="Awaiting officer review"
            icon={Clock}
            accent="mustard"
            onClick={() => setActiveTab("requests")}
          />
          <StatCard
            label="Approved Requests"
            value={approvedReq}
            sublabel="Successfully verified"
            icon={CheckCircle2}
            accent="success"
            onClick={() => setActiveTab("requests")}
          />
          <StatCard
            label="Pending Transfers"
            value={pendingTransfers}
            sublabel="Sent & received active"
            icon={ArrowLeftRight}
            accent="sage"
            onClick={() => setActiveTab("transfers")}
          />
        </div>
      )}

      {/* QUICK ACTIONS STRIP */}
      <div
        className="ls-card"
        style={{
          padding: "16px 20px",
          marginBottom: 26,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          background: "var(--ls-charcoal)",
          borderColor: "var(--ls-charcoal)",
          color: "#FFFFFF",
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 14.5 }}>Quick Actions</div>
          <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.65)" }}>
            Jump directly to frequent land administration workflows
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="ls-btn ls-btn-mustard ls-btn-sm" onClick={() => navigate("/citizen/apply-transfer")}>
            <ArrowLeftRight size={14} /> Apply Transfer
          </button>
          <button className="ls-btn ls-btn-outline-light ls-btn-sm" onClick={() => setActiveTab("requests")}>
            <FileText size={14} /> My Requests
          </button>
          <button className="ls-btn ls-btn-outline-light ls-btn-sm" onClick={() => setActiveTab("favourites")}>
            <Heart size={14} /> Favourites ({favourites.length})
          </button>
        </div>
      </div>

      {/* MAIN TWO-COLUMN ANALYTICS & ACTIVITY */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 22, marginBottom: 26 }}>
        {/* Request Breakdown Chart */}
        <div className="ls-card ls-card-pad">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div>
              <h4 style={{ margin: 0, fontSize: 16 }}>Ownership Request Breakdown</h4>
              <span className="ls-xs ls-muted">Based on your submitted applications</span>
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ls-sage-dark)" }}>
              {allRequests.length} Total
            </span>
          </div>

          {hasChartData ? (
            <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Doughnut
                data={chartData}
                options={{
                  maintainAspectRatio: false,
                  cutout: "66%",
                  plugins: {
                    legend: { position: "bottom", labels: { boxWidth: 10, padding: 14, font: { family: "Plus Jakarta Sans", size: 12 } } },
                  },
                }}
              />
            </div>
          ) : (
            <div style={{ height: 220, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--ls-grey)" }}>
              <FileText size={28} color="#CBD6D2" style={{ marginBottom: 8 }} />
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>No ownership requests yet</div>
              <button className="ls-btn ls-btn-outline-sage ls-btn-sm" style={{ marginTop: 12 }} onClick={() => setActiveTab("all")}>
                Browse Available Lands
              </button>
            </div>
          )}
        </div>

        {/* Recent Activity Timeline */}
        <div className="ls-card ls-card-pad">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div>
              <h4 style={{ margin: 0, fontSize: 16 }}>Recent Activity</h4>
              <span className="ls-xs ls-muted">Latest updates from your records</span>
            </div>
          </div>

          {activities.length === 0 ? (
            <div style={{ padding: "48px 16px", textAlign: "center", color: "var(--ls-grey)", fontSize: 13.5 }}>
              Activity will appear here once you submit requests or transfers.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {activities.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 12,
                    paddingBottom: 12,
                    borderBottom: "1px solid var(--ls-border)",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ls-charcoal)" }}>
                      {a.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--ls-grey-light)", marginTop: 2 }}>
                      {formatDate(a.ts)} · {relativeTime(a.ts)}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FAVOURITE & RECENTLY VIEWED LANDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 22 }}>
        {/* Saved Favourites */}
        <div className="ls-card ls-card-pad">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: 16 }}>Saved Favourites</h4>
            <button className="ls-btn ls-btn-ghost ls-btn-sm" onClick={() => setActiveTab("favourites")}>
              View all <ArrowRight size={13} />
            </button>
          </div>
          {favourites.length === 0 ? (
            <p className="ls-muted ls-small" style={{ margin: 0 }}>No favourites saved yet. Tap the heart icon on any parcel to bookmark it.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {favourites.slice(0, 3).map((l) => (
                <div
                  key={l._id}
                  onClick={() => navigate(`/citizen/land/${l._id}`)}
                  style={{ display: "flex", alignItems: "center", gap: 14, padding: 10, borderRadius: 12, border: "1px solid var(--ls-border)", cursor: "pointer" }}
                >
                  <div style={{ width: 64, height: 54, borderRadius: 8, overflow: "hidden", flexShrink: 0 }}>
                    <MediaPreview filename={l.document} alt={l.location} height={54} showPdfTag={false} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ls-charcoal)" }}>{l.area || l.location}</div>
                    <div style={{ fontSize: 12, color: "var(--ls-grey)", display: "flex", alignItems: "center", gap: 4 }}>
                      <MapPin size={12} color="#619386" /> {l.location}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ls-sage-dark)" }}>{formatINR(l.price)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Viewed */}
        <div className="ls-card ls-card-pad">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: 16 }}>Recently Viewed Lands</h4>
            <span className="ls-xs ls-muted">Last visited</span>
          </div>
          {recentViewed.length === 0 ? (
            <p className="ls-muted ls-small" style={{ margin: 0 }}>Properties you inspect will appear here for quick access.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {recentViewed.slice(0, 3).map((l) => (
                <div
                  key={l._id}
                  onClick={() => navigate(`/citizen/land/${l._id}`)}
                  style={{ display: "flex", alignItems: "center", gap: 14, padding: 10, borderRadius: 12, border: "1px solid var(--ls-border)", cursor: "pointer" }}
                >
                  <div style={{ width: 64, height: 54, borderRadius: 8, overflow: "hidden", flexShrink: 0 }}>
                    <MediaPreview filename={l.document} alt={l.location} height={54} showPdfTag={false} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ls-charcoal)" }}>{l.area || l.location}</div>
                    <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>
                      {l.landId ? `${l.landId} · ` : ""}{l.location}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ls-charcoal)" }}>{formatINR(l.price)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
