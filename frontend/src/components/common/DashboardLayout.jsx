import React from "react";
import { NavLink } from "react-router-dom";
import {
  HeartHandshake,
  ShieldCheck,
  Truck,
  Users,
  Utensils,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Navbar from "./Navbar";
import SafetyDisclaimerBanner from "./SafetyDisclaimerBanner";

const adminLinks = [
  { to: "/dashboard/admin", label: "Admin Control", icon: ShieldCheck },
  { to: "/dashboard/donor", label: "Donor View", icon: Utensils },
  { to: "/dashboard/ngo", label: "NGO View", icon: HeartHandshake },
  { to: "/dashboard/volunteer", label: "Volunteer View", icon: Truck },
  { to: "/dashboard/receiver", label: "Receiver View", icon: Users },
];

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user } = useAuth();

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
        <main className="flex-1 min-w-0 space-y-6">
          {user?.role === "ADMIN" && (
            <nav aria-label="Admin views" className="flex flex-wrap gap-1">
              {adminLinks.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkClass}>
                  <Icon size={16} /> {label}
                </NavLink>
              ))}
            </nav>
          )}
          {user?.approvalStatus && user.approvalStatus !== "APPROVED" && (
            <p className="text-sm text-amber-900 bg-amber-50 rounded-xl px-4 py-3">
              Account approval status · {user.approvalStatus}
            </p>
          )}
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
