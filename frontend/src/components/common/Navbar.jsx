import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bell, HeartHandshake, LogOut, Menu, Wifi, WifiOff, X } from "lucide-react";
import { getDashboardPathForRole, useAuth } from "../../context/AuthContext";
import { notificationApi } from "../../services/api";
import { connectRescueSocket } from "../../services/websocket";
import NotificationDrawer from "./NotificationDrawer";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      return undefined;
    }

    notificationApi
      .list()
      .then(setNotifications)
      .catch(() => {});

    const disconnect = connectRescueSocket({
      onStatusChange: setWsConnected,
      onNotification: (notif) => {
        setNotifications((prev) => [notif, ...prev]);
      },
    });
    return disconnect;
  }, [isAuthenticated]);

  const handleMarkRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await notificationApi.markRead(id);
    } catch {
      // keep optimistic update
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navLinkClass = ({ isActive }) =>
    `block px-3 py-2.5 rounded-lg text-sm font-medium transition ${
      isActive
        ? "bg-emerald-50 text-[#166534] font-semibold"
        : "text-slate-600 hover:text-[#166534] hover:bg-slate-100"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#166534] text-white grid place-items-center shadow-sm">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <span className="text-[22px] tracking-tight font-extrabold text-[#153f30]">FoodBridge</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" className={navLinkClass} end>
              Home
            </NavLink>
            <NavLink to="/map" className={navLinkClass}>
              Food map
            </NavLink>
            <NavLink to="/impact" className={navLinkClass}>
              Our impact
            </NavLink>
            {isAuthenticated && (
              <NavLink to={getDashboardPathForRole(user.role)} className={navLinkClass}>
                My dashboard
              </NavLink>
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <span
                  className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                    wsConnected
                      ? "bg-emerald-50 text-[#166534] border-emerald-200"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {wsConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                  {wsConnected ? "Live alerts" : "Alerts offline"}
                </span>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="relative p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
                  aria-label="Open notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F59E0B] text-white text-[10px] font-bold grid place-items-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <div className="truncate max-w-[150px] text-xs px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-medium">
                  <span className="font-bold text-[#166534]">{user.role}</span> &middot;{" "}
                  {user.organizationName || user.name}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/login");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-3 rounded-full text-sm font-semibold bg-[#166534] text-white hover:bg-[#14532d] shadow-sm"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <NavLink to="/" className={navLinkClass} onClick={() => setMobileOpen(false)} end>
              Home
            </NavLink>
            <NavLink to="/map" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Food map
            </NavLink>
            <NavLink to="/impact" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Our impact
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink
                  to={getDashboardPathForRole(user.role)}
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  My dashboard ({user.role})
                </NavLink>
                <button
                  type="button"
                  className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium"
                  onClick={() => {
                    setMobileOpen(false);
                    setDrawerOpen(true);
                  }}
                >
                  <Bell size={16} /> Notifications ({unreadCount} unread)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate("/login");
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg border border-slate-200 text-sm font-semibold"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-[#166534] text-white text-sm font-semibold"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <NotificationDrawer
        open={drawerOpen}
        notifications={notifications}
        onClose={() => setDrawerOpen(false)}
        onMarkRead={handleMarkRead}
      />
    </>
  );
}
