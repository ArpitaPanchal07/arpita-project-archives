import React from "react";
import { Heart, MapPin, Maximize2, Eye, Star } from "lucide-react";
import MediaPreview from "./MediaPreview";
import StatusBadge from "./StatusBadge";
import { formatINR } from "../../utils/helpers";

export default function PropertyCard({
  land,
  isFavourite = false,
  onToggleFavourite,
  onView,
  footerAction,
  showStatus = true,
  viewMode = "grid",
}) {
  const statusKey = land.status === "pending" ? "available" : land.status;

  if (viewMode === "list") {
    return (
      <div
        className="ls-card ls-card-hover"
        style={{
          display: "flex",
          overflow: "hidden",
          flexWrap: "wrap",
        }}
      >
        <div style={{ width: 240, minHeight: 170, flexShrink: 0, position: "relative" }}>
          <MediaPreview filename={land.document} alt={land.location} height="100%" />
          {land.landId && (
            <span
              style={{
                position: "absolute",
                top: 12,
                left: 12,
                background: "rgba(23,30,36,0.88)",
                color: "#FFFFFF",
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: 6,
                letterSpacing: "0.05em",
              }}
            >
              {land.landId}
            </span>
          )}
        </div>

        <div
          style={{
            flex: 1,
            minWidth: 260,
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {showStatus && <StatusBadge status={statusKey} />}
                {land.avgRating > 0 && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12.5, fontWeight: 700 }}>
                    <Star size={13} fill="#E8BD08" color="#E8BD08" />
                    {Number(land.avgRating).toFixed(1)}
                    <span style={{ color: "var(--ls-grey-light)", fontWeight: 500 }}>({land.reviewCount || 0})</span>
                  </span>
                )}
              </div>
              <div style={{ fontFamily: "var(--ls-font-display)", fontSize: 22, fontWeight: 700, color: "var(--ls-charcoal)" }}>
                {formatINR(land.price)}
              </div>
            </div>

            <h4 style={{ margin: "10px 0 4px", fontSize: 18, fontFamily: "var(--ls-font-display)" }}>
              {land.area ? `${land.area}, ${land.location}` : land.location}
            </h4>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 13, color: "var(--ls-grey)", flexWrap: "wrap" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <MapPin size={14} color="#619386" /> {land.location}
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Maximize2 size={14} color="#619386" /> {land.size} sq.ft
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {onToggleFavourite && (
              <button
                onClick={() => onToggleFavourite(land)}
                className="ls-icon-btn"
                aria-label="Toggle favourite"
                style={{
                  borderColor: isFavourite ? "#ECC5C5" : undefined,
                  background: isFavourite ? "#FCEEEE" : undefined,
                  color: isFavourite ? "#B44141" : undefined,
                }}
              >
                <Heart size={16} fill={isFavourite ? "#B44141" : "none"} />
              </button>
            )}
            {onView && (
              <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => onView(land)}>
                <Eye size={14} /> View Details
              </button>
            )}
            {footerAction}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="ls-card ls-card-hover"
      style={{
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{ position: "relative", overflow: "hidden", cursor: onView ? "pointer" : "default" }}
        onClick={() => onView?.(land)}
      >
        <MediaPreview filename={land.document} alt={land.location} height={210} />

        {/* Top badges */}
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            right: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {land.landId && (
              <span
                style={{
                  background: "rgba(23, 30, 36, 0.88)",
                  backdropFilter: "blur(6px)",
                  color: "#FFFFFF",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "4px 9px",
                  borderRadius: 6,
                  letterSpacing: "0.05em",
                }}
              >
                {land.landId}
              </span>
            )}
            {showStatus && <StatusBadge status={statusKey} />}
          </div>

          {onToggleFavourite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavourite(land);
              }}
              aria-label={isFavourite ? "Remove from favourites" : "Add to favourites"}
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                border: "none",
                background: isFavourite ? "#FCEEEE" : "rgba(255,255,255,0.92)",
                color: isFavourite ? "#B44141" : "#171E24",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(0,0,0,0.14)",
                transition: "transform 0.15s ease",
              }}
            >
              <Heart size={15} fill={isFavourite ? "#B44141" : "none"} />
            </button>
          )}
        </div>
      </div>

      <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 12,
              fontWeight: 600,
              color: "var(--ls-sage-dark)",
            }}
          >
            <MapPin size={13} /> {land.location || "—"}
          </span>
          {land.avgRating > 0 && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, fontWeight: 700, color: "var(--ls-charcoal)" }}>
              <Star size={12.5} fill="#E8BD08" color="#E8BD08" />
              {Number(land.avgRating).toFixed(1)}
              <span style={{ color: "var(--ls-grey-light)", fontWeight: 500 }}>({land.reviewCount || 0})</span>
            </span>
          )}
        </div>

        <h4
          onClick={() => onView?.(land)}
          style={{
            margin: "0 0 12px",
            fontFamily: "var(--ls-font-display)",
            fontSize: 19,
            fontWeight: 700,
            color: "var(--ls-charcoal)",
            lineHeight: 1.25,
            cursor: onView ? "pointer" : "default",
          }}
        >
          {land.area || land.location || "Land Parcel"}
        </h4>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            padding: "12px 0",
            borderTop: "1px solid var(--ls-border)",
            borderBottom: "1px solid var(--ls-border)",
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ls-grey-light)" }}>
              Plot Size
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ls-charcoal)", marginTop: 2 }}>
              {land.size || "—"} <span style={{ fontWeight: 500, color: "var(--ls-grey)", fontSize: 12 }}>sq.ft</span>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ls-grey-light)" }}>
              Valuation
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "var(--ls-sage-dark)", marginTop: 1 }}>
              {formatINR(land.price)}
            </div>
          </div>
        </div>

        <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          {onView && (
            <button
              className="ls-btn ls-btn-outline ls-btn-sm"
              style={{ flex: 1 }}
              onClick={() => onView(land)}
            >
              <Eye size={14} /> Details
            </button>
          )}
          {footerAction && <div style={{ flex: 1, display: "flex" }}>{footerAction}</div>}
        </div>
      </div>
    </div>
  );
}
