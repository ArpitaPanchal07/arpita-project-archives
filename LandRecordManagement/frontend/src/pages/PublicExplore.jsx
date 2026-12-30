import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Search, LayoutGrid, List, SlidersHorizontal, ArrowRight, RotateCcw } from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import PropertyCard from "../components/ui/PropertyCard";
import { SkeletonCardGrid } from "../components/ui/LoadingSkeleton";
import EmptyState from "../components/ui/EmptyState";
import Pagination from "../components/Pagination";
import { API_ORIGIN } from "../utils/helpers";

const PAGE_SIZE = 9;

export default function PublicExplore() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [lands, setLands] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [search, setSearch] = useState(params.get("search") || "");
  const [city, setCity] = useState("all");
  const [landType, setLandType] = useState("all");
  const [area, setArea] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const loadCities = async () => {
      try {
        const res = await axios.get(`${API_ORIGIN}/api/public/cities`);
        setCities(res.data || []);
      } catch (_) {}
    };
    loadCities();
  }, []);

  useEffect(() => {
    const loadLands = async () => {
      setLoading(true);
      setFetchError("");
      try {
        const query = new URLSearchParams();
        if (search.trim()) query.set("search", search.trim());
        if (city !== "all") query.set("city", city);
        if (landType !== "all") query.set("landType", landType);
        if (area.trim()) query.set("area", area.trim());
        if (minPrice !== "") query.set("minPrice", minPrice);
        if (maxPrice !== "") query.set("maxPrice", maxPrice);
        if (sort) query.set("sort", sort);
        const res = await axios.get(`${API_ORIGIN}/api/public/lands?${query.toString()}`);
        setLands(res.data || []);
        setPage(1);
      } catch (err) {
        setLands([]);
        setFetchError(err.response?.data?.message || "Unable to connect to the registry server. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(loadLands, 200);
    return () => clearTimeout(timer);
  }, [search, city, landType, area, minPrice, maxPrice, sort]);

  const totalPages = Math.ceil(lands.length / PAGE_SIZE);
  const pagedLands = useMemo(
    () => lands.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [lands, page]
  );

  const resetFilters = () => {
    setSearch("");
    setCity("all");
    setLandType("all");
    setArea("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
  };

  return (
    <PublicLayout>
      <section style={{ background: "var(--ls-charcoal)", color: "#FFFFFF", padding: "50px 0 44px" }}>
        <div className="ls-container">
          <div className="ls-eyebrow ls-eyebrow-light" style={{ marginBottom: 10 }}>
            Live Availability
          </div>
          <h1 style={{ margin: "0 0 10px", fontSize: "clamp(28px, 3.8vw, 42px)", fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.025em" }}>
            Explore Available Lands
          </h1>
          <p style={{ margin: 0, color: "rgba(255,255,255,0.72)", fontSize: 15, maxWidth: 620 }}>
            Every record listed here is genuinely unallocated and verified in MongoDB. Once approved for an owner, parcels are automatically removed.
          </p>
        </div>
      </section>

      <section style={{ padding: "36px 0 72px" }}>
        <div className="ls-container">
          {/* FILTER BAR */}
          <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 26 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
                gap: 12,
                alignItems: "end",
              }}
            >
              <div style={{ gridColumn: "span 2", minWidth: 210 }}>
                <label className="ls-label">Search Land ID / Location / Survey No</label>
                <div className="ls-input-icon-wrap">
                  <span className="ls-input-icon"><Search size={16} /></span>
                  <input
                    className="ls-input ls-input-with-icon"
                    placeholder="e.g. L101, Ahmedabad, Vastral..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="ls-label">City</label>
                <select className="ls-select" value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="all">All Cities</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="ls-label">Land Type</label>
                <select className="ls-select" value={landType} onChange={(e) => setLandType(e.target.value)}>
                  <option value="all">All Types</option>
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="agricultural">Agricultural</option>
                  <option value="industrial">Industrial</option>
                  <option value="mixed">Mixed Use</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="ls-label">Area / Locality</label>
                <input className="ls-input" placeholder="e.g. Navrangpura" value={area} onChange={(e) => setArea(e.target.value)} />
              </div>

              <div>
                <label className="ls-label">Min Price (₹)</label>
                <input type="number" className="ls-input" placeholder="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
              </div>

              <div>
                <label className="ls-label">Max Price (₹)</label>
                <input type="number" className="ls-input" placeholder="Any" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
              </div>

              <div>
                <label className="ls-label">Sort By</label>
                <select className="ls-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
                marginTop: 14,
                paddingTop: 14,
                borderTop: "1px solid var(--ls-border)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "var(--ls-grey)" }}>
                <SlidersHorizontal size={14} color="#619386" />
                <span>
                  <strong style={{ color: "var(--ls-charcoal)" }}>{lands.length}</strong> available properties
                </span>
                {(search || city !== "all" || landType !== "all" || area || minPrice || maxPrice) && (
                  <button className="ls-btn ls-btn-ghost ls-btn-sm" onClick={resetFilters}>
                    <RotateCcw size={13} /> Clear Filters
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

          {loading ? (
            <SkeletonCardGrid count={6} />
          ) : fetchError ? (
            <EmptyState
              title="Unable to load available lands"
              description={fetchError}
              action={
                <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={() => setSort((s) => s)}>
                  Retry
                </button>
              }
            />
          ) : pagedLands.length === 0 ? (
            <EmptyState
              title="No matching available lands found"
              description="Try clearing filters or broadening your search query."
              action={
                <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={resetFilters}>
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div
                className={viewMode === "grid" ? "ls-grid-props" : ""}
                style={
                  viewMode === "list"
                    ? { display: "flex", flexDirection: "column", gap: 16 }
                    : undefined
                }
              >
                {pagedLands.map((land) => (
                  <PropertyCard
                    key={land._id}
                    land={land}
                    viewMode={viewMode}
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

              {totalPages > 1 && (
                <div className="ls-card" style={{ marginTop: 26, overflow: "hidden" }}>
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    totalItems={lands.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
