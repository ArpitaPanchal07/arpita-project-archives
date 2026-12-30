import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import BrandLogo from "../components/ui/BrandLogo";
import { API_ORIGIN } from "../utils/helpers";

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setMsg({ text: "Please fill in all fields.", type: "error" });
      return;
    }
    if (password.length < 6) {
      setMsg({ text: "Password should be at least 6 characters.", type: "error" });
      return;
    }
    setLoading(true);
    setMsg({ text: "", type: "" });
    try {
      const res = await axios.post(`${API_ORIGIN}/api/auth/register`, {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "citizen",
      });
      setMsg({ text: res.data.msg || "Account created! Redirecting to login...", type: "success" });
      setTimeout(() => navigate("/login"), 1000);
    } catch (err) {
      setMsg({ text: err.response?.data?.msg || "Registration failed. Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", background: "#FFFFFF" }}>
      {/* LEFT VISUAL */}
      <div
        className="ls-desktop-only"
        style={{
          position: "relative",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "44px 52px",
          background: "#171E24",
          color: "#FFFFFF",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: "url(/images/auth-editorial.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.44,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(160deg, rgba(17,23,28,0.88) 0%, rgba(23,30,36,0.7) 55%, rgba(23,30,36,0.92) 100%)",
          }}
        />

        <div style={{ position: "relative", zIndex: 2 }}>
          <BrandLogo variant="light" />
        </div>

        <div style={{ position: "relative", zIndex: 2, maxWidth: 440 }}>
          <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 16 }}>
            Citizen Registration
          </div>
          <h1 style={{ margin: "0 0 18px", fontSize: 40, color: "#FFFFFF", lineHeight: 1.12 }}>
            Claim clarity over your property future.
          </h1>
          <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.74)", lineHeight: 1.7 }}>
            Register once to browse verified parcels, save favourites, submit ownership requests with identity documents, and transfer registered lands digitally.
          </p>
        </div>

        <div style={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, color: "rgba(255,255,255,0.55)" }}>
          <ShieldCheck size={16} color="#E8BD08" />
          <span>OTP-Protected Citizen Accounts · LandSphere Registry</span>
        </div>
      </div>

      {/* RIGHT FORM */}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "40px 28px", background: "var(--ls-surface)" }}>
        <div style={{ width: "100%", maxWidth: 440 }}>
          <Link
            to="/"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--ls-grey)", marginBottom: 24 }}
          >
            <ArrowLeft size={15} /> Back to website
          </Link>

          <div className="ls-card" style={{ padding: "36px 32px", boxShadow: "var(--ls-shadow-md)" }}>
            <h2 style={{ margin: "0 0 6px", fontSize: 28 }}>Create Citizen Account</h2>
            <p className="ls-muted" style={{ margin: "0 0 24px", fontSize: 13.5 }}>
              Start exploring and managing land records in minutes.
            </p>

            {msg.text && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "11px 14px",
                  borderRadius: 10,
                  marginBottom: 20,
                  fontSize: 13,
                  fontWeight: 600,
                  background: msg.type === "success" ? "var(--ls-success-bg)" : "var(--ls-danger-bg)",
                  color: msg.type === "success" ? "var(--ls-success)" : "var(--ls-danger)",
                  border: `1px solid ${msg.type === "success" ? "var(--ls-success-border)" : "var(--ls-danger-border)"}`,
                }}
              >
                {msg.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{msg.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label className="ls-label">Full Name</label>
                <div className="ls-input-icon-wrap">
                  <span className="ls-input-icon"><User size={16} /></span>
                  <input className="ls-input ls-input-with-icon" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="ls-label">Email Address</label>
                <div className="ls-input-icon-wrap">
                  <span className="ls-input-icon"><Mail size={16} /></span>
                  <input type="email" className="ls-input ls-input-with-icon" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="ls-label">Password</label>
                <div className="ls-input-icon-wrap">
                  <span className="ls-input-icon"><Lock size={16} /></span>
                  <input
                    type={showPw ? "text" : "password"}
                    className="ls-input ls-input-with-icon ls-input-with-right"
                    placeholder="Create a secure password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => !p)}
                    aria-label="Toggle password visibility"
                    style={{
                      position: "absolute",
                      right: 12,
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--ls-grey-light)",
                      display: "flex",
                    }}
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" style={{ width: "100%", marginTop: 6 }} disabled={loading}>
                {loading ? "Creating account..." : "Create Account"}
              </button>
            </form>

            <p style={{ textAlign: "center", fontSize: 13.5, color: "var(--ls-grey)", marginTop: 22, marginBottom: 0 }}>
              Already have an account?{" "}
              <Link to="/login" style={{ color: "var(--ls-sage-dark)", fontWeight: 700 }}>
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
