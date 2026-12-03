import React from "react";
import { NavLink } from "react-router-dom";
import {
  BarChart3,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Truck,
  Users,
  Utensils,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Navbar from "./Navbar";
import SafetyDisclaimerBanner from "./SafetyDisclaimerBanner";

const ROLE_LINKS = {
  DONOR: [{ to: "/dashboard/donor", label: "Donor Workspace", icon: Utensils }],
  NGO: [{ to: "/dashboard/ngo", label: "NGO Operations", icon: HeartHandshake }],
  VOLUNTEER: [{ to: "/dashboard/volunteer", label: "Delivery Tasks", icon: Truck }],
  RECEIVER: [{ to: "/dashboard/receiver", label: "Food Distributions", icon: Users }],
  ADMIN: [
    { to: "/dashboard/admin", label: "Admin Control", icon: ShieldCheck },
    { to: "/dashboard/donor", label: "Donor View", icon: Utensils },
    { to: "/dashboard/ngo", label: "NGO View", icon: HeartHandshake },
    { to: "/dashboard/volunteer", label: "Volunteer View", icon: Truck },
  ],
};

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user } = useAuth();
  const roleNav = ROLE_LINKS[user?.role] || [
    { to: "/", label: "Overview", icon: LayoutDashboard },
  ];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? "bg-[#166534] text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-5 sticky top-22">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
                Workspace
              </div>
              <div className="space-y-1">
                {roleNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} className={linkClass}>
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
                <NavLink to="/map" className={linkClass}>
                  <MapPin className="w-4 h-4" />
                  <span>Rescue Map</span>
                </NavLink>
                <NavLink to="/impact" className={linkClass}>
                  <BarChart3 className="w-4 h-4" />
                  <span>Impact Analytics</span>
                </NavLink>
              </div>
            </div>

            {user && (
              <div className="pt-4 border-t border-slate-200 px-2 text-xs text-slate-600 space-y-1">
                <div className="font-semibold text-[#1E293B] truncate">
                  {user.organizationName || user.name}
                </div>
                <div className="truncate">{user.email}</div>
                <div className="inline-flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#166534] font-semibold">
                  Status: {user.approvalStatus || "APPROVED"}
                </div>
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 min-w-0 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#1E293B]">{title}</h1>
              {subtitle && <p className="text-sm text-slate-600 mt-0.5">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
          </div>

          <SafetyDisclaimerBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
