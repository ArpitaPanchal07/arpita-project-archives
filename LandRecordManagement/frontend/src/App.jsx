import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastProvider } from "./components/ui/ToastProvider.jsx";

// PUBLIC WEBSITE
import PublicHome from "./pages/PublicHome.jsx";
import PublicExplore from "./pages/PublicExplore.jsx";
import { AboutPage, HowItWorksPage, ContactPage } from "./pages/PublicInfoPages.jsx";

// AUTH
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";

// ADMIN (STRICTLY SEPARATED)
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AddOfficer from "./pages/AddOfficer.jsx";

// OFFICER
import OfficerDashboard from "./pages/OfficerDashboard.jsx";
import OfficerRequests from "./pages/OfficerRequests.jsx";

// CITIZEN
import CitizenDashboard from "./pages/Dashboard.jsx";
import AddLand from "./pages/AddLand.jsx";
import LandList from "./pages/LandList.jsx";
import ApplyTransfer from "./pages/ApplyTransfer.jsx";
import MyTransfers from "./pages/MyTransfers.jsx";
import LandDetails from "./pages/LandDetails.jsx";
import MyRequests from "./pages/MyRequests.jsx";

// PROTECTED ROUTE
import ProtectedRoute from "./components/ProtectedRoute.jsx";

function App() {
  return (
    <ToastProvider>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Routes>
          {/* ================= PUBLIC WEBSITE ================= */}
          <Route path="/" element={<PublicHome />} />
          <Route path="/explore" element={<PublicExplore />} />
          <Route path="/lands/:id" element={<LandDetails />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/contact" element={<ContactPage />} />

          {/* ================= AUTH (CITIZEN / OFFICER) ================= */}
          <Route path="/login" element={<Login defaultRole="citizen" />} />
          <Route path="/register" element={<Register />} />
          <Route path="/officer/login" element={<Login defaultRole="officer" />} />

          {/* ================= ADMIN (PRIVATE SEPARATE CONSOLE) ================= */}
          <Route path="/admin/login" element={<Login defaultRole="admin" />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-officer"
            element={
              <ProtectedRoute role="admin">
                <AddOfficer />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-land"
            element={
              <ProtectedRoute role="admin">
                <AddLand />
              </ProtectedRoute>
            }
          />

          {/* ================= OFFICER ================= */}
          <Route
            path="/officer"
            element={
              <ProtectedRoute role="officer">
                <OfficerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/add-land"
            element={
              <ProtectedRoute role="officer">
                <AddLand />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/requests"
            element={
              <ProtectedRoute role="officer">
                <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "28px 0" }}>
                  <div className="ls-container">
                    <OfficerRequests mode="ownership" />
                  </div>
                </div>
              </ProtectedRoute>
            }
          />

          {/* ================= CITIZEN ================= */}
          <Route
            path="/citizen"
            element={
              <ProtectedRoute role="citizen">
                <CitizenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/add-land"
            element={
              <ProtectedRoute role="citizen">
                <AddLand />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/lands"
            element={
              <ProtectedRoute role="citizen">
                <LandList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/land/:id"
            element={
              <ProtectedRoute role="citizen">
                <LandDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/my-requests"
            element={
              <ProtectedRoute role="citizen">
                <div style={{ minHeight: "100vh", background: "var(--ls-surface)", padding: "28px 0" }}>
                  <div className="ls-container">
                    <MyRequests />
                  </div>
                </div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/my-transfers"
            element={
              <ProtectedRoute role="citizen">
                <MyTransfers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/apply-transfer"
            element={
              <ProtectedRoute role="citizen">
                <ApplyTransfer />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/apply-transfer/:landId"
            element={
              <ProtectedRoute role="citizen">
                <ApplyTransfer />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
