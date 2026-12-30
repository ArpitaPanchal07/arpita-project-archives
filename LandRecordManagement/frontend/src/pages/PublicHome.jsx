import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  FileCheck2,
  ShieldCheck,
  Award,
  KeyRound,
  Lock,
  History,
  MapPin,
  Search,
  Quote,
  CheckCircle2,
  Users,
} from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import PropertyCard from "../components/ui/PropertyCard";
import RatingStars from "../components/ui/RatingStars";
import { SkeletonCardGrid } from "../components/ui/LoadingSkeleton";
import { API_ORIGIN, formatDate } from "../utils/helpers";

const WORKFLOW_STEPS = [
  {
    num: "01",
    icon: Compass,
    title: "Discover Available Land",
    desc: "Filter verified land parcels by Land ID, city, land type, area, and valuation with embedded Google Maps.",
  },
  {
    num: "02",
    icon: FileCheck2,
    title: "Submit Application",
    desc: "Register new land or submit an ownership claim with validated identity and ownership documents.",
  },
  {
    num: "03",
    icon: ShieldCheck,
    title: "Officer Verification",
    desc: "Assigned land officers review deeds, evaluate competing applicants, and record verification notes.",
  },
  {
    num: "04",
    icon: Award,
    title: "Atomic Title Approval",
    desc: "Concurrency-safe approval ensures a single verified owner per parcel and notifies every applicant.",
  },
  {
    num: "05",
    icon: KeyRound,
    title: "Manage & Transfer",
    desc: "Track your portfolio, open two-way officer inquiries, and execute verified digital transfers.",
  },
];

const SECURITY_PILLARS = [
  {
    icon: ShieldCheck,
    title: "Single-Owner Concurrency Protection",
    desc: "Atomic database locking prevents double allocation even when multiple officers review competing applications simultaneously.",
  },
  {
    icon: Lock,
    title: "Role-Based Access Control",
    desc: "Strict server-side JWT authorization separates Citizen, Officer, and private Admin operations.",
  },
  {
    icon: History,
    title: "Transparent Audit Trail",
    desc: "Every registration review, approval, rejection reason, transfer, and inquiry reply is stored in MongoDB.",
  },
  {
    icon: MapPin,
    title: "Verified Location Context",
    desc: "Interactive Google Maps previews and GPS pin support make inspecting land parcels straightforward.",
  },
];

export default function PublicHome() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [featuredLands, setFeaturedLands] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadingLands, setLoadingLands] = useState(true);
  const [heroSearch, setHeroSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, landsRes, revRes] = await Promise.all([
          axios.get(`${API_ORIGIN}/api/public/stats`),
          axios.get(`${API_ORIGIN}/api/public/lands?limit=6`),
          axios.get(`${API_ORIGIN}/api/reviews/public/featured`),
        ]);
        setStats(statsRes.data);
        setFeaturedLands(landsRes.data || []);
        setReviews(revRes.data || []);
      } catch (_) {
        // Never display fabricated data on error
      } finally {
        setLoadingLands(false);
      }
    };
    load();
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/explore?search=${encodeURIComponent(q)}` : "/explore");
  };

  return (
    <PublicLayout transparentNav>
      {/* ================= HERO BANNER ================= */}
      <section
        style={{
          position: "relative",
          minHeight: "88vh",
          display: "flex",
          alignItems: "center",
          overflow: "hidden",
          background: "#171E24",
          paddingTop: 108,
          paddingBottom: 76,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: "url(/images/hero-estate.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(100deg, rgba(17,23,28,0.92) 0%, rgba(23,30,36,0.82) 52%, rgba(23,30,36,0.48) 100%)",
          }}
        />

        <div className="ls-container" style={{ position: "relative", zIndex: 2 }}>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{ maxWidth: 700 }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 14px",
                borderRadius: 999,
                background: "rgba(97,147,134,0.22)",
                border: "1px solid rgba(137,179,168,0.35)",
                color: "#DCEBE6",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: "0.04em",
                marginBottom: 22,
              }}
            >
              <CheckCircle2 size={14} color="#E8BD08" />
              Digital Land Registry &amp; Property Management Platform
            </div>

            <h1
              style={{
                fontSize: "clamp(36px, 5.2vw, 62px)",
                fontWeight: 800,
                color: "#FFFFFF",
                lineHeight: 1.08,
                margin: "0 0 20px",
                letterSpacing: "-0.03em",
              }}
            >
              Your Land. Your Legacy.{" "}
              <span style={{ color: "#E8BD08" }}>Managed With Confidence.</span>
            </h1>

            <p
              style={{
                fontSize: "clamp(15px, 1.45vw, 17.5px)",
                color: "rgba(255,255,255,0.82)",
                lineHeight: 1.65,
                margin: "0 0 32px",
                maxWidth: 590,
                fontWeight: 400,
              }}
            >
              Discover genuinely available land parcels, register new property records, track officer verification in real time, and resolve inquiries directly on one secure platform.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "#FFFFFF",
                padding: 7,
                borderRadius: 12,
                maxWidth: 580,
                boxShadow: "0 20px 50px rgba(0,0,0,0.28)",
                marginBottom: 24,
              }}
            >
              <Search size={18} color="#586D69" style={{ marginLeft: 12, flexShrink: 0 }} />
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search by Land ID (L101), survey number, city, or area..."
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  fontSize: 14,
                  color: "#171E24",
                  background: "transparent",
                  padding: "9px 6px",
                  minWidth: 0,
                }}
              />
              <button
                type="submit"
                className="ls-btn ls-btn-primary ls-btn-sm"
                style={{ padding: "11px 22px", borderRadius: 9 }}
              >
                Search Lands
              </button>
            </form>

            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <Link to="/explore" className="ls-btn ls-btn-mustard ls-btn-lg">
                Explore Available Lands <ArrowRight size={16} />
              </Link>
              <Link to="/register" className="ls-btn ls-btn-outline-light ls-btn-lg">
                Create Citizen Account
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= LIVE STATISTICS ================= */}
      <section style={{ background: "#FFFFFF", borderBottom: "1px solid var(--ls-border)" }}>
        <div className="ls-container" style={{ padding: "36px 24px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 24,
              textAlign: "center",
            }}
          >
            {[
              { label: "Total Land Records", value: stats ? stats.registeredLands : "—" },
              { label: "Available for Claim", value: stats ? stats.availableLands : "—" },
              { label: "Registered Citizens", value: stats ? stats.verifiedOwners : "—" },
              { label: "Completed Transfers", value: stats ? stats.completedTransfers : "—" },
              { label: "Active Applications", value: stats ? stats.activeRequests : "—" },
            ].map((item, idx) => (
              <div key={idx} style={{ padding: "6px 12px" }}>
                <div
                  style={{
                    fontSize: "clamp(28px, 3vw, 38px)",
                    fontWeight: 800,
                    color: "var(--ls-charcoal)",
                    lineHeight: 1.05,
                    letterSpacing: "-0.03em",
                  }}
                >
                  {item.value}
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "var(--ls-sage-dark)",
                    marginTop: 8,
                  }}
                >
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= EXPLORE AVAILABLE LANDS ================= */}
      <section style={{ padding: "80px 0", background: "var(--ls-surface)" }}>
        <div className="ls-container">
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 16,
              marginBottom: 36,
            }}
          >
            <div>
              <div className="ls-eyebrow" style={{ marginBottom: 10 }}>Available Registry</div>
              <h2 style={{ margin: 0, fontSize: "clamp(26px, 3.2vw, 38px)", fontWeight: 800, letterSpacing: "-0.025em" }}>
                Explore Available Lands
              </h2>
              <p className="ls-muted" style={{ margin: "6px 0 0", fontSize: 14.5 }}>
                Only verified, unallocated land records currently open for ownership applications are shown.
              </p>
            </div>
            <Link to="/explore" className="ls-btn ls-btn-outline">
              Browse All Properties <ArrowRight size={15} />
            </Link>
          </div>

          {loadingLands ? (
            <SkeletonCardGrid count={3} />
          ) : featuredLands.length === 0 ? (
            <div className="ls-card ls-card-pad" style={{ textAlign: "center" }}>
              <h4 style={{ margin: "0 0 6px" }}>No unallocated lands currently listed</h4>
              <p className="ls-muted" style={{ margin: 0, fontSize: 14 }}>
                New verified parcels appear automatically once published to the registry.
              </p>
            </div>
          ) : (
            <div className="ls-grid-props">
              {featuredLands.map((land) => (
                <PropertyCard
                  key={land._id}
                  land={land}
                  onView={(l) => navigate(`/lands/${l._id}`)}
                  footerAction={
                    <button
                      className="ls-btn ls-btn-primary ls-btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => navigate(`/lands/${land._id}`)}
                    >
                      View Details <ArrowRight size={13} />
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section style={{ padding: "80px 0", background: "#FFFFFF", borderTop: "1px solid var(--ls-border)", borderBottom: "1px solid var(--ls-border)" }}>
        <div className="ls-container">
          <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 48px" }}>
            <div className="ls-eyebrow" style={{ marginBottom: 10 }}>Structured Workflow</div>
            <h2 style={{ margin: "0 0 10px", fontSize: "clamp(26px, 3.2vw, 38px)", fontWeight: 800, letterSpacing: "-0.025em" }}>
              How LandSphere Works
            </h2>
            <p className="ls-muted" style={{ margin: 0, fontSize: 15 }}>
              Five transparent stages from land discovery to verified ownership and ongoing inquiry support.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 18,
            }}
          >
            {WORKFLOW_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="ls-card ls-card-hover"
                  style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 10,
                        background: "var(--ls-sage-tint)",
                        color: "var(--ls-sage-dark)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <span style={{ fontSize: 18, fontWeight: 800, color: "var(--ls-grey-pale)" }}>
                      {step.num}
                    </span>
                  </div>
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{step.title}</h4>
                  <p style={{ margin: 0, fontSize: 13.5, color: "var(--ls-grey)", lineHeight: 1.6 }}>
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= ABOUT SPLIT SECTION ================= */}
      <section style={{ padding: "80px 0", background: "var(--ls-surface)" }}>
        <div className="ls-container">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 36, alignItems: "center" }}>
            <div className="ls-card" style={{ overflow: "hidden" }}>
              <img
                src="/images/auth-editorial.jpg"
                alt="Organized residential land parcels"
                style={{ width: "100%", height: 340, objectFit: "cover" }}
              />
            </div>
            <div>
              <div className="ls-eyebrow" style={{ marginBottom: 10 }}>About LandSphere</div>
              <h2 style={{ margin: "0 0 14px", fontSize: "clamp(26px, 3vw, 36px)", fontWeight: 800, letterSpacing: "-0.025em" }}>
                Built for Clarity in Property Administration
              </h2>
              <p className="ls-muted" style={{ fontSize: 15, lineHeight: 1.7, marginBottom: 22 }}>
                LandSphere connects citizens and land officers through a single verifiable registry. Competing claims for the same land parcel are grouped cleanly for officer review, documents are strictly validated, and every applicant receives accurate status updates with reasons.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 24 }}>
                <div className="ls-card ls-card-pad-sm">
                  <Users size={18} color="#619386" style={{ marginBottom: 6 }} />
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Two-Way Support</div>
                  <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2 }}>Tracked citizen–officer inquiry threads</div>
                </div>
                <div className="ls-card ls-card-pad-sm">
                  <CheckCircle2 size={18} color="#619386" style={{ marginBottom: 6 }} />
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Real-Time Status</div>
                  <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2 }}>Instant notifications persisted in MongoDB</div>
                </div>
              </div>
              <Link to="/about" className="ls-btn ls-btn-outline">
                Learn More About Us <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= TRUST & SECURITY SECTION ================= */}
      <section style={{ padding: "80px 0", background: "var(--ls-charcoal)", color: "#FFFFFF" }}>
        <div className="ls-container">
          <div style={{ maxWidth: 640, marginBottom: 44 }}>
            <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 12 }}>
              Trust &amp; Security
            </div>
            <h2 style={{ margin: "0 0 12px", fontSize: "clamp(26px, 3.2vw, 38px)", fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.025em" }}>
              Enterprise Integrity at Every Step
            </h2>
            <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.7)", lineHeight: 1.65 }}>
              Engineered to enforce single ownership per parcel, prevent unauthorized document access, and preserve an accurate history of every transaction.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 20 }}>
            {SECURITY_PILLARS.map((p, idx) => {
              const Icon = p.icon;
              return (
                <div
                  key={idx}
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 14,
                    padding: 24,
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 10,
                      background: "rgba(232,189,8,0.14)",
                      color: "#E8BD08",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 16,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h4 style={{ margin: "0 0 8px", color: "#FFFFFF", fontSize: 16, fontWeight: 700 }}>{p.title}</h4>
                  <p style={{ margin: 0, fontSize: 13.5, color: "rgba(255,255,255,0.68)", lineHeight: 1.6 }}>
                    {p.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= VERIFIED CITIZEN REVIEWS ================= */}
      {reviews.length > 0 && (
        <section style={{ padding: "80px 0", background: "#FFFFFF" }}>
          <div className="ls-container">
            <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 44px" }}>
              <div className="ls-eyebrow" style={{ marginBottom: 10 }}>Verified Feedback</div>
              <h2 style={{ margin: "0 0 10px", fontSize: "clamp(26px, 3vw, 36px)", fontWeight: 800, letterSpacing: "-0.025em" }}>
                Citizen Reviews
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
              {reviews.map((rev) => (
                <div key={rev._id} className="ls-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <RatingStars value={rev.rating} size={15} />
                    <Quote size={17} color="#CBD6D2" />
                  </div>
                  {rev.title && <div style={{ fontWeight: 700, fontSize: 15 }}>{rev.title}</div>}
                  <p style={{ margin: 0, fontSize: 13.5, color: "var(--ls-grey)", lineHeight: 1.6, flex: 1 }}>
                    "{rev.description}"
                  </p>
                  <div style={{ paddingTop: 12, borderTop: "1px solid var(--ls-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{rev.reviewerName}</div>
                      <div style={{ fontSize: 12, color: "var(--ls-sage-dark)" }}>{rev.land?.area || rev.land?.location || "Verified Parcel"}</div>
                    </div>
                    <span style={{ fontSize: 11.5, color: "var(--ls-grey-light)" }}>{formatDate(rev.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= CTA ================= */}
      <section style={{ padding: "68px 0", background: "var(--ls-sage-tint)", borderTop: "1px solid var(--ls-border)" }}>
        <div
          className="ls-container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 24,
          }}
        >
          <div style={{ maxWidth: 580 }}>
            <div className="ls-eyebrow" style={{ marginBottom: 8 }}>Get Started</div>
            <h2 style={{ margin: "0 0 8px", fontSize: "clamp(24px, 3vw, 34px)", fontWeight: 800, letterSpacing: "-0.025em" }}>
              Ready to register or claim your property?
            </h2>
            <p className="ls-muted" style={{ margin: 0, fontSize: 14.5 }}>
              Create your citizen account or send an inquiry directly to our land administration officers.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link to="/register" className="ls-btn ls-btn-primary ls-btn-lg">
              Create Free Account <ArrowRight size={16} />
            </Link>
            <Link to="/contact" className="ls-btn ls-btn-outline ls-btn-lg">
              Submit an Inquiry
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
