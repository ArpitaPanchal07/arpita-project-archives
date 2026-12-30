import React, { useState, useRef, useEffect } from "react";
import {
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  LogOut,
  User as UserIcon,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import NotificationCenter from "./NotificationCenter";

export default function PortalLayout({
  portalLabel = "Citizen Portal",
  isAdmin = false,
  navItems = [],
  activeId,
  onSelectNav,
  user,
  onLogout,
  onOpenProfile,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search lands, IDs, locations...",
  notifications = [],
  notifLoading = false,
  onMarkNotifRead,
  onMarkAllNotifRead,
  onSelectNotification,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const initials = (user?.fullName || user?.name || user?.email || "U")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="ls-portal">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(17,23,28,0.5)",
            zIndex: 1100,
          }}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`ls-sidebar ${isAdmin ? "admin-theme" : ""} ${
          collapsed ? "collapsed" : ""
        } ${mobileOpen ? "mobile-open" : ""}`}
      >
        <div className="ls-sidebar-brand">
          <BrandLogo variant="light" compact={collapsed} size="sm" />
          <button
            className="ls-mobile-only"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            style={{
              background: "transparent",
              border: "none",
              color: "#FFFFFF",
              cursor: "pointer",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {!collapsed && (
          <div style={{ padding: "14px 18px 4px" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: isAdmin ? "#E8BD08" : "#89B3A8",
                padding: "4px 10px",
                borderRadius: 999,
                background: isAdmin
                  ? "rgba(232,189,8,0.12)"
                  : "rgba(97,147,134,0.16)",
              }}
            >
              {isAdmin && <ShieldCheck size={12} />}
              {portalLabel}
            </div>
          </div>
        )}

        <nav className="ls-sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.onClick) item.onClick();
                  else onSelectNav?.(item.id);
                  setMobileOpen(false);
                }}
                title={collapsed ? item.label : undefined}
                className={`ls-nav-item ${isAdmin ? "ls-admin-nav" : ""} ${
                  active ? "active" : ""
                }`}
                style={{
                  justifyContent: collapsed ? "center" : "flex-start",
                  padding: collapsed ? "12px 0" : "11px 14px",
                }}
              >
                {Icon && <Icon size={18} style={{ flexShrink: 0 }} />}
                {!collapsed && <span style={{ flex: 1 }}>{item.label}</span>}
                {!collapsed && item.badge > 0 && (
                  <span className="ls-nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div
          style={{
            padding: "12px",
            borderTop: "1px solid rgba(255,255,255,0.07)",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <button
            onClick={() => setCollapsed((p) => !p)}
            className="ls-nav-item ls-desktop-only"
            style={{ justifyContent: collapsed ? "center" : "flex-start" }}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            {!collapsed && <span>Collapse</span>}
          </button>

          <button
            onClick={onLogout}
            className="ls-nav-item"
            style={{
              justifyContent: collapsed ? "center" : "flex-start",
              color: "#E89A9A",
            }}
          >
            <LogOut size={18} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className={`ls-portal-main ${collapsed ? "collapsed" : ""}`}>
        {/* TOPBAR */}
        <header className="ls-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 0 }}>
            <button
              className="ls-icon-btn ls-mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            {onSearchChange !== undefined && (
              <div
                className="ls-input-icon-wrap ls-desktop-only"
                style={{ width: "100%", maxWidth: 380 }}
              >
                <span className="ls-input-icon">
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  className="ls-input ls-input-with-icon"
                  style={{ height: 40, background: "var(--ls-surface)", borderColor: "var(--ls-border)" }}
                  placeholder={searchPlaceholder}
                  value={searchValue || ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                />
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <NotificationCenter
              notifications={notifications}
              loading={notifLoading}
              onMarkRead={onMarkNotifRead}
              onMarkAllRead={onMarkAllNotifRead}
              onSelectNotification={onSelectNotification}
            />

            <div ref={profileRef} style={{ position: "relative" }}>
              <button
                onClick={() => setProfileOpen((p) => !p)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "5px 10px 5px 6px",
                  borderRadius: 999,
                  border: "1px solid var(--ls-border)",
                  background: "#FFFFFF",
                  cursor: "pointer",
                  transition: "var(--ls-transition)",
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: isAdmin ? "#171E24" : "#619386",
                    color: isAdmin ? "#E8BD08" : "#FFFFFF",
                    fontWeight: 700,
                    fontSize: 12.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {initials}
                </div>
                <div className="ls-desktop-only" style={{ flexDirection: "column", alignItems: "flex-start", lineHeight: 1.15 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ls-charcoal)" }}>
                    {user?.name || "Account"}
                  </span>
                  <span style={{ fontSize: 11, color: "var(--ls-grey)", textTransform: "capitalize" }}>
                    {user?.role || "member"}
                  </span>
                </div>
                <ChevronDown size={14} color="#586D69" />
              </button>

              {profileOpen && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "calc(100% + 8px)",
                    width: 230,
                    background: "#FFFFFF",
                    borderRadius: 14,
                    border: "1px solid var(--ls-border)",
                    boxShadow: "var(--ls-shadow-lg)",
                    overflow: "hidden",
                    zIndex: 1400,
                    animation: "lsDropIn 0.16s var(--ls-ease)",
                  }}
                >
                  <div
                    style={{
                      padding: "14px 16px",
                      borderBottom: "1px solid var(--ls-border)",
                      background: "var(--ls-surface)",
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ls-charcoal)" }}>
                      {user?.fullName || user?.name || "User"}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--ls-grey)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {user?.email || ""}
                    </div>
                  </div>
                  <div style={{ padding: 6 }}>
                    {onOpenProfile && (
                      <button
                        onClick={() => {
                          onOpenProfile();
                          setProfileOpen(false);
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "9px 12px",
                          borderRadius: 8,
                          border: "none",
                          background: "transparent",
                          color: "var(--ls-charcoal)",
                          fontSize: 13,
                          fontWeight: 500,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <UserIcon size={15} color="#619386" /> My Profile
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        onLogout?.();
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "9px 12px",
                        borderRadius: 8,
                        border: "none",
                        background: "transparent",
                        color: "var(--ls-danger)",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE BODY */}
        <main className="ls-portal-content ls-animate-in">{children}</main>
      </div>
    </div>
  );
}
