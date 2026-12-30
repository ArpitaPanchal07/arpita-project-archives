import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import BrandLogo from "../components/ui/BrandLogo";
import { API_ORIGIN } from "../utils/helpers";

export default function Login({ defaultRole = "citizen" }) {
  const navigate = useNavigate();
  const isAdminLogin = defaultRole === "admin";
  const isOfficerLogin = defaultRole === "officer";

  const [role, setRole] = useState(defaultRole);
  const [screen, setScreen] = useState("login"); // login | otp | forgot | reset
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [timer, setTimer] = useState(0);
  const otpRefs = useRef([]);

  useEffect(() => {
    setRole(defaultRole);
    setScreen("login");
    setEmail("");
    setPassword("");
    setOtp(["", "", "", "", "", ""]);
    setMsg({ text: "", type: "" });
    setTimer(0);
  }, [defaultRole]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setInterval(() => setTimer((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [timer]);

  const showMsg = (text, type = "error") => setMsg({ text, type });
  const clearMsg = () => setMsg({ text: "", type: "" });

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showMsg("Please enter your email address and password.");
      return;
    }
    setLoading(true);
    clearMsg();
    try {
      const res = await axios.post(`${API_ORIGIN}/api/auth/login`, {
        email: email.trim().toLowerCase(),
        password,
        role,
      });

      if (res.data.requireOtp) {
        showMsg("Verification code sent to your email.", "success");
        setTimer(res.data.expiresInSeconds || 300);
        setOtp(["", "", "", "", "", ""]);
        setTimeout(() => {
          clearMsg();
          setScreen("otp");
        }, 600);
      } else {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        localStorage.setItem("role", res.data.user.role);
        const userRole = res.data.user.role;
        if (userRole === "admin") navigate("/admin");
        else if (userRole === "officer") navigate("/officer");
        else navigate("/citizen");
      }
    } catch (err) {
      showMsg(err.response?.data?.msg || "Sign in failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (val, idx) => {
    if (!/^\d*$/.test(val)) return;
    const updated = [...otp];
    updated[idx] = val.slice(-1);
    setOtp(updated);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKey = (e, idx) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    const otpStr = otp.join("");
    if (otpStr.length < 6) {
      showMsg("Please enter the complete 6-digit verification code.");
      return;
    }
    setLoading(true);
    clearMsg();
    try {
      const res = await axios.post(`${API_ORIGIN}/api/auth/verify-login-otp`, {
        email: email.trim().toLowerCase(),
        otp: otpStr,
      });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      localStorage.setItem("role", res.data.user.role);
      showMsg("Verified successfully. Redirecting...", "success");
      const userRole = res.data.user.role;
      setTimeout(() => {
        if (userRole === "admin") navigate("/admin");
        else if (userRole === "officer") navigate("/officer");
        else navigate("/citizen");
      }, 500);
    } catch (err) {
      showMsg(err.response?.data?.msg || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    clearMsg();
    try {
      const res = await axios.post(`${API_ORIGIN}/api/auth/resend-login-otp`, {
        email: email.trim().toLowerCase(),
      });
      setTimer(res.data.expiresInSeconds || 300);
      setOtp(["", "", "", "", "", ""]);
      showMsg("A fresh verification code has been sent.", "success");
    } catch (err) {
      showMsg(err.response?.data?.msg || "Could not resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSend = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      showMsg("Please enter your registered email address.");
      return;
    }
    setLoading(true);
    clearMsg();
    try {
      await axios.post(`${API_ORIGIN}/api/auth/forgot-password`, {
        email: email.trim().toLowerCase(),
      });
      showMsg("Reset OTP sent to your email (valid for 10 minutes).", "success");
      setScreen("reset");
    } catch (err) {
      showMsg(err.response?.data?.message || "Could not send reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetOtp.trim() || newPassword.length < 6) {
      showMsg("Enter the OTP and a new password (min 6 characters).");
      return;
    }
    setLoading(true);
    clearMsg();
    try {
      await axios.post(`${API_ORIGIN}/api/auth/reset-password`, {
        email: email.trim().toLowerCase(),
        otp: resetOtp.trim(),
        newPassword,
      });
      showMsg("Password reset successfully! Please sign in.", "success");
      setPassword("");
      setResetOtp("");
      setNewPassword("");
      setTimeout(() => setScreen("login"), 900);
    } catch (err) {
      showMsg(err.response?.data?.message || "Password reset failed.");
    } finally {
      setLoading(false);
    }
  };

  const heading = isAdminLogin
    ? "Administration Access"
    : isOfficerLogin
    ? "Officer Portal Sign In"
    : "Sign in to LandSphere";

  const subHeading = isAdminLogin
    ? "Authorized system administrators only."
    : isOfficerLogin
    ? "Access the land verification & transfer console."
    : "Manage your land records, requests, and transfers.";

  return (
    <div style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", background: "#FFFFFF" }}>
      {/* LEFT VISUAL PANEL */}
      <div
        className="ls-desktop-only"
        style={{
          position: "relative",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "44px 52px",
          background: isAdminLogin ? "#11171C" : "#171E24",
          color: "#FFFFFF",
          overflow: "hidden",
        }}
      >
        {!isAdminLogin && (
          <>
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: "url(/images/auth-editorial.jpg)",
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: 0.42,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(160deg, rgba(17,23,28,0.88) 0%, rgba(23,30,36,0.72) 55%, rgba(23,30,36,0.92) 100%)",
              }}
            />
          </>
        )}

        <div style={{ position: "relative", zIndex: 2 }}>
          <BrandLogo variant="light" />
        </div>

        <div style={{ position: "relative", zIndex: 2, maxWidth: 440 }}>
          <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 16 }}>
            {isAdminLogin ? "Private Governance Console" : isOfficerLogin ? "Registry Operations" : "Verified Citizen Access"}
          </div>
          <h1 style={{ margin: "0 0 18px", fontSize: 40, color: "#FFFFFF", lineHeight: 1.12 }}>
            {isAdminLogin
              ? "Central oversight for digital land administration."
              : isOfficerLogin
              ? "Verify deeds and approve ownership with precision."
              : "Every parcel, document, and transfer in one secure place."}
          </h1>
          <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.72)", lineHeight: 1.7 }}>
            {isAdminLogin
              ? "Protected environment with strict role-based backend authorization. All administrative sessions are verified and audited."
              : "Protected by encrypted JWT sessions and email OTP verification for citizen accounts."}
          </p>
        </div>

        <div style={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, color: "rgba(255,255,255,0.55)" }}>
          <ShieldCheck size={16} color="#E8BD08" />
          <span>LandSphere Digital Registry · Protected Authentication</span>
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: "40px 28px",
          background: "var(--ls-surface)",
        }}
      >
        <div style={{ width: "100%", maxWidth: 440 }}>
          {!isAdminLogin && (
            <Link
              to="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                color: "var(--ls-grey)",
                marginBottom: 24,
              }}
            >
              <ArrowLeft size={15} /> Back to website
            </Link>
          )}

          <div className="ls-card ls-card-pad" style={{ padding: "36px 32px", boxShadow: "var(--ls-shadow-md)" }}>
            {/* Status message */}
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

            {/* LOGIN SCREEN */}
            {screen === "login" && (
              <>
                <h2 style={{ margin: "0 0 6px", fontSize: 28 }}>{heading}</h2>
                <p className="ls-muted" style={{ margin: "0 0 24px", fontSize: 13.5 }}>
                  {subHeading}
                </p>

                {/* Role switcher ONLY between Citizen & Officer on public login (NEVER Admin!) */}
                {!isAdminLogin && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 6,
                      padding: 4,
                      background: "var(--ls-surface-alt)",
                      borderRadius: 10,
                      marginBottom: 22,
                    }}
                  >
                    {[
                      { id: "citizen", label: "Citizen" },
                      { id: "officer", label: "Officer" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setRole(opt.id);
                          clearMsg();
                        }}
                        style={{
                          padding: "8px 12px",
                          borderRadius: 8,
                          border: "none",
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: "pointer",
                          transition: "var(--ls-transition)",
                          background: role === opt.id ? "#FFFFFF" : "transparent",
                          color: role === opt.id ? "var(--ls-charcoal)" : "var(--ls-grey)",
                          boxShadow: role === opt.id ? "var(--ls-shadow-xs)" : "none",
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div>
                    <label className="ls-label">Email Address</label>
                    <div className="ls-input-icon-wrap">
                      <span className="ls-input-icon"><Mail size={16} /></span>
                      <input
                        type="email"
                        className="ls-input ls-input-with-icon"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
                      <label className="ls-label" style={{ margin: 0 }}>Password</label>
                      {!isAdminLogin && (
                        <button
                          type="button"
                          onClick={() => {
                            clearMsg();
                            setScreen("forgot");
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            fontSize: 12,
                            fontWeight: 600,
                            color: "var(--ls-sage-dark)",
                            cursor: "pointer",
                          }}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="ls-input-icon-wrap">
                      <span className="ls-input-icon"><Lock size={16} /></span>
                      <input
                        type={showPw ? "text" : "password"}
                        className="ls-input ls-input-with-icon ls-input-with-right"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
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

                  <button
                    type="submit"
                    className={`ls-btn ls-btn-lg ${isAdminLogin ? "ls-btn-mustard" : "ls-btn-primary"}`}
                    style={{ width: "100%", marginTop: 6 }}
                    disabled={loading}
                  >
                    {loading ? "Signing in..." : isAdminLogin ? "Enter Admin Console" : role === "citizen" ? "Continue with OTP" : "Sign In"}
                  </button>
                </form>

                {!isAdminLogin && role === "citizen" && (
                  <p style={{ textAlign: "center", fontSize: 13.5, color: "var(--ls-grey)", marginTop: 22, marginBottom: 0 }}>
                    New to LandSphere?{" "}
                    <Link to="/register" style={{ color: "var(--ls-sage-dark)", fontWeight: 700 }}>
                      Create an account
                    </Link>
                  </p>
                )}
              </>
            )}

            {/* OTP VERIFICATION SCREEN */}
            {screen === "otp" && (
              <form onSubmit={handleVerifyOtp}>
                <div style={{ width: 46, height: 46, borderRadius: 12, background: "var(--ls-sage-tint)", color: "var(--ls-sage-dark)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                  <KeyRound size={22} />
                </div>
                <h2 style={{ margin: "0 0 6px", fontSize: 26 }}>Verify Your Email</h2>
                <p className="ls-muted" style={{ margin: "0 0 22px", fontSize: 13.5 }}>
                  Enter the 6-digit code sent to <strong style={{ color: "var(--ls-charcoal)" }}>{email}</strong>
                </p>

                <div style={{ display: "flex", gap: 8, justifyContent: "space-between", marginBottom: 18 }}>
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(e.target.value, idx)}
                      onKeyDown={(e) => handleOtpKey(e, idx)}
                      style={{
                        width: 48,
                        height: 54,
                        textAlign: "center",
                        fontSize: 22,
                        fontWeight: 700,
                        borderRadius: 10,
                        border: `1.5px solid ${digit ? "var(--ls-sage)" : "var(--ls-border-strong)"}`,
                        background: digit ? "var(--ls-sage-tint)" : "#FFFFFF",
                        color: "var(--ls-charcoal)",
                        outline: "none",
                      }}
                    />
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5, color: "var(--ls-grey)", marginBottom: 20 }}>
                  <span>
                    {timer > 0 ? `Code expires in ${formatTimer(timer)}` : "Code may have expired"}
                  </span>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "var(--ls-sage-dark)",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <RefreshCw size={12} /> Resend OTP
                  </button>
                </div>

                <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" style={{ width: "100%" }} disabled={loading}>
                  {loading ? "Verifying..." : "Verify & Sign In"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    clearMsg();
                    setScreen("login");
                  }}
                  className="ls-btn ls-btn-ghost ls-btn-sm"
                  style={{ width: "100%", marginTop: 12 }}
                >
                  <ArrowLeft size={14} /> Back to Sign In
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD SCREEN */}
            {screen === "forgot" && (
              <form onSubmit={handleForgotSend} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <h2 style={{ margin: 0, fontSize: 26 }}>Reset Password</h2>
                <p className="ls-muted" style={{ margin: 0, fontSize: 13.5 }}>
                  Enter your registered email address and we will send you a password reset OTP.
                </p>
                <div>
                  <label className="ls-label">Registered Email</label>
                  <div className="ls-input-icon-wrap">
                    <span className="ls-input-icon"><Mail size={16} /></span>
                    <input
                      type="email"
                      className="ls-input ls-input-with-icon"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" disabled={loading}>
                  {loading ? "Sending OTP..." : "Send Reset OTP"}
                </button>
                <button
                  type="button"
                  onClick={() => { clearMsg(); setScreen("login"); }}
                  className="ls-btn ls-btn-ghost ls-btn-sm"
                >
                  <ArrowLeft size={14} /> Back to Sign In
                </button>
              </form>
            )}

            {/* RESET PASSWORD SCREEN */}
            {screen === "reset" && (
              <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <h2 style={{ margin: 0, fontSize: 26 }}>Create New Password</h2>
                <p className="ls-muted" style={{ margin: 0, fontSize: 13.5 }}>
                  Enter the OTP emailed to <strong>{email}</strong> along with your new password.
                </p>
                <div>
                  <label className="ls-label">6-Digit OTP</label>
                  <input
                    className="ls-input"
                    placeholder="Enter OTP"
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value)}
                  />
                </div>
                <div>
                  <label className="ls-label">New Password</label>
                  <input
                    type="password"
                    className="ls-input"
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" disabled={loading}>
                  {loading ? "Updating..." : "Update Password"}
                </button>
                <button
                  type="button"
                  onClick={() => { clearMsg(); setScreen("login"); }}
                  className="ls-btn ls-btn-ghost ls-btn-sm"
                >
                  <ArrowLeft size={14} /> Back to Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
