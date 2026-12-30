import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, ArrowLeftRight, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN, formatINR } from "../utils/helpers";

export default function ApplyTransfer() {
  const { landId: routeLandId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const token = localStorage.getItem("token");
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch (_) {
      return {};
    }
  })();

  const isAutoMode = Boolean(routeLandId);

  const [myLands, setMyLands] = useState([]);
  const [selectedLandId, setSelectedLandId] = useState(routeLandId || "");
  const [landDetails, setLandDetails] = useState(null);
  const [loadingLand, setLoadingLand] = useState(false);

  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [transferDate, setTransferDate] = useState("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState(null);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [transferPending, setTransferPending] = useState(false);

  // Case B fixed: fetch owned lands using /api/land/my-lands (status === "owned")
  useEffect(() => {
    if (isAutoMode) return;
    const fetchOwned = async () => {
      try {
        const res = await axios.get(`${API_ORIGIN}/api/land/my-lands`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMyLands(res.data || []);
      } catch (_) {
        setMyLands([]);
      }
    };
    if (token) fetchOwned();
  }, [isAutoMode, token]);

  useEffect(() => {
    if (!selectedLandId) {
      setLandDetails(null);
      setTransferPending(false);
      return;
    }
    const loadLand = async () => {
      setLoadingLand(true);
      try {
        const [landRes, trRes] = await Promise.all([
          axios.get(`${API_ORIGIN}/api/land/${selectedLandId}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${API_ORIGIN}/api/transfer/my`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setLandDetails(landRes.data);
        const pending = (trRes.data || []).some(
          (t) => String(t.landId?._id || t.landId) === String(selectedLandId) && t.status === "pending"
        );
        setTransferPending(pending);
      } catch (_) {
        setLandDetails(null);
      } finally {
        setLoadingLand(false);
      }
    };
    loadLand();
  }, [selectedLandId, token]);

  const validate = () => {
    const e = {};
    if (!selectedLandId) e.land = "Please select a land parcel.";
    if (!buyerName.trim()) e.buyerName = "Buyer full name is required.";
    if (!buyerEmail.trim()) e.buyerEmail = "Buyer email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) e.buyerEmail = "Enter a valid email address.";
    if (!transferDate) e.date = "Transfer date is required.";
    if (!file) e.file = "Please upload the signed transfer deed PDF.";
    else if (file.type !== "application/pdf") e.file = "Only PDF documents are accepted.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("landId", selectedLandId);
      fd.append("currentOwnerName", user?.name || "");
      fd.append("newOwnerName", buyerName.trim());
      fd.append("newOwnerEmail", buyerEmail.trim().toLowerCase());
      fd.append("reason", reason.trim());
      fd.append("date", transferDate);
      fd.append("document", file);

      await axios.post(`${API_ORIGIN}/api/transfer/apply`, fd, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success("Transfer request submitted successfully!");
      localStorage.setItem("activeTab", "transfers");
      setTimeout(() => navigate("/citizen"), 900);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to submit transfer request.";
      if (msg.toLowerCase().includes("already")) setTransferPending(true);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "32px 0 64px" }}>
      <div className="ls-container" style={{ maxWidth: 740 }}>
        <button className="ls-btn ls-btn-outline ls-btn-sm" style={{ marginBottom: 22 }} onClick={() => navigate("/citizen")}>
          <ArrowLeft size={14} /> Back to Portal
        </button>

        <div className="ls-card" style={{ overflow: "hidden", boxShadow: "var(--ls-shadow-md)" }}>
          <div style={{ background: "var(--ls-charcoal)", color: "#FFFFFF", padding: "28px 32px" }}>
            <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 8 }}>Ownership Transfer</div>
            <h2 style={{ margin: 0, color: "#FFFFFF", fontSize: 28 }}>Apply for Land Transfer</h2>
            <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.68)", fontSize: 13.5 }}>
              {isAutoMode
                ? "Your selected property has been loaded automatically."
                : "Choose a registered land parcel from your portfolio and submit buyer details."}
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 20 }}>
            {transferPending && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderRadius: 10, background: "var(--ls-warning-bg)", border: "1px solid var(--ls-warning-border)", color: "var(--ls-warning)", fontSize: 13.5, fontWeight: 600 }}>
                <AlertTriangle size={18} />
                A transfer request for this land is already pending officer verification.
              </div>
            )}

            {/* Land selection */}
            {!isAutoMode ? (
              <div>
                <label className="ls-label">Select Registered Land *</label>
                <select
                  className="ls-select"
                  value={selectedLandId}
                  onChange={(e) => {
                    setSelectedLandId(e.target.value);
                    setErrors((p) => ({ ...p, land: "" }));
                  }}
                >
                  <option value="">-- Choose a property --</option>
                  {myLands.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.landId ? `[${l.landId}] ` : ""}{l.area ? `${l.area}, ` : ""}{l.location} ({l.size} sq.ft)
                    </option>
                  ))}
                </select>
                {errors.land && <span className="ls-error-text">{errors.land}</span>}
                {myLands.length === 0 && (
                  <span style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 6, display: "block" }}>
                    No registered lands found under your account yet.
                  </span>
                )}
              </div>
            ) : (
              <div>
                <label className="ls-label">Selected Land Parcel</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "11px 14px", borderRadius: 10, background: "var(--ls-success-bg)", border: "1px solid var(--ls-success-border)", color: "var(--ls-success)", fontWeight: 600, fontSize: 13.5 }}>
                  <CheckCircle2 size={16} />
                  {loadingLand
                    ? "Loading property..."
                    : landDetails
                    ? `${landDetails.landId ? `${landDetails.landId} · ` : ""}${landDetails.area}, ${landDetails.location}`
                    : "Unable to load land details"}
                </div>
              </div>
            )}

            {landDetails && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, padding: 16, borderRadius: 12, background: "var(--ls-sage-tint)", border: "1px solid var(--ls-border)" }}>
                {[
                  { label: "Location", value: landDetails.location },
                  { label: "Area", value: landDetails.area },
                  { label: "Size", value: `${landDetails.size} sq.ft` },
                  { label: "Valuation", value: formatINR(landDetails.price) },
                ].map((f, i) => (
                  <div key={i}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ls-grey-light)" }}>{f.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ls-charcoal)", marginTop: 2 }}>{f.value || "—"}</div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              <div>
                <label className="ls-label">Buyer Full Name *</label>
                <input className="ls-input" placeholder="Full legal name of buyer" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} />
                {errors.buyerName && <span className="ls-error-text">{errors.buyerName}</span>}
              </div>
              <div>
                <label className="ls-label">Buyer Registered Email *</label>
                <input type="email" className="ls-input" placeholder="buyer@example.com" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} />
                {errors.buyerEmail && <span className="ls-error-text">{errors.buyerEmail}</span>}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              <div>
                <label className="ls-label">Transfer Date *</label>
                <input type="date" className="ls-input" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
                {errors.date && <span className="ls-error-text">{errors.date}</span>}
              </div>
              <div>
                <label className="ls-label">Transfer Reason</label>
                <input className="ls-input" placeholder="e.g. Sale Deed, Family Gift" value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="ls-label">Signed Transfer Document (PDF) *</label>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "16px 18px",
                  border: `1.5px dashed ${errors.file ? "var(--ls-danger)" : "var(--ls-sage-light)"}`,
                  borderRadius: 12,
                  background: "var(--ls-sage-tint)",
                  cursor: "pointer",
                  fontSize: 13.5,
                  fontWeight: 500,
                }}
              >
                <Upload size={20} color="#619386" />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {file ? `${file.name} (${(file.size / 1024).toFixed(0)} KB)` : "Click to upload transfer agreement PDF..."}
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f && f.type !== "application/pdf") {
                      setFile(null);
                      setErrors((p) => ({ ...p, file: "Only PDF files are accepted." }));
                    } else {
                      setFile(f || null);
                      setErrors((p) => ({ ...p, file: "" }));
                    }
                  }}
                />
              </label>
              {errors.file && <span className="ls-error-text">{errors.file}</span>}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, paddingTop: 10 }}>
              <button type="button" className="ls-btn ls-btn-outline" onClick={() => navigate("/citizen")}>
                Cancel
              </button>
              <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" disabled={submitting || transferPending}>
                <ArrowLeftRight size={16} />
                {submitting ? "Submitting..." : "Submit Transfer Request"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
