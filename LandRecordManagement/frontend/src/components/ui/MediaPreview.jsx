import React, { useState } from "react";
import { FileText, MapPin } from "lucide-react";
import { getFileUrl, isPdfFile } from "../../utils/helpers";

export default function MediaPreview({
  filename,
  alt = "Land parcel",
  height = 210,
  borderRadius = 0,
  objectFit = "cover",
  showPdfTag = true,
  className = "",
}) {
  const [imgError, setImgError] = useState(false);
  const url = getFileUrl(filename);
  const pdf = isPdfFile(filename);

  if (!filename || pdf || imgError) {
    return (
      <div
        className={className}
        style={{
          width: "100%",
          height,
          borderRadius,
          background:
            "linear-gradient(145deg, #171E24 0%, #24333C 55%, #375750 100%)",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#FFFFFF",
          padding: 18,
          textAlign: "center",
        }}
      >
        {/* Subtle topographic grid motif */}
        <svg
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: 0.14,
          }}
        >
          <path d="M-20 180 Q80 120 180 150 T420 110" stroke="#89B3A8" strokeWidth="1.4" fill="none" />
          <path d="M-20 140 Q100 80 210 115 T420 75" stroke="#89B3A8" strokeWidth="1.2" fill="none" />
          <path d="M-20 100 Q120 40 240 80 T420 45" stroke="#E8BD08" strokeWidth="1" fill="none" />
          <line x1="100" y1="0" x2="100" y2="220" stroke="#FFFFFF" strokeWidth="0.4" />
          <line x1="200" y1="0" x2="200" y2="220" stroke="#FFFFFF" strokeWidth="0.4" />
          <line x1="300" y1="0" x2="300" y2="220" stroke="#FFFFFF" strokeWidth="0.4" />
        </svg>

        <div
          style={{
            position: "relative",
            zIndex: 2,
            width: 48,
            height: 48,
            borderRadius: 12,
            background: "rgba(255,255,255,0.1)",
            border: "1px solid rgba(232,189,8,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 10,
          }}
        >
          {pdf ? <FileText size={22} color="#E8BD08" /> : <MapPin size={22} color="#E8BD08" />}
        </div>

        <div style={{ position: "relative", zIndex: 2, fontSize: 12.5, fontWeight: 600, opacity: 0.92 }}>
          {pdf ? "Registered Deed / PDF Document" : "Verified Land Parcel"}
        </div>
        {showPdfTag && pdf && (
          <div
            style={{
              position: "relative",
              zIndex: 2,
              marginTop: 5,
              fontSize: 10.5,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#89B3A8",
              fontWeight: 700,
            }}
          >
            Click to preview document
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height,
        borderRadius,
        overflow: "hidden",
        background: "#171E24",
      }}
    >
      <img
        src={url}
        alt={alt}
        onError={() => setImgError(true)}
        style={{
          width: "100%",
          height: "100%",
          objectFit,
          transition: "transform 0.55s var(--ls-ease)",
        }}
      />
    </div>
  );
}
