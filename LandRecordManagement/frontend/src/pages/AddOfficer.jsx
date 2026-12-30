import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN } from "../utils/helpers";

export default function AddOfficer() {
  const navigate = useNavigate();
  const toast = useToast();
  const token = localStorage.getItem("token");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.error("Provide name, valid email, and password (min 6 chars).");
      return;
    }
    setLoading(true);
    try {
      await axios.post(
        `${API_ORIGIN}/api/auth/add-officer`,
        { name: name.trim(), email: email.trim().toLowerCase(), password },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Officer account created successfully.");
      navigate("/admin");
    } catch (err) {
      toast.error(err.response?.data?.msg || "Error creating officer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "36px 0" }}>
      <div className="ls-container" style={{ maxWidth: 560 }}>
        <button className="ls-btn ls-btn-outline ls-btn-sm" style={{ marginBottom: 20 }} onClick={() => navigate("/admin")}>
          <ArrowLeft size={14} /> Back to Admin Console
        </button>

        <PageHeader eyebrow="Admin Enterprise" title="Add Land Officer" subtitle="Provision a new officer account with verification privileges." />

        <form onSubmit={handleSubmit} className="ls-card ls-card-pad" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label className="ls-label">Full Name *</label>
            <input className="ls-input" required placeholder="Officer full name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="ls-label">Email Address *</label>
            <input type="email" className="ls-input" required placeholder="officer@landsphere.gov.in" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="ls-label">Password *</label>
            <input type="password" className="ls-input" required minLength={6} placeholder="Minimum 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="ls-btn ls-btn-primary ls-btn-lg" disabled={loading}>
            <UserPlus size={16} /> {loading ? "Creating..." : "Create Officer Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
