import React from "react";
import {
  Bell,
  HeartHandshake,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  PackagePlus,
  Truck,
  Wifi,
  WifiOff,
} from "lucide-react";

const TABS = [
  { id: "overview", label: "Command Center", icon: LayoutDashboard },
  { id: "donor", label: "Donor Portal", icon: PackagePlus },
  { id: "ngo", label: "NGO Rescue Feed", icon: HeartHandshake },
  { id: "volunteer", label: "Volunteer Dispatch", icon: Truck },
  { id: "map", label: "Live Map", icon: MapPin },
];

export default function Navbar({
  activeTab,
  setActiveTab,
  user,
  demoMode,
  wsConnected,
  unreadCount,
  onOpenNotifications,
  onOpenAuth,
  onLogout,
}) {
  return (
    <header className="navbar">
      <div className="brand">
        <div className="brand-icon">
          <HeartHandshake size={22} />
        </div>
        <div>
          <div className="brand-title">FoodBridge</div>
          <div className="brand-sub">AI Surplus Rescue &amp; Redistribution</div>
        </div>
      </div>

      <nav className="nav-tabs" aria-label="Dashboard sections">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="nav-actions">
        <span className={`pill ${demoMode ? "demo" : "live"}`}>
          {wsConnected && !demoMode ? <Wifi size={14} /> : <WifiOff size={14} />}
          {demoMode ? "Demo Mode" : wsConnected ? "Live WS" : "API Connected"}
        </span>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenNotifications}
          aria-label="Open notifications"
        >
          <Bell size={18} />
          {unreadCount > 0 && <span className="badge-count">{unreadCount}</span>}
        </button>

        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span className="pill">
              <strong>{user.role}</strong> &middot; {user.organizationName || user.name}
            </span>
            <button type="button" className="btn btn-outline btn-sm" onClick={onLogout}>
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
            <LogIn size={14} />
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
