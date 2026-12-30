import React from "react";
import { MapPin, ExternalLink, Navigation, Info } from "lucide-react";
import {
  buildFullLocationQuery,
  hasExactCoordinates,
  getGoogleMapsEmbedUrl,
  getGoogleMapsSearchUrl,
  getGoogleMapsDirectionsUrl,
} from "../../utils/helpers";

export default function MapSection({ land, height = 340, compact = false }) {
  const query = buildFullLocationQuery(land);
  const exact = hasExactCoordinates(land);
  const embedUrl = getGoogleMapsEmbedUrl(land);
  const searchUrl = getGoogleMapsSearchUrl(land);
  const directionsUrl = getGoogleMapsDirectionsUrl(land);

  const fullAddress = [land?.area, land?.location || land?.city, land?.state, land?.pincode]
    .filter(Boolean)
    .join(", ");

  if (!query) {
    return (
      <div
        className="ls-card"
        style={{
          padding: compact ? 20 : 32,
          textAlign: "center",
          background: "var(--ls-surface)",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "var(--ls-sage-tint)",
            color: "var(--ls-sage-dark)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 10px",
          }}
        >
          <MapPin size={20} />
        </div>
        <h5 style={{ margin: "0 0 4px", fontSize: 15 }}>Location unavailable</h5>
        <p style={{ margin: 0, fontSize: 13, color: "var(--ls-grey)" }}>
          No location or coordinates have been recorded for this land parcel yet.
        </p>
      </div>
    );
  }

  return (
    <div className="ls-card" style={{ overflow: "hidden" }}>
      <div
        style={{
          padding: compact ? "14px 16px" : "18px 22px",
          borderBottom: "1px solid var(--ls-border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "var(--ls-sage-tint)",
              color: "var(--ls-sage-dark)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <MapPin size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: compact ? 14 : 15.5, color: "var(--ls-charcoal)" }}>
              Location &amp; Google Maps
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ls-grey)" }}>
              {fullAddress || query}
              {exact && (
                <span
                  style={{
                    marginLeft: 8,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "var(--ls-success)",
                    background: "var(--ls-success-bg)",
                    border: "1px solid var(--ls-success-border)",
                    padding: "1px 7px",
                    borderRadius: 999,
                  }}
                >
                  Exact Pin ({Number(land.coordinates.lat).toFixed(4)}, {Number(land.coordinates.lng).toFixed(4)})
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <a
            href={searchUrl}
            target="_blank"
            rel="noreferrer"
            className="ls-btn ls-btn-outline ls-btn-sm"
          >
            <ExternalLink size={13} /> Open in Google Maps
          </a>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="ls-btn ls-btn-sage ls-btn-sm"
          >
            <Navigation size={13} /> Get Directions
          </a>
        </div>
      </div>

      <div style={{ width: "100%", height, background: "var(--ls-surface-alt)", position: "relative" }}>
        <iframe
          title={`Google Map for ${fullAddress || query}`}
          src={embedUrl}
          width="100%"
          height="100%"
          style={{ border: 0, display: "block" }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      <div
        style={{
          padding: "10px 18px",
          background: "var(--ls-surface)",
          borderTop: "1px solid var(--ls-border)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 12,
          color: "var(--ls-grey)",
        }}
      >
        <Info size={14} style={{ color: "var(--ls-sage-dark)", flexShrink: 0 }} />
        {exact
          ? "Map marker reflects the recorded latitude and longitude coordinates. Official cadastral boundaries should be confirmed with the Land Registry office."
          : "Map displays an approximate Google Maps search result for the recorded area and city, not an exact cadastral boundary."}
      </div>
    </div>
  );
}
