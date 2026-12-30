import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, FileText, Eye } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import DocumentViewer from "../components/ui/DocumentViewer";
import { API_ORIGIN, formatINR } from "../utils/helpers";

export default function LandList() {
  const navigate = useNavigate();
  const [lands, setLands] = useState([]);
  const [search, setSearch] = useState("");
  const [doc, setDoc] = useState({ open: false, filename: "", title: "" });
  const token = localStorage.getItem("token");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_ORIGIN}/api/land`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLands(res.data || []);
      } catch (_) {}
    };
    if (token) load();
  }, [token]);

  const filtered = lands.filter((l) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      l.location?.toLowerCase().includes(q) ||
      l.area?.toLowerCase().includes(q) ||
      l.landId?.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "30px 0" }}>
      <div className="ls-container">
        <button className="ls-btn ls-btn-outline ls-btn-sm" style={{ marginBottom: 18 }} onClick={() => navigate("/citizen")}>
          <ArrowLeft size={14} /> Back to Portal
        </button>

        <PageHeader eyebrow="Directory" title="Land Records" subtitle="Browse available land parcels in the registry." />

        <div className="ls-card ls-card-pad-sm" style={{ marginBottom: 20 }}>
          <div className="ls-input-icon-wrap">
            <span className="ls-input-icon"><Search size={15} /></span>
            <input className="ls-input ls-input-with-icon" placeholder="Search by location, area, or Land ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="ls-card" style={{ overflow: "hidden" }}>
          <div className="ls-table-wrap">
            <table className="ls-table">
              <thead>
                <tr>
                  <th>Land ID</th>
                  <th>Location</th>
                  <th>Area</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((land) => (
                  <tr key={land._id}>
                    <td style={{ fontWeight: 700 }}>{land.landId || "—"}</td>
                    <td>{land.location}</td>
                    <td>{land.area}</td>
                    <td>{formatINR(land.price)}</td>
                    <td><StatusBadge status={land.status === "pending" ? "available" : land.status} /></td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        {land.document && (
                          <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={() => setDoc({ open: true, filename: land.document, title: land.landId || land.location })}>
                            <FileText size={13} /> Doc
                          </button>
                        )}
                        <button className="ls-btn ls-btn-primary ls-btn-sm" onClick={() => navigate(`/citizen/land/${land._id}`)}>
                          <Eye size={13} /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <DocumentViewer open={doc.open} filename={doc.filename} title={doc.title} onClose={() => setDoc({ open: false, filename: "", title: "" })} />
      </div>
    </div>
  );
}
