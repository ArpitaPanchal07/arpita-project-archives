import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, ArrowRight } from "lucide-react";
import BrandLogo from "./ui/BrandLogo";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/explore", label: "Explore Lands" },
  { to: "/about", label: "About" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/contact", label: "Contact" },
];

export default function PublicLayout({ children, transparentNav = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch (_) {
      return null;
    }
  })();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const solid = !transparentNav || scrolled;

  const dashboardPath =
    user?.role === "citizen"
      ? "/citizen"
      : user?.role === "officer"
      ? "/officer"
      : null;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--ls-surface)" }}>
      {/* NAVBAR */}
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
          height: 74,
          transition: "all 0.25s var(--ls-ease)",
          background: solid ? "rgba(255, 255, 255, 0.97)" : "rgba(23, 30, 36, 0.22)",
          backdropFilter: "blur(14px)",
          borderBottom: solid ? "1px solid var(--ls-border)" : "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div
          className="ls-container"
          style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
          }}
        >
          <Link to="/">
            <BrandLogo variant={solid ? "dark" : "light"} />
          </Link>

          <nav className="ls-desktop-only" style={{ alignItems: "center", gap: 30 }}>
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  style={{
                    fontSize: 13.5,
                    fontWeight: active ? 700 : 500,
                    color: solid
                      ? active
                        ? "var(--ls-charcoal)"
                        : "var(--ls-grey)"
                      : active
                      ? "#E8BD08"
                      : "rgba(255,255,255,0.9)",
                    position: "relative",
                    padding: "6px 0",
                    transition: "color 0.2s",
                  }}
                >
                  {item.label}
                  {active && (
                    <span
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: 2,
                        background: "#E8BD08",
                        borderRadius: 2,
                      }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ls-desktop-only" style={{ alignItems: "center", gap: 10 }}>
            {dashboardPath ? (
              <button
                className={`ls-btn ls-btn-sm ${solid ? "ls-btn-primary" : "ls-btn-mustard"}`}
                onClick={() => navigate(dashboardPath)}
              >
                Open Portal <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`ls-btn ls-btn-sm ${
                    solid ? "ls-btn-ghost" : "ls-btn-outline-light"
                  }`}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className={`ls-btn ls-btn-sm ${
                    solid ? "ls-btn-primary" : "ls-btn-mustard"
                  }`}
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            className="ls-mobile-only"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle menu"
            style={{
              background: solid ? "var(--ls-surface)" : "rgba(255,255,255,0.14)",
              border: `1px solid ${solid ? "var(--ls-border)" : "rgba(255,255,255,0.3)"}`,
              color: solid ? "var(--ls-charcoal)" : "#FFFFFF",
              width: 40,
              height: 40,
              borderRadius: 10,
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            style={{
              position: "absolute",
              top: 74,
              left: 0,
              right: 0,
              background: "#FFFFFF",
              borderBottom: "1px solid var(--ls-border)",
              boxShadow: "var(--ls-shadow-lg)",
              padding: "16px 20px 24px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                style={{
                  padding: "11px 12px",
                  borderRadius: 10,
                  fontSize: 14.5,
                  fontWeight: location.pathname === item.to ? 700 : 500,
                  color: "var(--ls-charcoal)",
                  background: location.pathname === item.to ? "var(--ls-sage-tint)" : "transparent",
                }}
              >
                {item.label}
              </Link>
            ))}
            <div style={{ display: "flex", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--ls-border)" }}>
              {dashboardPath ? (
                <button
                  className="ls-btn ls-btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => navigate(dashboardPath)}
                >
                  Open Portal
                </button>
              ) : (
                <>
                  <Link to="/login" className="ls-btn ls-btn-outline" style={{ flex: 1 }}>
                    Login
                  </Link>
                  <Link to="/register" className="ls-btn ls-btn-primary" style={{ flex: 1 }}>
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* BODY */}
      <main style={{ flex: 1, paddingTop: transparentNav ? 0 : 74 }}>{children}</main>

      {/* FOOTER (zero fake contact info; zero admin links) */}
      <footer style={{ background: "var(--ls-charcoal)", color: "rgba(255,255,255,0.78)", paddingTop: 60 }}>
        <div className="ls-container">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 40,
              paddingBottom: 44,
              borderBottom: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div>
              <BrandLogo variant="light" />
              <p style={{ marginTop: 16, fontSize: 13.5, lineHeight: 1.7, color: "rgba(255,255,255,0.62)", maxWidth: 300 }}>
                A modern digital land registry platform built for transparent ownership records, structured verification, and traceable transfers.
              </p>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#E8BD08", marginBottom: 16 }}>
                Platform
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13.5 }}>
                <Link to="/">Home</Link>
                <Link to="/explore">Explore Lands</Link>
                <Link to="/how-it-works">How It Works</Link>
                <Link to="/about">About LandSphere</Link>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#E8BD08", marginBottom: 16 }}>
                Portals
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13.5 }}>
                <Link to="/login">Citizen Login</Link>
                <Link to="/register">Create Citizen Account</Link>
                <Link to="/officer/login">Officer Portal</Link>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#E8BD08", marginBottom: 16 }}>
                Support &amp; Inquiries
              </div>
              <p style={{ fontSize: 13.5, color: "rgba(255,255,255,0.65)", lineHeight: 1.65, margin: "0 0 16px" }}>
                Have a question about a land registration, document verification, or ownership transfer? Submit an official inquiry directly to our officer desk.
              </p>
              <Link to="/contact" className="ls-btn ls-btn-mustard ls-btn-sm">
                Submit an Inquiry <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div
            style={{
              padding: "20px 0",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
              fontSize: 12.5,
              color: "rgba(255,255,255,0.48)",
            }}
          >
            <span>© {new Date().getFullYear()} LandSphere Land Record Management System.</span>
            <Link to="/contact" style={{ color: "rgba(255,255,255,0.72)", fontWeight: 500 }}>
              Contact / Inquiry Form
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
