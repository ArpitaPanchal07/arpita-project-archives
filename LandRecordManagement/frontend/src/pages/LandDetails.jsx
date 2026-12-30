import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  MapPin,
  Maximize2,
  Heart,
  FileText,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Upload,
  X,
  ArrowLeftRight,
  Calendar,
} from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import MediaPreview from "../components/ui/MediaPreview";
import StatusBadge from "../components/ui/StatusBadge";
import MapSection from "../components/ui/MapSection";
import DocumentViewer from "../components/ui/DocumentViewer";
import ReviewSection from "../components/ui/ReviewSection";
import PropertyCard from "../components/ui/PropertyCard";
import { useToast } from "../components/ui/ToastProvider";
import {
  API_ORIGIN,
  formatINR,
  formatDate,
  recordRecentlyViewed,
} from "../utils/helpers";

export default function LandDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const token = localStorage.getItem("token");
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch (_) {
      return null;
    }
  })();

  const [land, setLand] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFav, setIsFav] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null);
  const [docOpen, setDocOpen] = useState(false);

  // Ownership request modal state
  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.fullName || user?.name || "",
    email: user?.email || "",
    contact: user?.contactNo || "",
    address: user?.address || "",
    aadhar: null,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const pubRes = await axios.get(`${API_ORIGIN}/api/public/lands/${id}`);
      const loadedLand = pubRes.data.land;
      setLand(loadedLand);
      setSimilar(pubRes.data.similar || []);
      recordRecentlyViewed(loadedLand, user?._id);

      // If authenticated, enrich with owner/fav/request status
      if (token) {
        try {
          const authRes = await axios.get(`${API_ORIGIN}/api/land/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setLand((prev) => ({ ...prev, ...authRes.data }));
        } catch (_) {}

        if (user?.role === "citizen") {
          const [favRes, reqRes] = await Promise.allSettled([
            axios.get(`${API_ORIGIN}/api/land/favourites`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            axios.get(`${API_ORIGIN}/api/ownership/my`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]);
          if (favRes.status === "fulfilled") {
            setIsFav((favRes.value.data || []).some((f) => String(f._id) === String(id)));
          }
          if (reqRes.status === "fulfilled") {
            const match = (reqRes.value.data || []).find(
              (r) => String(r.land?._id || r.land) === String(id)
            );
            setRequestStatus(match?.status || null);
          }
        }
      }
    } catch (err) {
      // Fallback to authenticated endpoint if public failed (e.g., private status)
      if (token) {
        try {
          const res = await axios.get(`${API_ORIGIN}/api/land/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setLand(res.data);
          recordRecentlyViewed(res.data, user?._id);
          return;
        } catch (_) {}
      }
      setError(err.response?.data?.message || "Unable to load this land record.");
    } finally {
      setLoading(false);
    }
  }, [id, token, user?._id, user?.role]);

  useEffect(() => {
    loadData();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [loadData]);

  const toggleFavourite = async () => {
    if (!token || user?.role !== "citizen") {
      toast.info("Please sign in as a citizen to save properties.");
      navigate("/login");
      return;
    }
    try {
      if (isFav) {
        await axios.delete(`${API_ORIGIN}/api/land/favourite/${land._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsFav(false);
        toast.success("Removed from favourites.");
      } else {
        await axios.post(
          `${API_ORIGIN}/api/land/favourite/${land._id}`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setIsFav(true);
        toast.success("Saved to your favourites.");
      }
    } catch (_) {
      toast.error("Could not update favourites.");
    }
  };

  const handleApplyOwnership = async (e) => {
    e.preventDefault();
    if (!/^[0-9]{10}$/.test(form.contact)) {
      toast.error("Mobile number must be exactly 10 digits.");
      return;
    }
    if (!form.address.trim()) {
      toast.error("Residential address is required.");
      return;
    }
    if (!form.aadhar) {
      toast.error("Please upload your Aadhaar document (PDF or image).");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("fullName", form.fullName);
      fd.append("email", form.email);
      fd.append("contact", form.contact);
      fd.append("address", form.address);
      fd.append("aadhar", form.aadhar, form.aadhar.name);

      await axios.post(`${API_ORIGIN}/api/ownership/apply/${land._id}`, fd, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setRequestStatus("pending");
      setApplyOpen(false);
      toast.success("Ownership request submitted successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit ownership request.");
    } finally {
      setSubmitting(false);
    }
  };

  const isOwner = Boolean(
    user?.role === "citizen" &&
      land?.owner &&
      String(land.owner._id || land.owner) === String(user._id) &&
      land.status === "owned"
  );

  const wrapper = (content) =>
    token && (user?.role === "citizen" || user?.role === "officer" || user?.role === "admin") ? (
      <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "28px 0 64px" }}>
        <div className="ls-container">{content}</div>
      </div>
    ) : (
      <PublicLayout>
        <div style={{ padding: "32px 0 72px" }}>
          <div className="ls-container">{content}</div>
        </div>
      </PublicLayout>
    );

  if (loading) {
    return wrapper(
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div className="ls-skeleton" style={{ height: 32, width: 160 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 26 }}>
          <div className="ls-skeleton" style={{ height: 420, borderRadius: 16 }} />
          <div className="ls-skeleton" style={{ height: 420, borderRadius: 16 }} />
        </div>
      </div>
    );
  }

  if (error || !land) {
    return wrapper(
      <div className="ls-card ls-card-pad" style={{ textAlign: "center", padding: "64px 24px" }}>
        <h2 style={{ margin: "0 0 10px" }}>Property Not Found</h2>
        <p className="ls-muted" style={{ margin: "0 0 22px" }}>{error || "This land record is unavailable."}</p>
        <button className="ls-btn ls-btn-primary" onClick={() => navigate(-1)}>
          <ArrowLeft size={15} /> Go Back
        </button>
      </div>
    );
  }

  return wrapper(
    <>
      {/* TOP BAR */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 22 }}>
        <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={14} /> Back
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {land.landId && (
            <span style={{ fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 999, background: "var(--ls-charcoal)", color: "#FFFFFF", letterSpacing: "0.06em" }}>
              ID: {land.landId}
            </span>
          )}
          <StatusBadge
            status={
              land.archived
                ? "archived"
                : land.status === "pending"
                  ? "available"
                  : land.status
            }
          />
        </div>
      </div>

      {land.archived && (
        <div
          role="alert"
          style={{
            marginBottom: 20,
            padding: "14px 18px",
            borderRadius: 12,
            background: "#F1F3F5",
            border: "1px solid #CFD6DC",
            color: "var(--ls-charcoal)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>
              Archived Land Record
            </div>
            <div style={{ fontSize: 13, color: "var(--ls-grey)" }}>
              This property has been deactivated/archived from active registry listings
              {land.archivedReason ? `: ${land.archivedReason}` : "."} New ownership applications are disabled.
            </div>
          </div>
          <StatusBadge status="archived" />
        </div>
      )}

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 28,
          alignItems: "start",
        }}
      >
        {/* LEFT COLUMN: Media + Description */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="ls-card" style={{ overflow: "hidden", position: "relative" }}>
            <MediaPreview filename={land.document} alt={land.location} height={390} />
            {land.document && (
              <button
                onClick={() => setDocOpen(true)}
                className="ls-btn ls-btn-primary ls-btn-sm"
                style={{ position: "absolute", bottom: 16, right: 16 }}
              >
                <FileText size={14} /> Preview Document
              </button>
            )}
          </div>

          {land.description && (
            <div className="ls-card ls-card-pad">
              <h4 style={{ margin: "0 0 8px", fontSize: 16 }}>About This Property</h4>
              <p className="ls-muted" style={{ margin: 0, lineHeight: 1.7, fontSize: 14 }}>
                {land.description}
              </p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Summary & Actions */}
        <div className="ls-card ls-card-pad" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--ls-sage-dark)", fontWeight: 700, fontSize: 13, marginBottom: 6 }}>
              <MapPin size={15} /> {[land.location, land.state].filter(Boolean).join(", ")}
            </div>
            <h1 style={{ margin: 0, fontSize: "clamp(26px, 3vw, 34px)", lineHeight: 1.15 }}>
              {land.area || land.location}
            </h1>
          </div>

          <div
            style={{
              padding: "16px 20px",
              borderRadius: 12,
              background: "var(--ls-sage-tint)",
              border: "1px solid var(--ls-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ls-grey)" }}>
                Listed Valuation
              </div>
              <div style={{ fontFamily: "var(--ls-font-display)", fontSize: 30, fontWeight: 700, color: "var(--ls-charcoal)", lineHeight: 1.1, marginTop: 2 }}>
                {formatINR(land.price)}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ls-grey)" }}>
                Total Area
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: "var(--ls-sage-dark)", marginTop: 2, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Maximize2 size={15} /> {land.size} sq.ft
              </div>
            </div>
          </div>

          {/* KEY SPECIFICATIONS */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { label: "Land ID", value: land.landId || "—" },
              { label: "Survey Number", value: land.surveyNumber || "—" },
              { label: "Land Type", value: land.landType || "residential" },
              { label: "City / Location", value: land.location || "—" },
              { label: "Area / Locality", value: land.area || "—" },
              { label: "Registry Status", value: land.archived ? "Archived" : land.status === "pending" ? "Available" : land.status === "owned" ? "Allocated" : land.status },
              { label: "Recorded On", value: formatDate(land.createdAt), icon: Calendar },
              { label: "Added By", value: land.addedBy ? land.addedBy.toUpperCase() : "REGISTRY" },
            ].map((spec, idx) => (
              <div
                key={idx}
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "var(--ls-surface)",
                  border: "1px solid var(--ls-border)",
                }}
              >
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--ls-grey-light)" }}>
                  {spec.label}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ls-charcoal)", marginTop: 3, textTransform: spec.label === "Registry Status" || spec.label === "Land Type" ? "capitalize" : "none" }}>
                  {spec.value}
                </div>
              </div>
            ))}
          </div>

          {/* ACTION BUTTONS */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {land.archived ? (
              <button
                className="ls-btn ls-btn-lg"
                disabled
                style={{ background: "#F1F3F5", color: "#495057", borderColor: "#CFD6DC" }}
              >
                <ShieldCheck size={17} /> Record Archived — Applications Closed
              </button>
            ) : isOwner ? (
              <button
                className="ls-btn ls-btn-mustard ls-btn-lg"
                onClick={() => navigate(`/citizen/apply-transfer/${land._id}`)}
              >
                <ArrowLeftRight size={17} /> Initiate Ownership Transfer
              </button>
            ) : requestStatus === "pending" || requestStatus === "under_review" ? (
              <button className="ls-btn ls-btn-lg" disabled style={{ background: "var(--ls-warning-bg)", color: "var(--ls-warning)", borderColor: "var(--ls-warning-border)" }}>
                <Clock size={17} /> {requestStatus === "under_review" ? "Ownership Request Under Review" : "Ownership Request Pending"}
              </button>
            ) : requestStatus === "approved" ? (
              <button className="ls-btn ls-btn-lg" disabled style={{ background: "var(--ls-success-bg)", color: "var(--ls-success)", borderColor: "var(--ls-success-border)" }}>
                <CheckCircle2 size={17} /> Ownership Approved
              </button>
            ) : land.status === "pending" ? (
              <button
                className="ls-btn ls-btn-primary ls-btn-lg"
                onClick={() => {
                  if (!token) {
                    toast.info("Sign in as a citizen to apply for ownership.");
                    navigate("/login");
                    return;
                  }
                  if (user?.role !== "citizen") {
                    toast.info("Ownership applications are submitted by citizen accounts.");
                    return;
                  }
                  setApplyOpen(true);
                }}
              >
                <ShieldCheck size={17} /> Apply for Ownership
              </button>
            ) : null}

            <div style={{ display: "flex", gap: 10 }}>
              <button
                className="ls-btn ls-btn-outline"
                style={{
                  flex: 1,
                  color: isFav ? "#B44141" : undefined,
                  borderColor: isFav ? "#ECC5C5" : undefined,
                  background: isFav ? "#FCEEEE" : undefined,
                }}
                onClick={toggleFavourite}
              >
                <Heart size={15} fill={isFav ? "#B44141" : "none"} />
                {isFav ? "Saved" : "Save Favourite"}
              </button>
              {land.document && (
                <button className="ls-btn ls-btn-outline" style={{ flex: 1 }} onClick={() => setDocOpen(true)}>
                  <FileText size={15} /> View Document
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* GOOGLE MAPS SECTION */}
      <div style={{ marginTop: 28 }}>
        <MapSection land={land} height={360} />
      </div>

      {/* 5-STAR REVIEWS & RATINGS */}
      <ReviewSection landId={land._id} />

      {/* SIMILAR PROPERTIES */}
      {similar.length > 0 && (
        <div style={{ marginTop: 42 }}>
          <div className="ls-eyebrow" style={{ marginBottom: 6 }}>Explore More</div>
          <h3 style={{ margin: "0 0 20px", fontSize: 24 }}>Similar Lands in {land.location}</h3>
          <div className="ls-grid-props">
            {similar.map((item) => (
              <PropertyCard
                key={item._id}
                land={item}
                onView={(l) => navigate(`/lands/${l._id}`)}
                footerAction={
                  <Link
                    to={`/lands/${item._id}`}
                    className="ls-btn ls-btn-primary ls-btn-sm"
                    style={{ flex: 1 }}
                  >
                    Inspect
                  </Link>
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* DOCUMENT VIEWER MODAL */}
      <DocumentViewer
        open={docOpen}
        filename={land.document}
        title={`${land.landId || "Land"} — Property Document`}
        onClose={() => setDocOpen(false)}
      />

      {/* OWNERSHIP REQUEST MODAL */}
      {applyOpen && (
        <div className="ls-modal-backdrop" onClick={() => setApplyOpen(false)}>
          <div className="ls-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div>
                <h4 style={{ margin: 0, fontSize: 18 }}>Submit Ownership Request</h4>
                <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2 }}>
                  {land.landId ? `${land.landId} · ` : ""}{land.area}, {land.location}
                </div>
              </div>
              <button className="ls-icon-btn" onClick={() => setApplyOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleApplyOwnership}>
              <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label className="ls-label">Full Name *</label>
                  <input className="ls-input" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Email Address *</label>
                  <input type="email" className="ls-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">10-Digit Mobile Number *</label>
                  <input
                    className="ls-input"
                    required
                    maxLength={10}
                    placeholder="9876543210"
                    value={form.contact}
                    onChange={(e) => setForm({ ...form, contact: e.target.value.replace(/\D/g, "") })}
                  />
                </div>
                <div>
                  <label className="ls-label">Residential Address *</label>
                  <textarea className="ls-textarea" rows={2} required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Aadhaar Verification Document *</label>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "14px 16px",
                      border: "1.5px dashed var(--ls-sage-light)",
                      borderRadius: 10,
                      background: "var(--ls-sage-tint)",
                      cursor: "pointer",
                      fontSize: 13.5,
                      color: "var(--ls-charcoal)",
                      fontWeight: 500,
                    }}
                  >
                    <Upload size={18} color="#619386" />
                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {form.aadhar ? form.aadhar.name : "Choose Aadhaar PDF or image..."}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      style={{ display: "none" }}
                      onChange={(e) => setForm({ ...form, aadhar: e.target.files?.[0] || null })}
                    />
                  </label>
                </div>
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setApplyOpen(false)}>Cancel</button>
                <button type="submit" className="ls-btn ls-btn-primary" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
