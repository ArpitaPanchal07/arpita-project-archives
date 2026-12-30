import OwnershipRequest from "../models/OwnershipRequest.js";
import Land from "../models/Land.js";
import User from "../models/User.js";
import Transfer from "../models/Transfer.js";
import Review from "../models/Review.js";
import Inquiry from "../models/Inquiry.js";
import { normalizeRegistrationStatus } from "../utils/landFilters.js";

export const adminPanel = (req, res) => {
  res.json({ message: "Admin Panel Working" });
};

const buildMonthlySeries = (docs, monthsBack = 6) => {
  const now = new Date();
  const buckets = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    buckets.push({ key, label, count: 0 });
  }
  const map = new Map(buckets.map((b) => [b.key, b]));
  docs.forEach((doc) => {
    const dt = doc.createdAt ? new Date(doc.createdAt) : null;
    if (!dt) return;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = map.get(key);
    if (bucket) bucket.count += 1;
  });
  return {
    labels: buckets.map((b) => b.label),
    data: buckets.map((b) => b.count),
  };
};

export const getRequestStats = async (req, res) => {
  try {
    const all = await OwnershipRequest.find().select("status createdAt").lean();
    const pending = all.filter((r) => r.status === "pending" || r.status === "under_review").length;
    const approved = all.filter((r) => r.status === "approved").length;
    const rejected = all.filter((r) => r.status === "rejected").length;
    const monthly = buildMonthlySeries(all, 6);

    res.json({
      weeklyData: monthly.data,
      labels: monthly.labels,
      statusData: { pending, approved, rejected },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const getAnalytics = async (req, res) => {
  try {
    const [lands, requests, transfers, users, reviews, inquiries] = await Promise.all([
      Land.find().select("status registrationStatus archived addedBy location price createdAt").lean(),
      OwnershipRequest.find().select("status createdAt reviewedBy").lean(),
      Transfer.find().select("status createdAt").lean(),
      User.find().select("role name fullName email createdAt").lean(),
      Review.find().select("rating status createdAt").lean(),
      Inquiry.find().select("status assignedOfficer createdAt").lean(),
    ]);

    const citizens = users.filter((u) => u.role === "citizen").length;
    const officersList = users.filter((u) => u.role === "officer");
    const officers = officersList.length;

    const availableLands = lands.filter(
      (l) => !l.archived && l.status === "pending" && (!l.registrationStatus || l.registrationStatus === "approved")
    ).length;
    const allocatedLands = lands.filter((l) => !l.archived && l.status === "owned").length;
    const archivedLands = lands.filter((l) => l.archived === true).length;

    const citizenRegs = lands.filter((l) => l.addedBy === "citizen" && !l.archived);
    const regStatus = {
      pending: citizenRegs.filter((l) => normalizeRegistrationStatus(l) === "pending").length,
      underReview: citizenRegs.filter((l) => normalizeRegistrationStatus(l) === "under_review").length,
      approved: citizenRegs.filter((l) => normalizeRegistrationStatus(l) === "approved").length,
      rejected: citizenRegs.filter((l) => normalizeRegistrationStatus(l) === "rejected").length,
    };

    const reqStatus = {
      pending: requests.filter((r) => r.status === "pending").length,
      underReview: requests.filter((r) => r.status === "under_review").length,
      approved: requests.filter((r) => r.status === "approved").length,
      rejected: requests.filter((r) => r.status === "rejected").length,
    };

    const transferStatus = {
      pending: transfers.filter((t) => t.status === "pending").length,
      approved: transfers.filter((t) => t.status === "approved").length,
      rejected: transfers.filter((t) => t.status === "rejected").length,
    };

    const inquiryStatus = {
      total: inquiries.length,
      pending: inquiries.filter((i) => ["new", "assigned", "in_progress", "awaiting_citizen_response"].includes(i.status)).length,
      resolved: inquiries.filter((i) => ["resolved", "closed"].includes(i.status)).length,
    };

    const officerActivity = officersList.map((o) => ({
      _id: o._id,
      name: o.fullName || o.name,
      email: o.email,
      assignedInquiries: inquiries.filter((i) => String(i.assignedOfficer) === String(o._id)).length,
      openInquiries: inquiries.filter(
        (i) =>
          String(i.assignedOfficer) === String(o._id) &&
          !["resolved", "closed"].includes(i.status)
      ).length,
      reviewedRequests: requests.filter((r) => String(r.reviewedBy) === String(o._id)).length,
    }));

    const cityCounts = {};
    lands.forEach((l) => {
      if (l.location) cityCounts[l.location] = (cityCounts[l.location] || 0) + 1;
    });

    res.json({
      totals: {
        lands: lands.length,
        availableLands,
        allocatedLands,
        archivedLands,
        citizens,
        officers,
        registrations: citizenRegs.length,
        pendingRegistrations: regStatus.pending + regStatus.underReview,
        approvedRegistrations: regStatus.approved,
        rejectedRegistrations: regStatus.rejected,
        requests: requests.length,
        pendingRequests: reqStatus.pending + reqStatus.underReview,
        approvedRequests: reqStatus.approved,
        rejectedRequests: reqStatus.rejected,
        transfers: transfers.length,
        completedTransfers: transferStatus.approved,
        pendingTransfers: transferStatus.pending,
        totalInquiries: inquiryStatus.total,
        pendingInquiries: inquiryStatus.pending,
        resolvedInquiries: inquiryStatus.resolved,
        totalReviews: reviews.length,
        flaggedReviews: reviews.filter((r) => r.status === "flagged").length,
      },
      statusBreakdown: {
        registrations: regStatus,
        requests: reqStatus,
        transfers: transferStatus,
        inquiries: inquiryStatus,
      },
      officerActivity,
      trends: {
        lands: buildMonthlySeries(lands, 6),
        requests: buildMonthlySeries(requests, 6),
        transfers: buildMonthlySeries(transfers, 6),
        inquiries: buildMonthlySeries(inquiries, 6),
      },
      cityDistribution: Object.entries(cityCounts)
        .map(([city, count]) => ({ city, count }))
        .sort((a, b) => b.count - a.count),
    });
  } catch (err) {
    console.error("Analytics error:", err);
    res.status(500).json({ message: "Error computing analytics" });
  }
};
