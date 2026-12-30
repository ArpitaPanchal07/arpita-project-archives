import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  ShieldCheck,
  Eye,
  FileCheck2,
  Compass,
  Award,
  KeyRound,
  Send,
  CheckCircle2,
  ArrowRight,
  Upload,
  AlertCircle,
} from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import { API_ORIGIN } from "../utils/helpers";
import { useToast } from "../components/ui/ToastProvider";

const INQUIRY_CATEGORIES = [
  "Land Registration",
  "Ownership Transfer",
  "Document Verification",
  "Application Status",
  "Technical Issue",
  "General Inquiry",
  "Other",
];

export function AboutPage() {
  return (
    <PublicLayout>
      <section style={{ background: "var(--ls-charcoal)", color: "#FFFFFF", padding: "60px 0" }}>
        <div className="ls-container" style={{ maxWidth: 880 }}>
          <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 12 }}>About LandSphere</div>
          <h1 style={{ margin: "0 0 14px", fontSize: "clamp(30px, 4.2vw, 46px)", fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.025em" }}>
            Modernizing Land Records With Integrity
          </h1>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: "rgba(255,255,255,0.76)" }}>
            LandSphere brings clarity, accountability, and digital speed to property registration, ownership verification, and title transfers.
          </p>
        </div>
      </section>

      <section style={{ padding: "72px 0" }}>
        <div className="ls-container">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 32, alignItems: "center" }}>
            <div className="ls-card" style={{ overflow: "hidden" }}>
              <img
                src="/images/auth-editorial.jpg"
                alt="Organized residential land parcels"
                style={{ width: "100%", height: 340, objectFit: "cover" }}
              />
            </div>
            <div>
              <div className="ls-eyebrow" style={{ marginBottom: 10 }}>Our Mission</div>
              <h2 style={{ margin: "0 0 16px", fontSize: 30, fontWeight: 800, letterSpacing: "-0.025em" }}>
                A single source of truth for property ownership
              </h2>
              <p className="ls-muted" style={{ fontSize: 15, lineHeight: 1.7, marginBottom: 18 }}>
                Fragmented paper files create delays, disputes, and uncertainty. LandSphere unites citizens and authorized land officers in a structured workflow with OTP-verified accounts, concurrency-safe title approvals, digital document verification, Google Maps location context, and two-way inquiry support.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                {[
                  { icon: ShieldCheck, title: "Role-Based Security", desc: "Strict Citizen, Officer & Admin separation" },
                  { icon: Eye, title: "Full Auditability", desc: "Every review & status persisted in MongoDB" },
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div key={i} className="ls-card ls-card-pad-sm">
                      <Icon size={20} color="#619386" style={{ marginBottom: 8 }} />
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                      <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2 }}>{item.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function HowItWorksPage() {
  const steps = [
    { num: "01", icon: Compass, title: "Discover Available Lands", desc: "Search genuinely available land records using Land ID, survey number, city, land type, area, and price filters — complete with embedded Google Maps previews." },
    { num: "02", icon: FileCheck2, title: "Register or Apply for Ownership", desc: "Submit a new land registration with survey details and deeds, or apply for ownership on an available parcel with your verified Aadhaar document." },
    { num: "03", icon: ShieldCheck, title: "Officer Review & Verification", desc: "An authorized officer examines competing applications grouped per land record, updates status to Under Review, and records internal verification notes." },
    { num: "04", icon: Award, title: "Concurrency-Safe Approval", desc: "When one applicant is approved, MongoDB atomically allocates the parcel, removes it from Explore Lands, and closes competing applications with clear notifications." },
    { num: "05", icon: KeyRound, title: "Manage, Transfer & Inquire", desc: "Track your registered portfolio, initiate ownership transfers, and exchange replies with assigned officers through My Inquiries." },
  ];

  return (
    <PublicLayout>
      <section style={{ background: "var(--ls-charcoal)", color: "#FFFFFF", padding: "60px 0" }}>
        <div className="ls-container" style={{ maxWidth: 880 }}>
          <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 12 }}>Process Guide</div>
          <h1 style={{ margin: "0 0 14px", fontSize: "clamp(30px, 4.2vw, 46px)", fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.025em" }}>
            How It Works
          </h1>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: "rgba(255,255,255,0.76)" }}>
            A clear five-step lifecycle guiding every land record from discovery to registered ownership transfer.
          </p>
        </div>
      </section>

      <section style={{ padding: "72px 0" }}>
        <div className="ls-container" style={{ maxWidth: 900, display: "flex", flexDirection: "column", gap: 18 }}>
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="ls-card ls-card-pad" style={{ display: "flex", gap: 22, alignItems: "flex-start", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 110 }}>
                  <span style={{ fontSize: 26, fontWeight: 800, color: "#E8BD08" }}>{s.num}</span>
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--ls-sage-tint)", color: "var(--ls-sage-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon size={21} />
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <h3 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 700 }}>{s.title}</h3>
                  <p className="ls-muted" style={{ margin: 0, fontSize: 14.5, lineHeight: 1.7 }}>{s.desc}</p>
                </div>
              </div>
            );
          })}

          <div style={{ textAlign: "center", marginTop: 24 }}>
            <Link to="/register" className="ls-btn ls-btn-primary ls-btn-lg">
              Get Started Now <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function ContactPage() {
  const toast = useToast();
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch (_) {
      return null;
    }
  })();
  const token = localStorage.getItem("token");

  const [form, setForm] = useState({
    fullName: user?.fullName || user?.name || "",
    email: user?.email || "",
    subject: "",
    category: "General Inquiry",
    relatedLandId: "",
    message: "",
    attachment: null,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitted, setSubmitted] = useState(null); // { inquiryId, status }

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required.";
    if (!form.email.trim()) e.email = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Please enter a valid email address.";
    if (!form.subject.trim()) e.subject = "Subject is required.";
    if (!form.message.trim()) e.message = "Please describe your inquiry.";
    if (form.attachment && form.attachment.size > 10 * 1024 * 1024) {
      e.attachment = "Attachment must be smaller than 10 MB.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!validate()) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("fullName", form.fullName.trim());
      fd.append("email", form.email.trim().toLowerCase());
      fd.append("subject", form.subject.trim());
      fd.append("category", form.category);
      if (form.relatedLandId.trim()) fd.append("relatedLandId", form.relatedLandId.trim());
      fd.append("message", form.message.trim());
      if (form.attachment) fd.append("attachment", form.attachment);

      const res = await axios.post(`${API_ORIGIN}/api/inquiries`, fd, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      setSubmitted({
        inquiryId: res.data.inquiryId,
        status: res.data.status,
      });
      toast.success(`Inquiry ${res.data.inquiryId} submitted successfully.`);
    } catch (err) {
      const msg = err.response?.data?.message || "Could not submit inquiry. Please verify the server is running and try again.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <section style={{ background: "var(--ls-charcoal)", color: "#FFFFFF", padding: "58px 0 50px" }}>
        <div className="ls-container" style={{ maxWidth: 820, textAlign: "center" }}>
          <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 12 }}>Official Inquiry Desk</div>
          <h1 style={{ margin: "0 0 12px", fontSize: "clamp(30px, 4.2vw, 46px)", fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.025em" }}>
            Submit an Inquiry
          </h1>
          <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.65, color: "rgba(255,255,255,0.74)" }}>
            Every inquiry is stored securely in MongoDB, assigned a unique tracking ID, and routed directly to an authorized land officer. Signed-in citizens can track and reply in <strong>My Inquiries</strong>.
          </p>
        </div>
      </section>

      <section style={{ padding: "52px 0 80px" }}>
        <div className="ls-container" style={{ maxWidth: 760 }}>
          <div className="ls-card" style={{ padding: "36px 32px", boxShadow: "var(--ls-shadow-md)" }}>
            {submitted ? (
              <div style={{ textAlign: "center", padding: "28px 12px" }}>
                <div style={{ width: 62, height: 62, borderRadius: "50%", background: "var(--ls-success-bg)", color: "var(--ls-success)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
                  <CheckCircle2 size={32} />
                </div>
                <h2 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 800 }}>Inquiry Submitted Successfully</h2>
                <p className="ls-muted" style={{ margin: "0 0 22px", fontSize: 14.5 }}>
                  Your inquiry has been saved and assigned to our officer verification desk. Keep your tracking ID for reference.
                </p>

                <div
                  style={{
                    display: "inline-flex",
                    flexDirection: "column",
                    alignItems: "center",
                    padding: "16px 32px",
                    borderRadius: 12,
                    background: "var(--ls-sage-tint)",
                    border: "1px solid var(--ls-sage-light)",
                    marginBottom: 26,
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--ls-sage-dark)" }}>
                    Your Inquiry ID
                  </span>
                  <span style={{ fontSize: 26, fontWeight: 800, color: "var(--ls-charcoal)", letterSpacing: "0.02em", marginTop: 4 }}>
                    {submitted.inquiryId}
                  </span>
                </div>

                <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                  {user?.role === "citizen" && (
                    <Link
                      to="/citizen"
                      onClick={() => localStorage.setItem("activeTab", "inquiries")}
                      className="ls-btn ls-btn-primary"
                    >
                      Track in My Inquiries <ArrowRight size={15} />
                    </Link>
                  )}
                  <button
                    className="ls-btn ls-btn-outline"
                    onClick={() => {
                      setSubmitted(null);
                      setForm((prev) => ({
                        ...prev,
                        subject: "",
                        relatedLandId: "",
                        message: "",
                        attachment: null,
                      }));
                    }}
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div>
                  <h3 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>Inquiry Details</h3>
                  <p className="ls-muted ls-small" style={{ margin: 0 }}>
                    Provide clear details so our officer team can respond promptly.
                  </p>
                </div>

                {errorMsg && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 10, background: "var(--ls-danger-bg)", border: "1px solid var(--ls-danger-border)", color: "var(--ls-danger)", fontSize: 13.5, fontWeight: 600 }}>
                    <AlertCircle size={17} /> {errorMsg}
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                  <div>
                    <label className="ls-label">Full Name *</label>
                    <input
                      className="ls-input"
                      placeholder="Your full name"
                      value={form.fullName}
                      onChange={(e) => { setForm({ ...form, fullName: e.target.value }); setErrors((p) => ({ ...p, fullName: "" })); }}
                    />
                    {errors.fullName && <span className="ls-error-text">{errors.fullName}</span>}
                  </div>

                  <div>
                    <label className="ls-label">Email Address *</label>
                    <input
                      type="email"
                      className="ls-input"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors((p) => ({ ...p, email: "" })); }}
                    />
                    {errors.email && <span className="ls-error-text">{errors.email}</span>}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                  <div>
                    <label className="ls-label">Inquiry Category *</label>
                    <select
                      className="ls-select"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {INQUIRY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="ls-label">Related Land ID (Optional)</label>
                    <input
                      className="ls-input"
                      placeholder="e.g. L101"
                      value={form.relatedLandId}
                      onChange={(e) => setForm({ ...form, relatedLandId: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="ls-label">Subject *</label>
                  <input
                    className="ls-input"
                    placeholder="Brief summary of your inquiry"
                    value={form.subject}
                    onChange={(e) => { setForm({ ...form, subject: e.target.value }); setErrors((p) => ({ ...p, subject: "" })); }}
                  />
                  {errors.subject && <span className="ls-error-text">{errors.subject}</span>}
                </div>

                <div>
                  <label className="ls-label">Message *</label>
                  <textarea
                    className="ls-textarea"
                    rows={5}
                    placeholder="Describe your question, land record reference, or issue in detail..."
                    value={form.message}
                    onChange={(e) => { setForm({ ...form, message: e.target.value }); setErrors((p) => ({ ...p, message: "" })); }}
                  />
                  {errors.message && <span className="ls-error-text">{errors.message}</span>}
                </div>

                <div>
                  <label className="ls-label">Supporting Attachment (Optional · PDF / Image, max 10 MB)</label>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "13px 16px",
                      borderRadius: 10,
                      border: "1.5px dashed var(--ls-border-strong)",
                      background: "var(--ls-surface)",
                      cursor: "pointer",
                      fontSize: 13.5,
                      color: "var(--ls-charcoal)",
                    }}
                  >
                    <Upload size={17} color="#619386" />
                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {form.attachment ? `${form.attachment.name} (${(form.attachment.size / 1024).toFixed(0)} KB)` : "Attach a PDF or image file (optional)..."}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        setForm({ ...form, attachment: e.target.files?.[0] || null });
                        setErrors((p) => ({ ...p, attachment: "" }));
                      }}
                    />
                  </label>
                  {errors.attachment && <span className="ls-error-text">{errors.attachment}</span>}
                </div>

                <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" disabled={loading}>
                  <Send size={15} /> {loading ? "Submitting Inquiry..." : "Submit Inquiry"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
