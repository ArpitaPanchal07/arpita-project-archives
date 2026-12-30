import React, { useState, useEffect } from "react";
import axios from "axios";
import { Edit3, Save, X, ArrowLeft, Mail, Phone, MapPin, ShieldCheck } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import { useToast } from "../components/ui/ToastProvider";
import { API_ORIGIN } from "../utils/helpers";

export default function MyProfile({ onBack }) {
  const toast = useToast();
  const token = localStorage.getItem("token");

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    contactNo: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_ORIGIN}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProfile(res.data);
        setForm({
          fullName: res.data.fullName || "",
          contactNo: res.data.contactNo || "",
          address: res.data.address || "",
          city: res.data.city || "",
          state: res.data.state || "",
          pincode: res.data.pincode || "",
        });
      } catch (_) {}
      finally {
        setLoading(false);
      }
    };
    if (token) load();
  }, [token]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName || !form.contactNo || !form.address || !form.city || !form.state || !form.pincode) {
      toast.error("Please fill in all profile fields.");
      return;
    }
    if (!/^[0-9]{10}$/.test(form.contactNo)) {
      toast.error("Contact number must be 10 digits.");
      return;
    }
    if (!/^[0-9]{6}$/.test(form.pincode)) {
      toast.error("Pincode must be 6 digits.");
      return;
    }
    setSaving(true);
    try {
      const res = await axios.put(`${API_ORIGIN}/api/users/update`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(res.data);
      setEditMode(false);
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(err.response?.data?.msg || "Error updating profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm({
      fullName: profile?.fullName || "",
      contactNo: profile?.contactNo || "",
      address: profile?.address || "",
      city: profile?.city || "",
      state: profile?.state || "",
      pincode: profile?.pincode || "",
    });
    setEditMode(false);
  };

  if (loading) {
    return (
      <div className="ls-card ls-card-pad">
        <div className="ls-skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  const initials = (profile?.fullName || profile?.name || "U")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div>
      <PageHeader
        eyebrow="Account Settings"
        title="My Profile"
        subtitle="Manage your personal information, contact details, and residential address."
        actions={
          onBack && (
            <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={onBack}>
              <ArrowLeft size={14} /> Back
            </button>
          )
        }
      />

      <div style={{ display: "grid", gridTemplateColumns: "minmax(250px, 310px) 1fr", gap: 22, alignItems: "start" }}>
        {/* Left Identity Card */}
        <div className="ls-card ls-card-pad" style={{ textAlign: "center" }}>
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: "50%",
              background: "var(--ls-charcoal)",
              color: "#E8BD08",
              fontFamily: "var(--ls-font-display)",
              fontSize: 32,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
            }}
          >
            {initials}
          </div>
          <h4 style={{ margin: "0 0 4px", fontSize: 18 }}>{profile?.fullName || profile?.name}</h4>
          <p className="ls-muted ls-small" style={{ margin: "0 0 14px" }}>{profile?.email}</p>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 14px",
              borderRadius: 999,
              background: "var(--ls-sage-tint)",
              color: "var(--ls-sage-dark)",
              fontSize: 12,
              fontWeight: 700,
              textTransform: "capitalize",
            }}
          >
            <ShieldCheck size={14} /> {profile?.role || "Citizen"}
          </span>

          <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--ls-border)", display: "flex", flexDirection: "column", gap: 10, textAlign: "left", fontSize: 13, color: "var(--ls-grey)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Mail size={14} color="#619386" /> {profile?.email}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Phone size={14} color="#619386" /> {profile?.contactNo || "Not set"}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><MapPin size={14} color="#619386" /> {profile?.city ? `${profile.city}, ${profile.state}` : "Location not set"}</span>
          </div>
        </div>

        {/* Right Form Card */}
        <form onSubmit={handleSave} className="ls-card ls-card-pad">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22, flexWrap: "wrap", gap: 10 }}>
            <h4 style={{ margin: 0, fontSize: 17 }}>Personal &amp; Address Details</h4>
            {!editMode ? (
              <button type="button" className="ls-btn ls-btn-primary ls-btn-sm" onClick={() => setEditMode(true)}>
                <Edit3 size={14} /> Edit Profile
              </button>
            ) : (
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="ls-btn ls-btn-outline ls-btn-sm" onClick={handleCancel}>
                  <X size={14} /> Cancel
                </button>
                <button type="submit" className="ls-btn ls-btn-sage ls-btn-sm" disabled={saving}>
                  <Save size={14} /> {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div>
              <label className="ls-label">Full Name</label>
              <input className="ls-input" disabled={!editMode} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Enter full name" />
            </div>
            <div>
              <label className="ls-label">Email Address</label>
              <input className="ls-input" disabled value={profile?.email || ""} />
            </div>
            <div>
              <label className="ls-label">Contact Number</label>
              <input className="ls-input" disabled={!editMode} maxLength={10} value={form.contactNo} onChange={(e) => setForm({ ...form, contactNo: e.target.value.replace(/\D/g, "") })} placeholder="10-digit mobile number" />
            </div>
            <div>
              <label className="ls-label">City</label>
              <input className="ls-input" disabled={!editMode} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" />
            </div>
            <div>
              <label className="ls-label">State</label>
              <input className="ls-input" disabled={!editMode} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State" />
            </div>
            <div>
              <label className="ls-label">Pincode</label>
              <input className="ls-input" disabled={!editMode} maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, "") })} placeholder="6-digit pincode" />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="ls-label">Street Address</label>
              <textarea className="ls-textarea" rows={3} disabled={!editMode} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Complete residential address" />
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
