import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { Edit3, Trash2, MessageSquare, CheckCircle2, AlertCircle } from "lucide-react";
import RatingStars from "./RatingStars";
import ConfirmationModal from "./ConfirmationModal";
import { API_ORIGIN, formatDate } from "../../utils/helpers";
import { useToast } from "./ToastProvider";

export default function ReviewSection({ landId }) {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, average: 0, distribution: [] });
  const [userReview, setUserReview] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const token = localStorage.getItem("token");
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch (_) {
      return null;
    }
  })();

  const isCitizen = Boolean(token && user?.role === "citizen");

  const fetchReviews = useCallback(async () => {
    if (!landId) return;
    try {
      const res = await axios.get(`${API_ORIGIN}/api/reviews/land/${landId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setReviews(res.data.reviews || []);
      setStats(
        res.data.stats || {
          total: 0,
          average: 0,
          distribution: [5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0, percentage: 0 })),
        }
      );
      setUserReview(res.data.userReview || null);
    } catch (_) {
      // ignore load error
    } finally {
      setLoading(false);
    }
  }, [landId, token]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const startEdit = () => {
    if (!userReview) return;
    setRating(userReview.rating);
    setTitle(userReview.title || "");
    setDescription(userReview.description || "");
    setFormError("");
    setEditing(true);
  };

  const resetForm = () => {
    setRating(0);
    setTitle("");
    setDescription("");
    setFormError("");
    setEditing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (rating < 1 || rating > 5) {
      setFormError("Please select a star rating from 1 to 5.");
      return;
    }
    if (!description.trim()) {
      setFormError("Please share your review description.");
      return;
    }

    setSubmitting(true);
    try {
      if (editing && userReview) {
        await axios.put(
          `${API_ORIGIN}/api/reviews/${userReview._id}`,
          { rating, title, description },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Your review has been updated.");
      } else {
        await axios.post(
          `${API_ORIGIN}/api/reviews/land/${landId}`,
          { rating, title, description },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Thank you! Your review has been published.");
      }
      resetForm();
      await fetchReviews();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save review.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axios.delete(`${API_ORIGIN}/api/reviews/${deleteTarget}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Review deleted.");
      setDeleteTarget(null);
      resetForm();
      await fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete review.");
    }
  };

  const dist = stats.distribution?.length
    ? stats.distribution
    : [5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0, percentage: 0 }));

  return (
    <div className="ls-card ls-card-pad" style={{ marginTop: 28 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div>
          <div className="ls-eyebrow" style={{ marginBottom: 4 }}>Community Feedback</div>
          <h3 style={{ margin: 0, fontSize: 22 }}>Reviews &amp; Ratings</h3>
        </div>
        <span style={{ fontSize: 13, color: "var(--ls-grey)", fontWeight: 600 }}>
          {stats.total} {stats.total === 1 ? "verified review" : "verified reviews"}
        </span>
      </div>

      {/* SUMMARY & DISTRIBUTION */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(180px, 230px) 1fr",
          gap: 28,
          padding: 22,
          borderRadius: 14,
          background: "var(--ls-surface)",
          border: "1px solid var(--ls-border)",
          marginBottom: 26,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            borderRight: "1px solid var(--ls-border)",
            paddingRight: 20,
          }}
        >
          <div
            style={{
              fontFamily: "var(--ls-font-display)",
              fontSize: 48,
              fontWeight: 700,
              lineHeight: 1,
              color: "var(--ls-charcoal)",
            }}
          >
            {stats.total > 0 ? stats.average.toFixed(1) : "0.0"}
          </div>
          <div style={{ margin: "10px 0 6px" }}>
            <RatingStars value={stats.average} size={18} />
          </div>
          <div style={{ fontSize: 12.5, color: "var(--ls-grey)" }}>
            Based on {stats.total} {stats.total === 1 ? "review" : "reviews"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 9 }}>
          {dist.map((row) => (
            <div key={row.star} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ls-charcoal)", width: 46 }}>
                {row.star} star{row.star > 1 ? "s" : ""}
              </span>
              <div
                style={{
                  flex: 1,
                  height: 9,
                  borderRadius: 999,
                  background: "var(--ls-border)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${row.percentage}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: row.star >= 4 ? "#E8BD08" : row.star === 3 ? "#619386" : "#586D69",
                    transition: "width 0.5s var(--ls-ease)",
                  }}
                />
              </div>
              <span style={{ fontSize: 12, color: "var(--ls-grey)", width: 72, textAlign: "right" }}>
                {row.percentage}% ({row.count})
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* WRITE / EDIT REVIEW FORM */}
      {isCitizen && (!userReview || editing) && (
        <form
          onSubmit={handleSubmit}
          style={{
            padding: 22,
            borderRadius: 14,
            border: "1px solid var(--ls-sage-light)",
            background: "var(--ls-sage-tint)",
            marginBottom: 26,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 14, color: "var(--ls-charcoal)" }}>
            {editing ? "Edit Your Review" : "Share Your Review"}
          </div>

          {formError && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                borderRadius: 10,
                background: "var(--ls-danger-bg)",
                color: "var(--ls-danger)",
                border: "1px solid var(--ls-danger-border)",
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              <AlertCircle size={15} /> {formError}
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <label className="ls-label">Your Rating *</label>
            <RatingStars value={rating} onChange={setRating} interactive allowClear size={26} />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="ls-label">Review Title</label>
            <input
              type="text"
              className="ls-input"
              placeholder="Summarize your experience with this property"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label className="ls-label">Review Description *</label>
            <textarea
              className="ls-textarea"
              rows={3}
              placeholder="Share details about the location, surroundings, documentation clarity, or overall impression..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1500}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button type="submit" className="ls-btn ls-btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : editing ? "Save Changes" : "Submit Review"}
            </button>
            {editing && (
              <button type="button" className="ls-btn ls-btn-outline" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {isCitizen && userReview && !editing && (
        <div
          style={{
            padding: 18,
            borderRadius: 12,
            background: "var(--ls-sage-tint)",
            border: "1px solid var(--ls-sage-light)",
            marginBottom: 24,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <CheckCircle2 size={16} color="var(--ls-sage-dark)" />
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ls-charcoal)" }}>
                Your Review
              </span>
              <RatingStars value={userReview.rating} size={14} />
            </div>
            {userReview.title && (
              <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ls-charcoal)" }}>
                {userReview.title}
              </div>
            )}
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--ls-grey)" }}>
              {userReview.description}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={startEdit}>
              <Edit3 size={13} /> Edit
            </button>
            <button
              className="ls-btn ls-btn-danger ls-btn-sm"
              onClick={() => setDeleteTarget(userReview._id)}
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </div>
      )}

      {!isCitizen && !user && (
        <div
          style={{
            padding: "14px 18px",
            borderRadius: 10,
            background: "var(--ls-surface)",
            border: "1px solid var(--ls-border)",
            fontSize: 13,
            color: "var(--ls-grey)",
            marginBottom: 22,
          }}
        >
          Sign in as a verified citizen to submit a review for this property.
        </div>
      )}

      {/* REVIEW LIST */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="ls-skeleton" style={{ height: 84 }} />
          <div className="ls-skeleton" style={{ height: 84 }} />
        </div>
      ) : reviews.length === 0 ? (
        <div
          style={{
            padding: "36px 20px",
            textAlign: "center",
            border: "1px dashed var(--ls-border-strong)",
            borderRadius: 12,
            color: "var(--ls-grey)",
          }}
        >
          <MessageSquare size={26} style={{ color: "var(--ls-grey-light)", marginBottom: 8 }} />
          <div style={{ fontWeight: 600, color: "var(--ls-charcoal)", fontSize: 14.5 }}>
            No reviews yet
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 13 }}>
            Be the first verified citizen to share your feedback on this land record.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {reviews.map((rev) => (
            <div
              key={rev._id}
              style={{
                padding: 18,
                borderRadius: 12,
                border: "1px solid var(--ls-border)",
                background: "#FFFFFF",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "var(--ls-charcoal)",
                      color: "#FFFFFF",
                      fontSize: 13,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {(rev.reviewerName || "C")[0].toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ls-charcoal)" }}>
                      {rev.reviewerName}
                      {rev.isOwner && (
                        <span
                          style={{
                            marginLeft: 8,
                            fontSize: 10.5,
                            fontWeight: 700,
                            background: "var(--ls-sage-tint)",
                            color: "var(--ls-sage-dark)",
                            padding: "2px 7px",
                            borderRadius: 999,
                          }}
                        >
                          You
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--ls-grey-light)" }}>
                      {formatDate(rev.createdAt)}
                      {rev.updatedAt && rev.updatedAt !== rev.createdAt ? " (edited)" : ""}
                    </div>
                  </div>
                </div>

                <RatingStars value={rev.rating} size={15} />
              </div>

              {rev.title && (
                <div style={{ fontWeight: 700, fontSize: 14.5, color: "var(--ls-charcoal)", marginBottom: 4 }}>
                  {rev.title}
                </div>
              )}
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ls-grey)", lineHeight: 1.65 }}>
                {rev.description}
              </p>
            </div>
          ))}
        </div>
      )}

      <ConfirmationModal
        open={Boolean(deleteTarget)}
        title="Delete Review"
        message="Are you sure you want to permanently remove your review? This action cannot be undone."
        confirmLabel="Delete Review"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
