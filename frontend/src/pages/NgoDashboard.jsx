import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  MapPin,
  Search,
  Sparkles,
  Truck,
} from "lucide-react";
import DashboardLayout from "../components/common/DashboardLayout";
import SkeletonCard from "../components/common/SkeletonCard";
import { haversineKm } from "../components/map/RescueMap";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  donationApi,
  extractErrorMessage,
  receiverApi,
  requestApi,
  userApi,
  volunteerApi,
} from "../services/api";

export default function NgoDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [tab, setTab] = useState("available");
  const [donations, setDonations] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [maxDistanceKm, setMaxDistanceKm] = useState(50);
  const [sortBy, setSortBy] = useState("expiry");

  const [matchModal, setMatchModal] = useState(null);
  const [requestTarget, setRequestTarget] = useState(null);
  const [reqMessage, setReqMessage] = useState("");
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedVolId, setSelectedVolId] = useState("");
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState("");

  const [distForm, setDistForm] = useState({
    title: "",
    location: user?.address || "",
    scheduleDateTime: "",
    portionsAvailable: 50,
    notes: "",
  });

  const loadData = useCallback(async () => {
    try {
      const [donRes, reqRes, volRes] = await Promise.all([
        donationApi.list({ status: "AVAILABLE" }),
        requestApi.my(),
        userApi.volunteers(),
      ]);
      setDonations(donRes.items || donRes || []);
      setMyRequests(reqRes || []);
      setVolunteers(volRes || []);
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to load NGO workspace"), "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredDonations = donations
    .map((d) => ({
      ...d,
      distanceKm: haversineKm(user?.latitude, user?.longitude, d.latitude, d.longitude),
    }))
    .filter((d) => {
      if (category !== "ALL" && d.foodCategory !== category) return false;
      if (
        search &&
        !`${d.foodTitle} ${d.pickupAddress} ${d.donorName}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      if (d.distanceKm !== null && d.distanceKm > Number(maxDistanceKm)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "distance") return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
      return new Date(a.expiryDateTime) - new Date(b.expiryDateTime);
    });

  const handleOpenMatches = async (d) => {
    try {
      const data = await donationApi.matches(d.id);
      setMatchModal({ donation: d, data });
    } catch (err) {
      addToast(extractErrorMessage(err, "Could not load smart matches"), "error");
    }
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    try {
      await requestApi.create({
        donationId: requestTarget.id,
        requestedQuantity: requestTarget.quantity,
        message: reqMessage,
      });
      addToast("Food request sent to donor!", "success");
      setRequestTarget(null);
      setReqMessage("");
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to submit request"), "error");
    }
  };

  const handleAssignVolunteer = async (e) => {
    e.preventDefault();
    try {
      await volunteerApi.assign({
        requestId: assignTarget.id,
        volunteerId: selectedVolId,
      });
      addToast("Volunteer assigned to pickup!", "success");
      setAssignTarget(null);
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to assign volunteer"), "error");
    }
  };

  const handleConfirmCollection = async (reqId) => {
    try {
      await requestApi.confirmCollection(reqId);
      addToast("Food collection confirmed!", "success");
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Action failed"), "error");
    }
  };

  const handleConfirmDistribution = async (reqId) => {
    try {
      await requestApi.confirmDistribution(reqId);
      addToast("Distribution completed and recorded!", "success");
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Action failed"), "error");
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    try {
      await donationApi.reportUnsafe(reportTarget.id, { reason: reportReason });
      addToast("Unsafe food report submitted to Admin.", "warning");
      setReportTarget(null);
      setReportReason("");
    } catch (err) {
      addToast(extractErrorMessage(err, "Could not submit report"), "error");
    }
  };

  const handleCreateDistribution = async (e) => {
    e.preventDefault();
    try {
      await receiverApi.createDistribution({
        ...distForm,
        portionsAvailable: Number(distForm.portionsAvailable),
        scheduleDateTime: new Date(distForm.scheduleDateTime).toISOString(),
      });
      addToast("Receiver distribution schedule published!", "success");
      setDistForm({
        title: "",
        location: user?.address || "",
        scheduleDateTime: "",
        portionsAvailable: 50,
        notes: "",
      });
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to create distribution schedule"), "error");
    }
  };

  const pendingReqs = myRequests.filter((r) => r.status === "PENDING");
  const acceptedReqs = myRequests.filter((r) =>
    ["ACCEPTED", "ASSIGNED", "COLLECTED"].includes(r.status)
  );
  const completedReqs = myRequests.filter((r) => r.status === "DISTRIBUTED");

  return (
    <DashboardLayout
      title="NGO Operations Dashboard"
      subtitle="Discover nearby surplus prioritized by expiry, request food, and coordinate distribution"
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "available", label: `Available Food (${filteredDonations.length})` },
          { id: "accepted", label: `Accepted (${acceptedReqs.length})` },
          { id: "pending", label: `Pending Requests (${pendingReqs.length})` },
          { id: "completed", label: `Completed (${completedReqs.length})` },
          { id: "schedule", label: "Publish Receiver Schedule" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
              tab === t.id
                ? "bg-[#166534] text-white border-[#166534]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "available" && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search food or location..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="ALL">All Food Categories</option>
              <option value="COOKED_FOOD">Cooked Food</option>
              <option value="RAW_FOOD">Raw Food</option>
              <option value="FRUITS">Fruits</option>
              <option value="VEGETABLES">Vegetables</option>
              <option value="BAKERY">Bakery</option>
              <option value="PACKAGED_FOOD">Packaged Food</option>
            </select>

            <select
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value={5}>Within 5 km</option>
              <option value={15}>Within 15 km</option>
              <option value={50}>Within 50 km</option>
              <option value={500}>Any Distance</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="expiry">Sort: Nearest Expiry First</option>
              <option value="distance">Sort: Closest Distance</option>
            </select>
          </div>

          {loading ? (
            <SkeletonCard count={3} />
          ) : filteredDonations.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              No matching available food donations right now. Try expanding the distance filter.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDonations.map((d) => (
                <div
                  key={d.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
                >
                  {d.imageUrl && (
                    <img
                      src={d.imageUrl}
                      alt={d.foodTitle}
                      className="h-36 w-full object-cover"
                    />
                  )}
                  <div className="p-5 flex-1 flex flex-col gap-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          d.riskLevel === "CRITICAL"
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-[#166534]"
                        }`}
                      >
                        {d.riskLevel || "NORMAL"} &middot; Score {Math.round(d.urgencyScore || 0)}
                      </span>
                      <span className="text-xs text-slate-500">{d.foodCategory}</span>
                    </div>

                    <h3 className="font-bold text-base text-[#1E293B]">{d.foodTitle}</h3>
                    <div className="text-xs text-slate-600">
                      Donor: <strong>{d.donorName}</strong> &middot; {d.quantity} {d.unit} (
                      {d.dietaryType})
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {d.pickupAddress}
                      {d.distanceKm !== null && ` (${d.distanceKm} km away)`}
                    </div>
                    <div className="text-xs text-slate-500">
                      Expires: {new Date(d.expiryDateTime).toLocaleString()}
                    </div>

                    <div className="mt-auto pt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenMatches(d)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-50"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#166534]" /> Smart Match
                      </button>
                      <button
                        type="button"
                        onClick={() => setRequestTarget(d)}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532d]"
                      >
                        Request Food
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportTarget(d)}
                        className="p-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50"
                        title="Report unsafe food"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(tab === "accepted" || tab === "pending" || tab === "completed") && (
        <div className="space-y-3">
          {(tab === "accepted" ? acceptedReqs : tab === "pending" ? pendingReqs : completedReqs)
            .length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              No requests in this category yet.
            </div>
          ) : (
            (tab === "accepted" ? acceptedReqs : tab === "pending" ? pendingReqs : completedReqs).map(
              (req) => (
                <div
                  key={req.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-[#1E293B]">{req.donationTitle}</div>
                    <div className="text-xs text-slate-600">
                      Status: <strong>{req.status}</strong> &middot; Quantity:{" "}
                      {req.requestedQuantity} {req.unit || "units"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {req.status === "ACCEPTED" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAssignTarget(req);
                            setSelectedVolId(volunteers[0]?.id || "");
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-50"
                        >
                          <Truck className="w-3.5 h-3.5" /> Assign Volunteer
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmCollection(req.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#10B981] text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-emerald-600"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Collection
                        </button>
                      </>
                    )}
                    {req.status === "COLLECTED" && (
                      <button
                        type="button"
                        onClick={() => handleConfirmDistribution(req.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532d]"
                      >
                        Confirm Distribution
                      </button>
                    )}
                  </div>
                </div>
              )
            )
          )}
        </div>
      )}

      {tab === "schedule" && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-2xl">
          <h2 className="font-bold text-lg text-[#1E293B] flex items-center gap-2 mb-4">
            <CalendarPlus className="w-5 h-5 text-[#166534]" />
            Create Public Receiver Distribution Schedule
          </h2>
          <form onSubmit={handleCreateDistribution} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Distribution Title
              </label>
              <input
                required
                value={distForm.title}
                onChange={(e) => setDistForm({ ...distForm, title: e.target.value })}
                placeholder="Evening Community Meal Drive"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Distribution Hub Address
              </label>
              <input
                required
                value={distForm.location}
                onChange={(e) => setDistForm({ ...distForm, location: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={distForm.scheduleDateTime}
                  onChange={(e) => setDistForm({ ...distForm, scheduleDateTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Estimated Portions
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={distForm.portionsAvailable}
                  onChange={(e) =>
                    setDistForm({ ...distForm, portionsAvailable: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
              <textarea
                rows="2"
                value={distForm.notes}
                onChange={(e) => setDistForm({ ...distForm, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532d]"
            >
              Publish Schedule
            </button>
          </form>
        </section>
      )}

      {/* Request Food Modal */}
      {requestTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center p-4">
          <form
            onSubmit={handleRequestSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-[#1E293B]">
              Request: {requestTarget.foodTitle}
            </h3>
            <textarea
              rows="3"
              value={reqMessage}
              onChange={(e) => setReqMessage(e.target.value)}
              placeholder="Pickup window or NGO vehicle details..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#166534] text-white text-sm font-semibold"
              >
                Send Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Volunteer Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center p-4">
          <form
            onSubmit={handleAssignVolunteer}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-[#1E293B]">Assign Volunteer Courier</h3>
            <select
              required
              value={selectedVolId}
              onChange={(e) => setSelectedVolId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {volunteers.length === 0 && <option value="">No approved volunteers found</option>}
              {volunteers.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.vehicleType || "VAN"})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedVolId}
                className="px-4 py-2 rounded-xl bg-[#166534] text-white text-sm font-semibold disabled:opacity-50"
              >
                Assign Volunteer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Unsafe Food Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center p-4">
          <form
            onSubmit={handleReportSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-red-700">Report Unsafe Food</h3>
            <textarea
              required
              rows="3"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe hygiene, spoilage, temperature, or packaging concern..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-semibold"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Smart Match Modal */}
      {matchModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#1E293B]">
                Smart Match Breakdown: {matchModal.donation.foodTitle}
              </h3>
              <button
                type="button"
                onClick={() => setMatchModal(null)}
                className="text-xs font-semibold text-slate-500"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {(matchModal.data?.recommendedNgos || []).map((m) => (
                <div
                  key={m.ngoId}
                  className="p-3 rounded-xl border border-slate-200 flex justify-between items-center gap-2"
                >
                  <div>
                    <div className="font-bold text-sm text-[#1E293B]">{m.ngoName}</div>
                    <div className="text-slate-600">
                      {m.distanceKm} km &middot; {(m.reasons || []).join(" · ")}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#166534] font-bold">
                    {m.matchScore}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
