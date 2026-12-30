import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Compass,
  Landmark,
  FileText,
  ArrowLeftRight,
  Heart,
  PlusCircle,
  ClipboardCheck,
  MessageSquare,
  User,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import PortalLayout from "../components/ui/PortalLayout";
import Overview from "../components/Overview";
import AllLands from "../components/AllLands";
import MyLands from "../components/MyLands";
import Favourites from "../components/Favourites";
import MyRequests from "./MyRequests";
import MyTransfers from "./MyTransfers";
import AddLand from "./AddLand";
import MyRegistrations from "./MyRegistrations";
import MyInquiries from "./MyInquiries";
import MyProfile from "./MyProfile";
import { API_ORIGIN, formatDate, relativeTime } from "../utils/helpers";

const buildRequestMap = (requests) => {
  const map = {};
  [...requests]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .forEach((r) => {
      if (r.land?._id) map[r.land._id] = r.status;
    });
  return map;
};

const normRegStatus = (land) => {
  if (land.registrationStatus) return land.registrationStatus;
  if (land.status === "owned") return "approved";
  if (land.status === "rejected") return "rejected";
  if (land.status === "under_review") return "under_review";
  return "pending";
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [lands, setLands] = useState([]);
  const [myLands, setMyLands] = useState([]);
  const [myRegs, setMyRegs] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [sentTransfers, setSentTransfers] = useState([]);
  const [receivedTransfers, setReceivedTransfers] = useState([]);
  const [requestMap, setRequestMap] = useState({});
  const [inquiryCount, setInquiryCount] = useState(0);
  const [landsLoaded, setLandsLoaded] = useState(false);
  const [apiErrors, setApiErrors] = useState([]);

  const [globalSearch, setGlobalSearch] = useState("");
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem("activeTab");
    if (saved) {
      localStorage.removeItem("activeTab");
      return saved;
    }
    return "overview";
  });

  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(true);
  const tokenRef = useRef(null);

  const fetchNotifications = useCallback(async (token) => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_ORIGIN}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const list = (res.data.notifications || []).map((n) => ({
        id: n._id,
        category: n.category,
        type: n.type,
        title: n.title,
        message: n.message,
        linkTab: n.linkTab,
        linkId: n.linkId,
        time: relativeTime(n.createdAt),
        date: formatDate(n.createdAt),
        read: n.read,
      }));
      setNotifications(list);
    } catch (_) {
      // keep existing notifications if refresh fails
    } finally {
      setNotifLoading(false);
    }
  }, []);

  const fetchAll = useCallback(async (token) => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const errs = [];

    const results = await Promise.allSettled([
      axios.get(`${API_ORIGIN}/api/land`, { headers }),
      axios.get(`${API_ORIGIN}/api/land/my-lands`, { headers }),
      axios.get(`${API_ORIGIN}/api/land/my-registrations`, { headers }),
      axios.get(`${API_ORIGIN}/api/land/favourites`, { headers }),
      axios.get(`${API_ORIGIN}/api/ownership/my`, { headers }),
      axios.get(`${API_ORIGIN}/api/transfer/my`, { headers }),
      axios.get(`${API_ORIGIN}/api/transfer/received`, { headers }),
      axios.get(`${API_ORIGIN}/api/inquiries/my`, { headers }),
    ]);

    const [landsR, myLandsR, regR, favR, reqR, sentR, recR, inqR] = results;

    if (landsR.status === "fulfilled") {
      setLands(landsR.value.data || []);
    } else {
      // Check if auth expired
      if (landsR.reason?.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("role");
        navigate("/login");
        return;
      }
      errs.push("Explore Lands");
    }

    if (myLandsR.status === "fulfilled") setMyLands(myLandsR.value.data || []);
    else errs.push("My Lands");

    if (regR.status === "fulfilled") {
      setMyRegs(
        (regR.value.data || []).map((l) => ({
          ...l,
          registrationStatus: normRegStatus(l),
        }))
      );
    } else {
      errs.push("My Registered Lands");
    }

    if (favR.status === "fulfilled") setFavourites(favR.value.data || []);
    else errs.push("Favourites");

    if (reqR.status === "fulfilled") {
      const requests = reqR.value.data || [];
      setAllRequests(requests);
      setRequestMap(buildRequestMap(requests));
    } else {
      errs.push("My Requests");
    }

    if (sentR.status === "fulfilled") setSentTransfers(sentR.value.data || []);
    if (recR.status === "fulfilled") setReceivedTransfers(recR.value.data || []);
    if (inqR.status === "fulfilled") setInquiryCount((inqR.value.data || []).length);

    setApiErrors(errs);
    setLandsLoaded(true);
  }, [navigate]);

  useEffect(() => {
    const data = (() => {
      try {
        return JSON.parse(localStorage.getItem("user") || "null");
      } catch (_) {
        return null;
      }
    })();
    const token = localStorage.getItem("token");
    if (!token || !data) {
      navigate("/login");
      return;
    }
    setUser(data);
    tokenRef.current = token;
    fetchAll(token);
    fetchNotifications(token);

    const interval = setInterval(() => {
      const tkn = localStorage.getItem("token");
      if (!tkn) return;
      fetchAll(tkn);
      fetchNotifications(tkn);
    }, 15000);

    return () => clearInterval(interval);
  }, [navigate, fetchAll, fetchNotifications]);

  const handleMarkRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await axios.put(`${API_ORIGIN}/api/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${tokenRef.current}` },
      });
    } catch (_) {}
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await axios.put(`${API_ORIGIN}/api/notifications/read-all`, {}, {
        headers: { Authorization: `Bearer ${tokenRef.current}` },
      });
    } catch (_) {}
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    localStorage.removeItem("activeTab");
    navigate("/");
  };

  const handleGlobalSearch = (val) => {
    setGlobalSearch(val);
    if (val.trim() && activeTab === "overview") setActiveTab("all");
  };

  const pendingReqCount = allRequests.filter((r) => ["pending", "under_review"].includes(r.status)).length;
  const pendingRegCount = myRegs.filter((r) => ["pending", "under_review"].includes(normRegStatus(r))).length;
  const pendingTrCount = [...sentTransfers, ...receivedTransfers].filter((t) => t.status === "pending").length;

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "all", label: "Explore Lands", icon: Compass },
    { id: "mylands", label: "My Lands", icon: Landmark, badge: myLands.length },
    { id: "add-land", label: "Register New Land", icon: PlusCircle },
    { id: "registrations", label: "My Registered Lands", icon: ClipboardCheck, badge: pendingRegCount },
    { id: "requests", label: "My Requests", icon: FileText, badge: pendingReqCount },
    { id: "transfers", label: "My Transfers", icon: ArrowLeftRight, badge: pendingTrCount },
    { id: "inquiries", label: "My Inquiries", icon: MessageSquare, badge: inquiryCount },
    { id: "favourites", label: "Favourites", icon: Heart },
    { id: "profile", label: "My Profile", icon: User },
  ];

  const refreshAll = useCallback(() => {
    const tkn = localStorage.getItem("token");
    if (!tkn) return;
    fetchAll(tkn);
    fetchNotifications(tkn);
  }, [fetchAll, fetchNotifications]);

  return (
    <PortalLayout
      portalLabel="Citizen Portal"
      navItems={navItems}
      activeId={activeTab}
      onSelectNav={setActiveTab}
      user={user}
      onLogout={handleLogout}
      onOpenProfile={() => setActiveTab("profile")}
      searchValue={globalSearch}
      onSearchChange={handleGlobalSearch}
      searchPlaceholder="Search lands by ID, city, or area..."
      notifications={notifications}
      notifLoading={notifLoading}
      onMarkNotifRead={handleMarkRead}
      onMarkAllNotifRead={handleMarkAllRead}
      onSelectNotification={(n) => n.linkTab && setActiveTab(n.linkTab)}
    >
      {apiErrors.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            padding: "12px 16px",
            borderRadius: 10,
            background: "var(--ls-danger-bg)",
            border: "1px solid var(--ls-danger-border)",
            color: "var(--ls-danger)",
            fontSize: 13.5,
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={17} />
            <span>Unable to load: <strong>{apiErrors.join(", ")}</strong>. Please ensure the backend server is running.</span>
          </div>
          <button className="ls-btn ls-btn-outline ls-btn-sm" onClick={refreshAll}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {activeTab === "overview" && (
        <Overview
          user={user}
          lands={lands}
          myLands={myLands}
          favourites={favourites}
          allRequests={allRequests}
          sentTransfers={sentTransfers}
          receivedTransfers={receivedTransfers}
          setActiveTab={setActiveTab}
          loading={!landsLoaded}
        />
      )}

      {activeTab === "all" && (
        <AllLands
          lands={lands}
          externalSearch={globalSearch}
          requestMap={requestMap}
          setRequestMap={setRequestMap}
          onRequestUpdate={refreshAll}
          loading={!landsLoaded}
        />
      )}

      {activeTab === "mylands" && <MyLands myLands={myLands} user={user} loading={!landsLoaded} />}

      {activeTab === "add-land" && (
        <AddLand
          embedded
          onSuccess={() => {
            refreshAll();
            setActiveTab("registrations");
          }}
        />
      )}

      {activeTab === "registrations" && (
        <MyRegistrations
          registrations={myRegs}
          onRefresh={refreshAll}
          onNewRegistration={() => setActiveTab("add-land")}
        />
      )}

      {activeTab === "requests" && <MyRequests allRequests={allRequests} />}

      {activeTab === "transfers" && (
        <MyTransfers embedded onNavigateApply={() => navigate("/citizen/apply-transfer")} />
      )}

      {activeTab === "inquiries" && <MyInquiries />}

      {activeTab === "favourites" && <Favourites onChanged={refreshAll} />}

      {activeTab === "profile" && <MyProfile onBack={() => setActiveTab("overview")} />}
    </PortalLayout>
  );
}
