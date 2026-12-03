import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  Globe,
  HeartHandshake,
  Leaf,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Utensils,
} from "lucide-react";
import Navbar from "../components/common/Navbar";
import { analyticsApi } from "../services/api";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Post Surplus Food Safely",
    desc: "Restaurants, hotels, hostels, and event hosts list surplus food with preparation time, storage condition, expiry window, and photo.",
    icon: Utensils,
  },
  {
    step: "02",
    title: "Smart Expiry & NGO Matching",
    desc: "FoodBridge prioritizes food nearing expiry and matches it with nearby verified NGOs based on category and capacity.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Volunteer Pickup & Delivery",
    desc: "Approved volunteer couriers receive instant WebSocket alerts, pick up the batch, and deliver safely to NGOs or distribution hubs.",
    icon: Truck,
  },
  {
    step: "04",
    title: "Track Meals & Impact",
    desc: "Every completed rescue updates verified meals redistributed, kilograms saved, and monthly impact analytics.",
    icon: CheckCircle2,
  },
];

const FEATURES = [
  {
    title: "Food Safety Validation",
    desc: "Automatic expiry tracking, preparation time checks, storage guidelines, and unsafe-food reporting.",
    icon: ShieldCheck,
  },
  {
    title: "OpenStreetMap Logistics",
    desc: "Interactive map showing donor pickup pins, verified NGOs, approximate distances, and delivery routes.",
    icon: MapPin,
  },
  {
    title: "Real-Time WebSocket Alerts",
    desc: "Instant notifications for new requests, approvals, volunteer dispatches, pickups, and expiry warnings.",
    icon: Bell,
  },
  {
    title: "5 Role-Based Portals",
    desc: "Dedicated workspaces for Donors, NGOs, Volunteers, Receivers, and Platform Admins.",
    icon: Users,
  },
];

const TESTIMONIALS = [
  {
    quote:
      "FoodBridge helped our catering team redirect over 400 kg of untouched corporate event meals in two months instead of throwing them away.",
    author: "Rohan Verma",
    role: "Operations Lead, GreenLeaf Catering",
  },
  {
    quote:
      "Expiry-first sorting and real-time volunteer assignment cut our pickup coordination time from hours to under 20 minutes.",
    author: "Meera Nair",
    role: "Program Director, Hope Kitchen NGO",
  },
  {
    quote:
      "I get exact pickup and NGO drop-off details right on my volunteer dashboard whenever I'm free after work.",
    author: "Aarav Sharma",
    role: "Verified Volunteer Courier",
  },
];

export default function LandingPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    analyticsApi
      .overview()
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      <Navbar />

      {/* 1 & 2 & 3: Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-22 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#166534] text-xs font-semibold">
              <Leaf className="w-3.5 h-3.5" />
              Smart Food Rescue &amp; Community Redistribution
            </span>

            <h1 className="text-4xl sm:text-5xl font-bold text-[#1E293B] leading-tight">
              Bridge the Gap Between Surplus Food and Hunger.
            </h1>

            <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
              Donate surplus food, connect with nearby NGOs, and help build a world with less food
              waste.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/register?role=DONOR"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#166534] text-white font-semibold hover:bg-[#14532d] shadow-sm transition"
              >
                Donate Food
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register?role=RECEIVER"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#10B981] text-white font-semibold hover:bg-emerald-600 shadow-sm transition"
              >
                Find Food
              </Link>
              <Link
                to="/register?role=VOLUNTEER"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 text-[#1E293B] font-semibold hover:bg-slate-50 transition"
              >
                Join as Volunteer
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Live Platform Pulse
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] bg-emerald-50 px-2.5 py-1 rounded-full">
                  <Clock className="w-3.5 h-3.5" /> Expiry-Prioritized
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Estimated Meals</div>
                  <div className="text-2xl font-bold text-[#166534] mt-1">
                    {stats ? stats.estimatedMealsRedistributed.toLocaleString() : "—"}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Food Rescued</div>
                  <div className="text-2xl font-bold text-[#1E293B] mt-1">
                    {stats ? `${stats.totalFoodRescuedKg} kg` : "—"}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Verified NGOs</div>
                  <div className="text-2xl font-bold text-[#10B981] mt-1">
                    {stats ? stats.activeNgos : "—"}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Active Volunteers</div>
                  <div className="text-2xl font-bold text-[#F59E0B] mt-1">
                    {stats ? stats.activeVolunteers : "—"}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Impact estimates assume ~0.45 kg per meal equivalent. Food safety remains the shared
                responsibility of donors and inspecting NGOs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4: How FoodBridge Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl font-bold text-[#1E293B]">How FoodBridge Works</h2>
          <p className="text-slate-600 mt-2">
            A structured, accountable workflow from surplus kitchen to community table.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#166534] grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-400">{item.step}</span>
                </div>
                <h3 className="font-bold text-lg text-[#1E293B]">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5: Platform Features */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-3xl font-bold text-[#1E293B]">Built for Safety &amp; Speed</h2>
              <p className="text-slate-600 mt-2">
                Purpose-built tooling for donors, charitable organizations, couriers, and admins.
              </p>
            </div>
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:underline"
            >
              Explore Live Food Map <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#166534] text-white grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-[#1E293B]">{f.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6 & 7: Food Donation Statistics & Impact Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-[#166534] text-white rounded-3xl p-8 sm:p-12 shadow-sm grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200">
              <Award className="w-4 h-4" /> Measurable Impact
            </div>
            <h2 className="text-3xl font-bold">
              Every Kilogram Rescued Cuts Waste and Feeds Families
            </h2>
            <p className="text-emerald-100 text-sm leading-relaxed">
              FoodBridge tracks completed deliveries, NGO distributions, and food categories in
              real time. View transparent assumptions and monthly trends in the analytics portal.
            </p>
            <Link
              to="/impact"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#166534] font-semibold text-sm hover:bg-emerald-50 transition"
            >
              View Impact Analytics <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="bg-white/10 border border-white/15 rounded-2xl p-5">
              <div className="text-xs text-emerald-100">Successful Donations</div>
              <div className="text-3xl font-bold mt-1">
                {stats ? stats.totalSuccessfulDonations : "—"}
              </div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl p-5">
              <div className="text-xs text-emerald-100">Total Food Rescued (Est.)</div>
              <div className="text-3xl font-bold mt-1">
                {stats ? `${stats.totalFoodRescuedKg} kg` : "—"}
              </div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl p-5">
              <div className="text-xs text-emerald-100">Meals Redistributed (Est.)</div>
              <div className="text-3xl font-bold mt-1">
                {stats ? stats.estimatedMealsRedistributed.toLocaleString() : "—"}
              </div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl p-5">
              <div className="text-xs text-emerald-100">CO2 Prevented (Est.)</div>
              <div className="text-3xl font-bold mt-1">
                {stats ? `${stats.estimatedCo2PreventedKg} kg` : "—"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8: Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <h2 className="text-2xl font-bold text-[#1E293B] text-center mb-8">
          Trusted by Kitchens, NGOs &amp; Volunteers
        </h2>
        <div className="grid md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.author}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <p className="text-sm text-slate-600 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              <div>
                <div className="font-semibold text-sm text-[#1E293B]">{t.author}</div>
                <div className="text-xs text-slate-500">{t.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9: NGO & Donor Registration CTA */}
      <section className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-3xl font-bold text-[#1E293B]">
            Ready to Rescue Surplus Food in Your City?
          </h2>
          <p className="text-slate-600 max-w-xl mx-auto text-sm">
            Register as a Food Donor, verified NGO, Volunteer Courier, or Community Receiver.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/register?role=DONOR"
              className="px-5 py-2.5 rounded-xl bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532d]"
            >
              Register as Donor
            </Link>
            <Link
              to="/register?role=NGO"
              className="px-5 py-2.5 rounded-xl bg-[#10B981] text-white font-semibold text-sm hover:bg-emerald-600"
            >
              Register as NGO
            </Link>
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-[#1E293B] font-semibold text-sm hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* 10: Footer */}
      <footer className="bg-[#1E293B] text-slate-300 py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-display font-bold text-white text-lg">
              <HeartHandshake className="w-5 h-5 text-[#10B981]" />
              FoodBridge
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Smart Food Donation &amp; Redistribution Platform connecting surplus food safely with
              NGOs, volunteers, and communities.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-white">Contact</div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Mail className="w-3.5 h-3.5" /> support@foodbridge.org
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Phone className="w-3.5 h-3.5" /> +91 80 4120 8890
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-white">Community</div>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" /> GitHub
              </a>
              <Link to="/map" className="hover:text-white">
                Food Map
              </Link>
              <Link to="/impact" className="hover:text-white">
                Impact Reports
              </Link>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              FoodBridge is not a food safety certification authority.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
