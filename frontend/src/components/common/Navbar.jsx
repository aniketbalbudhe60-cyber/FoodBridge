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
    `px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive
        ? "bg-emerald-50 text-[#166534] font-semibold"
        : "text-slate-600 hover:text-[#166534] hover:bg-slate-100"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#166534] text-white grid place-items-center shadow-sm">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-lg text-[#1E293B] leading-none">
                FoodBridge
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Surplus Food Redistribution
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" className={navLinkClass} end>
              Home
            </NavLink>
            <NavLink to="/map" className={navLinkClass}>
              Live Map
            </NavLink>
            <NavLink to="/impact" className={navLinkClass}>
              Impact Analytics
            </NavLink>
            {isAuthenticated && (
              <NavLink to={getDashboardPathForRole(user.role)} className={navLinkClass}>
                My Dashboard
              </NavLink>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                    wsConnected
                      ? "bg-emerald-50 text-[#166534] border-emerald-200"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {wsConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                  {wsConnected ? "Live Alerts" : "Connected"}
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

                <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-medium">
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
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#166534] text-white hover:bg-[#14532d] shadow-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <NavLink to="/" className={navLinkClass} onClick={() => setMobileOpen(false)} end>
              Home
            </NavLink>
            <NavLink to="/map" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Live Map
            </NavLink>
            <NavLink to="/impact" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Impact Analytics
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink
                  to={getDashboardPathForRole(user.role)}
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  My Dashboard ({user.role})
                </NavLink>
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
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-[#166534] text-white text-sm font-semibold"
                >
                  Register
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
