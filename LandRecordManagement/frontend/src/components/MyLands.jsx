import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Search, ArrowLeftRight, Clock, MapPin, Landmark } from "lucide-react";
import PageHeader from "./ui/PageHeader";
import PropertyCard from "./ui/PropertyCard";
import EmptyState from "./ui/EmptyState";
import { SkeletonCardGrid } from "./ui/LoadingSkeleton";
import MapSection from "./ui/MapSection";
import { API_ORIGIN } from "../utils/helpers";

export default function MyLands({ myLands: propLands, loading = false }) {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [lands, setLands] = useState(propLands || []);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [pendingTransfers, setPendingTransfers] = useState({});
  const [mapLand, setMapLand] = useState(null);

  useEffect(() => {
    if (propLands) setLands(propLands);
  }, [propLands]);

  useEffect(() => {
    const load = async () => {
      try {
        const [landRes, trRes] = await Promise.all([
          axios.get(`${API_ORIGIN}/api/land/my-lands`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_ORIGIN}/api/transfer/my`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        setLands(landRes.data || []);
        const map = {};
        (trRes.data || []).forEach((t) => {
          if (t.landId?._id && t.status === "pending") map[t.landId._id] = true;
        });
        setPendingTransfers(map);
      } catch (_) {}
    };
    if (token) load();
  }, [token]);

  const cities = useMemo(() => [...new Set(lands.map((l) => l.location).filter(Boolean))].sort(), [lands]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lands.filter((l) => {
      const mQ =
        !q ||
        l.location?.toLowerCase().includes(q) ||
        l.area?.toLowerCase().includes(q) ||
        l.landId?.toLowerCase().includes(q);
      const mC = !cityFilter || l.location === cityFilter;
      return mQ && mC;
    });
  }, [lands, search, cityFilter]);

  return (
    <div>
      <PageHeader
        eyebrow="Property Portfolio"
        title="My Registered Lands"
        subtitle="Manage properties registered under your ownership, inspect Google Maps locations, and initiate digital transfers."
        breadcrumbs={[{ label: "Overview" }, { label: "My Lands" }]}
        actions={
          <button className="ls-btn ls-btn-mustard" onClick={() => navigate("/citizen/apply-transfer")}>
            <ArrowLeftRight size={15} /> Apply Transfer
          </button>
        }
      />

      <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 22, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div className="ls-input-icon-wrap" style={{ flex: 1, minWidth: 220 }}>
          <span className="ls-input-icon"><Search size={15} /></span>
          <input
            className="ls-input ls-input-with-icon"
            placeholder="Search by Land ID, location, or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="ls-select" style={{ width: 190 }} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title={lands.length === 0 ? "No registered lands yet" : "No matching properties"}
          description={
            lands.length === 0
              ? "Once an officer approves your ownership request, the registered land will appear in your portfolio."
              : "Try clearing your search or city filter."
          }
        />
      ) : (
        <div className="ls-grid-props">
          {filtered.map((land) => {
            const isPendingTransfer = Boolean(pendingTransfers[land._id]);
            return (
              <div key={land._id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <PropertyCard
                  land={land}
                  showStatus
                  onView={(l) => navigate(`/citizen/land/${l._id}`)}
                  footerAction={
                    isPendingTransfer ? (
                      <button
                        disabled
                        className="ls-btn ls-btn-sm"
                        style={{
                          flex: 1,
                          background: "var(--ls-warning-bg)",
                          color: "var(--ls-warning)",
                          borderColor: "var(--ls-warning-border)",
                        }}
                      >
                        <Clock size={13} /> Transfer Pending
                      </button>
                    ) : (
                      <button
                        className="ls-btn ls-btn-mustard ls-btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => navigate(`/citizen/apply-transfer/${land._id}`)}
                      >
                        <ArrowLeftRight size={13} /> Transfer
                      </button>
                    )
                  }
                />
                <button
                  className="ls-btn ls-btn-ghost ls-btn-sm"
                  style={{ justifyContent: "center", border: "1px dashed var(--ls-border-strong)" }}
                  onClick={() => setMapLand(land)}
                >
                  <MapPin size={13} color="#619386" /> Quick Map Preview
                </button>
              </div>
            );
          })}
        </div>
      )}

      {mapLand && (
        <div className="ls-modal-backdrop" onClick={() => setMapLand(null)}>
          <div className="ls-modal ls-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="ls-modal-body" style={{ padding: 0 }}>
              <MapSection land={mapLand} height={420} />
            </div>
            <div className="ls-modal-footer">
              <button className="ls-btn ls-btn-outline" onClick={() => setMapLand(null)}>Close</button>
              <button className="ls-btn ls-btn-primary" onClick={() => navigate(`/citizen/land/${mapLand._id}`)}>
                Full Property Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
