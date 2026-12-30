import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children, role }) => {
  const token = localStorage.getItem("token");
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch (_) {
      return null;
    }
  })();

  if (!token || !user) {
    if (role === "admin") return <Navigate to="/admin/login" replace />;
    if (role === "officer") return <Navigate to="/officer/login" replace />;
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "officer") return <Navigate to="/officer" replace />;
    if (user.role === "citizen") return <Navigate to="/citizen" replace />;
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
