import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Heart, Trash2 } from "lucide-react";
import PageHeader from "./ui/PageHeader";
import PropertyCard from "./ui/PropertyCard";
import EmptyState from "./ui/EmptyState";
import { SkeletonCardGrid } from "./ui/LoadingSkeleton";
import { useToast } from "./ui/ToastProvider";
import { API_ORIGIN } from "../utils/helpers";

export default function Favourites({ onChanged }) {
  const navigate = useNavigate();
  const toast = useToast();
  const token = localStorage.getItem("token");

  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFavs = async () => {
    try {
      const res = await axios.get(`${API_ORIGIN}/api/land/favourites`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFavourites(res.data || []);
    } catch (_) {
      setFavourites([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadFavs();
  }, [token]);

  const removeFavourite = async (land) => {
    try {
      await axios.delete(`${API_ORIGIN}/api/land/favourite/${land._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFavourites((prev) => prev.filter((f) => f._id !== land._id));
      toast.success(`Removed ${land.area || land.location} from favourites.`);
      onChanged?.();
    } catch (_) {
      toast.error("Failed to remove favourite.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Saved Collection"
        title="Favourite Properties"
        subtitle="Quickly revisit and compare the land parcels you have bookmarked."
        breadcrumbs={[{ label: "Overview" }, { label: "Favourites" }]}
      />

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : favourites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved favourites yet"
          description="Explore available land parcels and tap the heart icon to save them here."
        />
      ) : (
        <div className="ls-grid-props">
          {favourites.map((land) => (
            <PropertyCard
              key={land._id}
              land={land}
              isFavourite
              onToggleFavourite={removeFavourite}
              onView={(l) => navigate(`/citizen/land/${l._id}`)}
              footerAction={
                <button
                  className="ls-btn ls-btn-danger ls-btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => removeFavourite(land)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
