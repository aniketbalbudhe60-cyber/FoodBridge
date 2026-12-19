import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Lock, MapPin, Utensils } from "lucide-react";
import DashboardLayout from "../components/common/DashboardLayout";
import SkeletonCard from "../components/common/SkeletonCard";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage, receiverApi } from "../services/api";

export default function ReceiverDashboard() {
  const { addToast } = useToast();
  const [distributions, setDistributions] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDist, setSelectedDist] = useState(null);
  const [portions, setPortions] = useState(1);
  const [notes, setNotes] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [dists, reqs] = await Promise.all([
        receiverApi.distributions(),
        receiverApi.myRequests(),
      ]);
      setDistributions(dists || []);
      setMyRequests(reqs || []);
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to load distributions"), "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRegisterInterest = async (e) => {
    e.preventDefault();
    try {
      await receiverApi.registerInterest({
        distributionId: selectedDist.id,
        portionsRequested: Number(portions),
        notes,
      });
      addToast("Your food distribution request has been recorded privately.", "success");
      setSelectedDist(null);
      setPortions(1);
      setNotes("");
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Could not submit request"), "error");
    }
  };

  return (
    <DashboardLayout
      title="Food Distribution & Receiver Portal"
      subtitle="Browse verified NGO distribution schedules and privately register interest"
    >
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-[#14532d]">
        <Lock className="w-4 h-4 shrink-0" />
        <span>
          <strong>Privacy Protected:</strong> Your personal details and distribution requests are
          strictly private and are never displayed publicly on FoodBridge.
        </span>
      </div>

      {loading ? (
        <SkeletonCard count={3} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 space-y-4">
            <h2 className="font-bold text-lg text-[#1E293B]">
              Upcoming NGO Distribution Schedules
            </h2>
            {distributions.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                No public distribution drives scheduled right now. Check back soon.
              </div>
            ) : (
              <div className="space-y-3">
                {distributions.map((dist) => (
                  <div
                    key={dist.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm"
                  >
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-[#166534]">{dist.ngoName}</div>
                      <h3 className="font-bold text-base text-[#1E293B]">{dist.title}</h3>
                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" /> {dist.location}
                      </div>
                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />{" "}
                        {new Date(dist.scheduleDateTime).toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Utensils className="w-3.5 h-3.5" /> {dist.portionsAvailable} portions
                        available
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDist(dist)}
                      className="px-4 py-2 rounded-xl bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532d] shrink-0"
                    >
                      Register Interest
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-lg text-[#1E293B]">My Distribution Requests</h2>
            {myRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                You haven&apos;t registered for any distribution yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myRequests.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs space-y-1"
                  >
                    <div className="flex justify-between font-semibold text-[#1E293B]">
                      <span>{r.distributionTitle}</span>
                      <span className="text-[#166534]">{r.status}</span>
                    </div>
                    <div className="text-slate-600">
                      {r.ngoName} &middot; {r.portionsRequested} portion(s)
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {selectedDist && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center p-4">
          <form
            onSubmit={handleRegisterInterest}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-[#1E293B]">
              Register Interest: {selectedDist.title}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Portions Needed
              </label>
              <input
                type="number"
                min="1"
                max={Math.min(10, selectedDist.portionsAvailable)}
                required
                value={portions}
                onChange={(e) => setPortions(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dietary / Accessibility Notes (Optional)
              </label>
              <textarea
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedDist(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#166534] text-white text-sm font-semibold"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
