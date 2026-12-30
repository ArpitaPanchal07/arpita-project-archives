import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  FileText,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Trash2,
  AlertCircle,
  ClipboardCheck,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatINR } from "../utils/helpers";

export default function AddLand({ embedded = false, onSuccess }) {
  const navigate = useNavigate();
  const toast = useToast();
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch (_) {
      return {};
    }
  })();

  const isCitizen = user?.role === "citizen";

  const [step, setStep] = useState(1); // 1: details & docs | 2: review & confirm
  const [formData, setFormData] = useState({
    surveyNumber: "",
    landType: "residential",
    location: "",
    area: "",
    size: "",
    price: "",
    state: "",
    pincode: "",
    description: "",
    lat: "",
    lng: "",
    document: null,
    supportingDocuments: [],
  });
  const [previewUrl, setPreviewUrl] = useState("");
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePrimaryFile = (file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("Primary document must be under 10 MB.");
      return;
    }
    setError("");
    setFormData((p) => ({ ...p, document: file }));
    if (file.type.startsWith("image/")) setPreviewUrl(URL.createObjectURL(file));
    else setPreviewUrl("");
  };

  const handleSupportingFiles = (files) => {
    const arr = Array.from(files || []);
    if (arr.length === 0) return;
    setFormData((p) => ({
      ...p,
      supportingDocuments: [...p.supportingDocuments, ...arr].slice(0, 4),
    }));
  };

  const removeSupporting = (idx) => {
    setFormData((p) => ({
      ...p,
      supportingDocuments: p.supportingDocuments.filter((_, i) => i !== idx),
    }));
  };

  const validateBeforeReview = () => {
    if (!formData.location.trim() || !formData.area.trim() || !formData.size.trim() || !formData.price) {
      setError("City / Location, Area, Size, and Estimated Price are required.");
      return false;
    }
    if (Number(formData.price) <= 0) {
      setError("Price must be a valid positive number.");
      return false;
    }
    if (isCitizen && !formData.surveyNumber.trim()) {
      setError("Survey Number is required for citizen land registration.");
      return false;
    }
    if (!formData.document) {
      setError("Please upload the required primary ownership document or property image.");
      return false;
    }
    setError("");
    return true;
  };

  const handleProceedReview = (e) => {
    e.preventDefault();
    if (validateBeforeReview()) setStep(2);
  };

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    setProgress(0);
    try {
      const token = localStorage.getItem("token");
      const fd = new FormData();
      fd.append("location", formData.location.trim());
      fd.append("area", formData.area.trim());
      fd.append("size", formData.size.trim());
      fd.append("price", formData.price);
      fd.append("landType", formData.landType);
      if (formData.surveyNumber.trim()) fd.append("surveyNumber", formData.surveyNumber.trim());
      if (formData.state.trim()) fd.append("state", formData.state.trim());
      if (formData.pincode.trim()) fd.append("pincode", formData.pincode.trim());
      if (formData.description.trim()) fd.append("description", formData.description.trim());
      if (formData.lat) fd.append("lat", formData.lat);
      if (formData.lng) fd.append("lng", formData.lng);
      fd.append("document", formData.document);
      formData.supportingDocuments.forEach((f) => fd.append("supportingDocuments", f));

      const res = await axios.post(`${API_ORIGIN}/api/land/add`, fd, {
        headers: { Authorization: `Bearer ${token}` },
        onUploadProgress: (evt) => {
          if (evt.total) setProgress(Math.round((evt.loaded * 100) / evt.total));
        },
      });

      toast.success(
        isCitizen
          ? `Registration ${res.data.land?.landId || ""} submitted for officer verification.`
          : `Land record ${res.data.land?.landId || ""} added to registry.`
      );

      setFormData({
        surveyNumber: "",
        landType: "residential",
        location: "",
        area: "",
        size: "",
        price: "",
        state: "",
        pincode: "",
        description: "",
        lat: "",
        lng: "",
        document: null,
        supportingDocuments: [],
      });
      setPreviewUrl("");
      setProgress(0);
      setStep(1);

      if (onSuccess) {
        onSuccess(res.data.land);
      } else {
        setTimeout(() => {
          if (user.role === "officer") navigate("/officer");
          else if (user.role === "admin") navigate("/admin");
          else {
            localStorage.setItem("activeTab", "registrations");
            navigate("/citizen");
          }
        }, 700);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to submit land registration.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const backTarget = () => {
    if (user.role === "officer") navigate("/officer");
    else if (user.role === "admin") navigate("/admin");
    else navigate("/citizen");
  };

  const content = (
    <div>
      {!embedded && (
        <button className="ls-btn ls-btn-outline ls-btn-sm" style={{ marginBottom: 20 }} onClick={backTarget}>
          <ArrowLeft size={14} /> Back to Dashboard
        </button>
      )}

      <PageHeader
        eyebrow={isCitizen ? "Citizen Land Registration" : "Registry Entry"}
        title={isCitizen ? "Register New Land" : "Add Land Record"}
        subtitle={
          isCitizen
            ? "Enter survey details, geographical location, and ownership documents. Officers will verify and approve your application."
            : "Add a verified land record directly into the platform registry for citizens to explore and claim."
        }
        breadcrumbs={embedded ? [{ label: "Overview" }, { label: "Register New Land" }] : []}
      />

      {/* Step Indicator */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        {[
          { n: 1, label: "Land Details & Documents" },
          { n: 2, label: "Review & Submit" },
        ].map((s, i) => (
          <React.Fragment key={s.n}>
            {i > 0 && <div style={{ width: 32, height: 2, background: step >= s.n ? "var(--ls-sage)" : "var(--ls-border)" }} />}
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, color: step >= s.n ? "var(--ls-charcoal)" : "var(--ls-grey-light)" }}>
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  background: step >= s.n ? "var(--ls-charcoal)" : "var(--ls-border)",
                  color: step >= s.n ? "#FFFFFF" : "var(--ls-grey)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                }}
              >
                {step > s.n ? <CheckCircle2 size={14} /> : s.n}
              </span>
              {s.label}
            </div>
          </React.Fragment>
        ))}
      </div>

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderRadius: 10, background: "var(--ls-danger-bg)", border: "1px solid var(--ls-danger-border)", color: "var(--ls-danger)", fontSize: 13.5, fontWeight: 600, marginBottom: 20 }}>
          <AlertCircle size={17} /> {error}
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleProceedReview} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 22, alignItems: "start" }}>
          <div className="ls-card ls-card-pad" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h4 style={{ margin: 0, fontSize: 16 }}>Identification &amp; Location</h4>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div>
                <label className="ls-label">Survey Number {isCitizen ? "*" : "(Optional)"}</label>
                <input
                  className="ls-input"
                  placeholder="e.g. SRV-2026-441"
                  value={formData.surveyNumber}
                  onChange={(e) => setFormData({ ...formData, surveyNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="ls-label">Land Type *</label>
                <select className="ls-select" value={formData.landType} onChange={(e) => setFormData({ ...formData, landType: e.target.value })}>
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="agricultural">Agricultural</option>
                  <option value="industrial">Industrial</option>
                  <option value="mixed">Mixed Use</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div>
                <label className="ls-label">City / Location *</label>
                <input className="ls-input" placeholder="e.g. Ahmedabad" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required />
              </div>
              <div>
                <label className="ls-label">Area / Locality *</label>
                <input className="ls-input" placeholder="e.g. Vastral" value={formData.area} onChange={(e) => setFormData({ ...formData, area: e.target.value })} required />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div>
                <label className="ls-label">Plot Size (sq.ft) *</label>
                <input className="ls-input" placeholder="e.g. 2400" value={formData.size} onChange={(e) => setFormData({ ...formData, size: e.target.value })} required />
              </div>
              <div>
                <label className="ls-label">Estimated Price (₹) *</label>
                <input type="number" className="ls-input" placeholder="e.g. 4500000" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} required />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div>
                <label className="ls-label">State</label>
                <input className="ls-input" placeholder="e.g. Gujarat" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
              </div>
              <div>
                <label className="ls-label">Pincode</label>
                <input className="ls-input" maxLength={6} placeholder="e.g. 382418" value={formData.pincode} onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, "") })} />
              </div>
            </div>

            <div>
              <label className="ls-label">Description</label>
              <textarea className="ls-textarea" rows={3} placeholder="Plot boundaries, access roads, zoning notes..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>

            <div style={{ paddingTop: 12, borderTop: "1px solid var(--ls-border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--ls-sage-dark)", marginBottom: 8 }}>
                <MapPin size={14} /> Optional GPS Coordinates (for exact Google Maps pin)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <input type="number" step="any" className="ls-input" placeholder="Latitude (e.g. 23.0225)" value={formData.lat} onChange={(e) => setFormData({ ...formData, lat: e.target.value })} />
                <input type="number" step="any" className="ls-input" placeholder="Longitude (e.g. 72.5714)" value={formData.lng} onChange={(e) => setFormData({ ...formData, lng: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="ls-card ls-card-pad" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <h4 style={{ margin: 0, fontSize: 16 }}>Ownership &amp; Supporting Documents</h4>

            <div>
              <label className="ls-label">Primary Ownership Document / Image *</label>
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                  padding: "26px 18px",
                  border: "2px dashed var(--ls-sage-light)",
                  borderRadius: 12,
                  background: "var(--ls-sage-tint)",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <Upload size={22} color="#619386" />
                <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--ls-charcoal)" }}>
                  {formData.document ? formData.document.name : "Upload ownership deed / property photo"}
                </div>
                <div style={{ fontSize: 12, color: "var(--ls-grey)" }}>PDF, JPG, PNG, WebP (max 10 MB)</div>
                <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => handlePrimaryFile(e.target.files?.[0])} />
              </label>
            </div>

            {previewUrl && (
              <div style={{ borderRadius: 10, overflow: "hidden", border: "1px solid var(--ls-border)" }}>
                <img src={previewUrl} alt="Preview" style={{ width: "100%", height: 180, objectFit: "cover" }} />
              </div>
            )}

            <div>
              <label className="ls-label">Supporting Documents (Optional, up to 4)</label>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "1px dashed var(--ls-border-strong)",
                  background: "var(--ls-surface)",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                <FileText size={16} color="#586D69" />
                <span>Add supporting PDF or image files...</span>
                <input type="file" multiple accept=".pdf,image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => handleSupportingFiles(e.target.files)} />
              </label>

              {formData.supportingDocuments.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                  {formData.supportingDocuments.map((f, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "8px 12px", borderRadius: 8, background: "var(--ls-surface)", border: "1px solid var(--ls-border)", fontSize: 12.5 }}>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                      <button type="button" className="ls-btn ls-btn-ghost ls-btn-sm" style={{ padding: 4, color: "var(--ls-danger)" }} onClick={() => removeSupporting(idx)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" style={{ width: "100%" }}>
              Review Application <ArrowRight size={16} />
            </button>
          </div>
        </form>
      ) : (
        <div className="ls-card ls-card-pad" style={{ maxWidth: 820 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <ClipboardCheck size={22} color="#619386" />
            <h4 style={{ margin: 0, fontSize: 18 }}>Review Before Submission</h4>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 22 }}>
            {[
              { label: "Survey Number", value: formData.surveyNumber || "—" },
              { label: "Land Type", value: formData.landType },
              { label: "City / Location", value: formData.location },
              { label: "Area / Locality", value: formData.area },
              { label: "Size", value: `${formData.size} sq.ft` },
              { label: "Valuation", value: formatINR(formData.price) },
              { label: "State / Pincode", value: [formData.state, formData.pincode].filter(Boolean).join(" ") || "—" },
              { label: "GPS Coordinates", value: formData.lat && formData.lng ? `${formData.lat}, ${formData.lng}` : "Not provided" },
            ].map((item, i) => (
              <div key={i} style={{ padding: 12, borderRadius: 10, background: "var(--ls-surface)", border: "1px solid var(--ls-border)" }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>{item.label}</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3, textTransform: item.label === "Land Type" ? "capitalize" : "none" }}>{item.value}</div>
              </div>
            ))}
          </div>

          <div style={{ padding: 14, borderRadius: 10, background: "var(--ls-sage-tint)", border: "1px solid var(--ls-border)", marginBottom: 22, fontSize: 13 }}>
            <strong>Primary Document:</strong> {formData.document?.name}
            {formData.supportingDocuments.length > 0 && (
              <div style={{ marginTop: 6 }}>
                <strong>Supporting Files ({formData.supportingDocuments.length}):</strong>{" "}
                {formData.supportingDocuments.map((f) => f.name).join(", ")}
              </div>
            )}
          </div>

          {loading && progress > 0 && (
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                <span>Uploading documents to registry...</span>
                <span>{progress}%</span>
              </div>
              <div style={{ height: 7, borderRadius: 999, background: "var(--ls-border)", overflow: "hidden" }}>
                <div style={{ width: `${progress}%`, height: "100%", background: "var(--ls-sage)", transition: "width 0.2s" }} />
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <button type="button" className="ls-btn ls-btn-outline" onClick={() => setStep(1)} disabled={loading}>
              <ArrowLeft size={14} /> Edit Details
            </button>
            <button type="button" className="ls-btn ls-btn-primary ls-btn-lg" onClick={handleSubmit} disabled={loading}>
              <CheckCircle2 size={16} /> {loading ? "Submitting..." : isCitizen ? "Confirm & Submit Application" : "Save Land Record"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "32px 0 64px" }}>
      <div className="ls-container">{content}</div>
    </div>
  );
}
