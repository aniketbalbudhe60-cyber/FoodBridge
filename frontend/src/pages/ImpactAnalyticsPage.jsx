import React, { useEffect, useState } from "react";
import { BarChart3, Info, Leaf, MapPin, PackageCheck, Users, Utensils } from "lucide-react";
import Navbar from "../components/common/Navbar";
import SkeletonCard from "../components/common/SkeletonCard";
import { analyticsApi } from "../services/api";

export default function ImpactAnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([analyticsApi.overview(), analyticsApi.monthly(), analyticsApi.impact()])
      .then(([ov, mo, im]) => {
        if (!active) return;
        setOverview(ov);
        setMonthly(mo || []);
        setImpact(im);
      })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  const categories = Object.entries(impact?.categoryBreakdown || {});
  const locations = Object.entries(impact?.locationBreakdown || {});
  const maxCat = Math.max(1, ...categories.map(([, v]) => Number(v || 0)));
  const maxMonth = Math.max(1, ...monthly.map((m) => Number(m.foodKg || 0)));

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Our impact</h1>
          <p className="text-sm text-slate-600 mt-1">
            See how much food has been shared and where it went.
          </p>
        </div>

        {failed ? (
          <div role="alert" className="rounded-xl bg-white border p-6 text-center">
            <p>We couldn’t load the impact report. Check your connection and try again.</p>
            <button className="mt-4 rounded-xl bg-[#166534] px-5 py-3 text-white"
              onClick={() => {
                setLoading(true);
                setFailed(false);
                setAttempt(value => value + 1);
              }}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <SkeletonCard count={4} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Estimated Food Rescued</span>
                  <PackageCheck className="w-4 h-4 text-[#166534]" />
                </div>
                <div className="text-2xl font-bold text-[#1E293B] mt-2">
                  {overview?.totalFoodRescuedKg ?? 0} kg
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Estimated Meals Redistributed</span>
                  <Utensils className="w-4 h-4 text-[#10B981]" />
                </div>
                <div className="text-2xl font-bold text-[#166534] mt-2">
                  {(overview?.estimatedMealsRedistributed ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Successful Donations</span>
                  <Leaf className="w-4 h-4 text-[#166534]" />
                </div>
                <div className="text-2xl font-bold text-[#1E293B] mt-2">
                  {overview?.totalSuccessfulDonations ?? 0}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Active NGOs &amp; Volunteers</span>
                  <Users className="w-4 h-4 text-[#F59E0B]" />
                </div>
                <div className="text-2xl font-bold text-[#1E293B] mt-2">
                  {overview?.activeNgos ?? 0} NGOs &middot; {overview?.activeVolunteers ?? 0} Vol
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2 font-bold text-[#1E293B]">
                  <BarChart3 className="w-5 h-5 text-[#166534]" />
                  <span>Monthly Donation Volume (kg)</span>
                </div>
                {monthly.length === 0 ? (
                  <p className="text-sm text-slate-500">No monthly statistics yet.</p>
                ) : (
                  <div className="space-y-3">
                    {monthly.map((m) => (
                      <div key={m.month} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{m.month}</span>
                          <span>
                            {m.foodKg} kg ({m.donationsCount} batches)
                          </span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#166534] rounded-full"
                            style={{ width: `${Math.min(100, (m.foodKg / maxMonth) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="font-bold text-[#1E293B]">Food Category Distribution</div>
                {categories.length === 0 ? (
                  <p className="text-sm text-slate-500">No category data available yet.</p>
                ) : (
                  <div className="space-y-3">
                    {categories.map(([cat, val]) => (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{cat.replace("_", " ")}</span>
                          <span>{Number(val).toFixed(1)} kg</span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#10B981] rounded-full"
                            style={{ width: `${Math.min(100, (Number(val) / maxCat) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
                <div className="flex items-center gap-2 font-bold text-[#1E293B]">
                  <MapPin className="w-5 h-5 text-[#166534]" />
                  <span>Location-Wise Donations</span>
                </div>
                {locations.length === 0 ? (
                  <p className="text-sm text-slate-500">No location stats yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-sm">
                    {locations.map(([loc, count]) => (
                      <div key={loc} className="py-2 flex justify-between">
                        <span className="text-slate-700">{loc}</span>
                        <span className="font-semibold text-[#166534]">{count} donations</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 space-y-2 text-sm text-[#14532d]">
                <div className="flex items-center gap-2 font-bold">
                  <Info className="w-5 h-5" />
                  <span>Impact Calculation Assumptions (Estimated Metrics)</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {impact?.assumptionsNote ||
                    "Estimated metrics convert packets (~0.45 kg/packet) and meal units (~0.45 kg/meal) to kilogram equivalents, divide total rescued kg by 0.45 kg to estimate meals redistributed, and multiply by ~2.5 kg CO2e/kg for avoided food waste emissions."}
                </p>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
