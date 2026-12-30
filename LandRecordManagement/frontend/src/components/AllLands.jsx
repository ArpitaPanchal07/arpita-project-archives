import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Search,
  LayoutGrid,
  List,
  Clock,
  Upload,
  X,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import PageHeader from "./ui/PageHeader";
import PropertyCard from "./ui/PropertyCard";
import Pagination from "./Pagination";
import EmptyState from "./ui/EmptyState";
import { SkeletonCardGrid } from "./ui/LoadingSkeleton";
import { useToast } from "./ui/ToastProvider";
import { API_ORIGIN } from "../utils/helpers";

const PAGE_SIZE = 9;

export default function AllLands({
  lands = [],
  externalSearch = "",
  requestMap = {},
  setRequestMap,
  onRequestUpdate,
  loading = false,
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch (_) {
      return {};
    }
  })();
  const token = localStorage.getItem("token");

  const [search, setSearch] = useState(externalSearch);
  const [cityFilter, setCityFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");
  const [page, setPage] = useState(1);

  const [favourites, setFavourites] = useState([]);
  const [selectedLand, setSelectedLand] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || user?.name || "",
    email: user?.email || "",
    contact: user?.contactNo || "",
    address: user?.address || "",
    aadhar: null,
  });

  useEffect(() => {
    if (externalSearch !== undefined) setSearch(externalSearch);
  }, [externalSearch]);

  useEffect(() => {
    const fetchFavs = async () => {
      try {
        const res = await axios.get(`${API_ORIGIN}/api/land/favourites`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFavourites(res.data || []);
      } catch (_) {}
    };
    if (token) fetchFavs();
  }, [token]);

  useEffect(() => {
    setPage(1);
  }, [search, cityFilter, minPrice, maxPrice, sortBy]);

  const cities = useMemo(() => {
    const set = new Set(lands.map((l) => l.location).filter(Boolean));
    return [...set].sort();
  }, [lands]);

  const toggleFavourite = async (land) => {
    const exists = favourites.some((f) => f._id === land._id);
    try {
      if (exists) {
        await axios.delete(`${API_ORIGIN}/api/land/favourite/${land._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFavourites((prev) => prev.filter((f) => f._id !== land._id));
        toast.success("Removed from favourites");
      } else {
        await axios.post(
          `${API_ORIGIN}/api/land/favourite/${land._id}`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setFavourites((prev) => [...prev, land]);
        toast.success("Saved to favourites");
      }
      onRequestUpdate?.();
    } catch (_) {
      toast.error("Error updating favourite");
    }
  };

  const openApplyForm = (land) => {
    setSelectedLand(land);
    setFormData({
      fullName: user?.fullName || user?.name || "",
      email: user?.email || "",
      contact: user?.contactNo || "",
      address: user?.address || "",
      aadhar: null,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^[0-9]{10}$/.test(formData.contact)) {
      toast.error("Mobile number must be exactly 10 digits");
      return;
    }
    if (!formData.address.trim()) {
      toast.error("Address is required");
      return;
    }
    if (!formData.aadhar) {
      toast.error("Please upload Aadhaar document (PDF or image)");
      return;
    }

    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("fullName", formData.fullName);
      form.append("email", formData.email);
      form.append("contact", formData.contact);
      form.append("address", formData.address);
      form.append("aadhar", formData.aadhar, formData.aadhar.name);

      await axios.post(`${API_ORIGIN}/api/ownership/apply/${selectedLand._id}`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setRequestMap?.((prev) => ({ ...prev, [selectedLand._id]: "pending" }));
      setSelectedLand(null);
      toast.success("Ownership request submitted successfully!");
      onRequestUpdate?.();
    } catch (err) {
      const msg = err.response?.data?.message || "Error sending request.";
      if (msg === "Already applied for this land") {
        setRequestMap?.((prev) => ({ ...prev, [selectedLand._id]: "pending" }));
        setSelectedLand(null);
        toast.info(msg);
        onRequestUpdate?.();
      } else {
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = lands.filter((l) => {
      // Backend already restricts citizen list to genuinely available lands.
      // Do NOT hide lands just because the citizen had a previous rejected request —
      // show them clearly with a Re-apply option instead.
      if (l.status === "owned" || l.archived) return false;
      const matchesQ =
        !q ||
        l.location?.toLowerCase().includes(q) ||
        l.area?.toLowerCase().includes(q) ||
        l.landId?.toLowerCase().includes(q) ||
        l.surveyNumber?.toLowerCase().includes(q);
      const matchesCity = !cityFilter || l.location === cityFilter;
      const matchesType = !typeFilter || l.landType === typeFilter;
      const matchesMin = minPrice === "" || Number(l.price) >= Number(minPrice);
      const matchesMax = maxPrice === "" || Number(l.price) <= Number(maxPrice);
      return matchesQ && matchesCity && matchesType && matchesMin && matchesMax;
    });

    if (sortBy === "oldest") {
      return [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }
    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => Number(a.price) - Number(b.price));
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => Number(b.price) - Number(a.price));
    }
    return list;
  }, [lands, requestMap, search, cityFilter, typeFilter, minPrice, maxPrice, sortBy]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setSearch("");
    setCityFilter("");
    setTypeFilter("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("newest");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Property Discovery"
        title="Explore Available Lands"
        subtitle="Browse verified parcels available for ownership application, save favourites, and inspect location maps."
        breadcrumbs={[{ label: "Overview" }, { label: "Explore Lands" }]}
      />

      {/* FILTERS */}
      <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 22 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 12,
            alignItems: "end",
          }}
        >
          <div style={{ gridColumn: "span 2", minWidth: 200 }}>
            <label className="ls-label">Search</label>
            <div className="ls-input-icon-wrap">
              <span className="ls-input-icon"><Search size={15} /></span>
              <input
                className="ls-input ls-input-with-icon"
                placeholder="Search by location, area, or Land ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="ls-label">City</label>
            <select className="ls-select" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
              <option value="">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="ls-label">Land Type</label>
            <select className="ls-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">All Types</option>
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
              <option value="agricultural">Agricultural</option>
              <option value="industrial">Industrial</option>
              <option value="mixed">Mixed Use</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="ls-label">Min Price</label>
            <input type="number" className="ls-input" placeholder="₹0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
          </div>

          <div>
            <label className="ls-label">Max Price</label>
            <input type="number" className="ls-input" placeholder="Any" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          </div>

          <div>
            <label className="ls-label">Sort</label>
            <select className="ls-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="price_asc">Price: Low–High</option>
              <option value="price_desc">Price: High–Low</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--ls-border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "var(--ls-grey)" }}>
            <span><strong style={{ color: "var(--ls-charcoal)" }}>{filtered.length}</strong> available properties</span>
            {(search || cityFilter || minPrice || maxPrice) && (
              <button className="ls-btn ls-btn-ghost ls-btn-sm" onClick={resetFilters}>
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              className="ls-icon-btn"
              style={{
                background: viewMode === "grid" ? "var(--ls-charcoal)" : "#FFFFFF",
                color: viewMode === "grid" ? "#FFFFFF" : "var(--ls-grey)",
                borderColor: viewMode === "grid" ? "var(--ls-charcoal)" : "var(--ls-border)",
              }}
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              className="ls-icon-btn"
              style={{
                background: viewMode === "list" ? "var(--ls-charcoal)" : "#FFFFFF",
                color: viewMode === "list" ? "#FFFFFF" : "var(--ls-grey)",
                borderColor: viewMode === "list" ? "var(--ls-charcoal)" : "var(--ls-border)",
              }}
              onClick={() => setViewMode("list")}
              aria-label="List view"
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* GRID / LIST */}
      {loading ? (
        <SkeletonCardGrid count={6} />
      ) : paged.length === 0 ? (
        <EmptyState
          title="No available lands found"
          description="Try broadening your search filters or check back later for newly listed properties."
          action={
            <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={resetFilters}>
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          <div
            className={viewMode === "grid" ? "ls-grid-props" : ""}
            style={viewMode === "list" ? { display: "flex", flexDirection: "column", gap: 16 } : undefined}
          >
            {paged.map((land) => {
              const isFav = favourites.some((f) => f._id === land._id);
              const reqStatus = requestMap[land._id];

              return (
                <PropertyCard
                  key={land._id}
                  land={land}
                  viewMode={viewMode}
                  isFavourite={isFav}
                  onToggleFavourite={toggleFavourite}
                  onView={(l) => navigate(`/citizen/land/${l._id}`)}
                  footerAction={
                    reqStatus === "pending" || reqStatus === "under_review" ? (
                      <button
                        disabled
                        className="ls-btn ls-btn-sm"
                        style={{
                          flex: 1,
                          background: reqStatus === "under_review" ? "var(--ls-info-bg)" : "var(--ls-warning-bg)",
                          color: reqStatus === "under_review" ? "var(--ls-info)" : "var(--ls-warning)",
                          borderColor: reqStatus === "under_review" ? "var(--ls-info-border)" : "var(--ls-warning-border)",
                        }}
                      >
                        <Clock size={13} /> {reqStatus === "under_review" ? "Under Review" : "Pending"}
                      </button>
                    ) : (
                      <button
                        className="ls-btn ls-btn-sage ls-btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => openApplyForm(land)}
                      >
                        <ShieldCheck size={13} /> {reqStatus === "rejected" ? "Re-apply" : "Apply"}
                      </button>
                    )
                  }
                />
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="ls-card" style={{ marginTop: 24, overflow: "hidden" }}>
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}

      {/* APPLY OWNERSHIP MODAL */}
      {selectedLand && (
        <div className="ls-modal-backdrop" onClick={() => setSelectedLand(null)}>
          <div className="ls-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-header">
              <div>
                <h4 style={{ margin: 0, fontSize: 18 }}>Apply for Ownership</h4>
                <div style={{ fontSize: 12.5, color: "var(--ls-grey)", marginTop: 2 }}>
                  {selectedLand.landId ? `${selectedLand.landId} · ` : ""}
                  {selectedLand.area}, {selectedLand.location}
                </div>
              </div>
              <button className="ls-icon-btn" onClick={() => setSelectedLand(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="ls-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label className="ls-label">Full Name *</label>
                  <input className="ls-input" required value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Email Address *</label>
                  <input type="email" className="ls-input" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">10-Digit Mobile Number *</label>
                  <input
                    className="ls-input"
                    required
                    maxLength={10}
                    placeholder="9876543210"
                    value={formData.contact}
                    onChange={(e) => setFormData({ ...formData, contact: e.target.value.replace(/\D/g, "") })}
                  />
                </div>
                <div>
                  <label className="ls-label">Residential Address *</label>
                  <textarea className="ls-textarea" rows={2} required value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                </div>
                <div>
                  <label className="ls-label">Aadhaar Document (PDF / Image) *</label>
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
                    }}
                  >
                    <Upload size={18} color="#619386" />
                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {formData.aadhar ? formData.aadhar.name : "Upload Aadhaar verification file..."}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      style={{ display: "none" }}
                      onChange={(e) => setFormData({ ...formData, aadhar: e.target.files?.[0] || null })}
                    />
                  </label>
                </div>
              </div>
              <div className="ls-modal-footer">
                <button type="button" className="ls-btn ls-btn-outline" onClick={() => setSelectedLand(null)}>
                  Cancel
                </button>
                <button type="submit" className="ls-btn ls-btn-primary" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
