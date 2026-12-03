import React, { useCallback, useEffect, useState } from "react";
import { Ban, Check, ShieldAlert, X } from "lucide-react";
import DashboardLayout from "../components/common/DashboardLayout";
import SkeletonCard from "../components/common/SkeletonCard";
import { useToast } from "../context/ToastContext";
import { adminApi, extractErrorMessage } from "../services/api";

export default function AdminDashboard() {
  const { addToast } = useToast();
  const [tab, setTab] = useState("users");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [dash, u, d, r, rep] = await Promise.all([
        adminApi.dashboard(),
        adminApi.users(),
        adminApi.allDonations(),
        adminApi.allRequests(),
        adminApi.reports(),
      ]);
      setStats(dash);
      setUsers(u || []);
      setDonations(d || []);
      setRequests(r || []);
      setReports(rep || []);
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to load admin console"), "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUserAction = async (userId, action) => {
    try {
      if (action === "approve") await adminApi.approveUser(userId);
      if (action === "reject") await adminApi.rejectUser(userId);
      if (action === "suspend") await adminApi.suspendUser(userId);
      addToast(`User status updated (${action}).`, "success");
      await loadAll();
    } catch (err) {
      addToast(extractErrorMessage(err, "Action failed"), "error");
    }
  };

  const handleResolveReport = async (reportId) => {
    try {
      await adminApi.resolveReport(reportId, "Reviewed and actioned by Admin");
      addToast("Report marked resolved.", "success");
      await loadAll();
    } catch (err) {
      addToast(extractErrorMessage(err, "Could not resolve report"), "error");
    }
  };

  return (
    <DashboardLayout
      title="Admin Control Panel"
      subtitle="Approve NGO & volunteer accounts, monitor donations, and moderate safety reports"
    >
      {loading ? (
        <SkeletonCard count={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: "Total Users", val: stats?.totalUsers ?? 0 },
              { label: "Donors", val: stats?.totalDonors ?? 0 },
              { label: "NGOs", val: stats?.totalNgos ?? 0 },
              { label: "Volunteers", val: stats?.totalVolunteers ?? 0 },
              { label: "Total Donations", val: stats?.totalDonations ?? 0 },
              { label: "Completed Donations", val: stats?.completedDonations ?? 0 },
              { label: "Pending Requests", val: stats?.pendingRequests ?? 0 },
              { label: "Rejected Donations", val: stats?.rejectedDonations ?? 0 },
              { label: "Est. Food Rescued", val: `${stats?.estimatedFoodRescuedKg ?? 0} kg` },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">{k.label}</div>
                <div className="text-xl font-bold text-[#1E293B] mt-1">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "users", label: `User Accounts (${users.length})` },
              { id: "donations", label: `Donations (${donations.length})` },
              { id: "requests", label: `Requests (${requests.length})` },
              { id: "reports", label: `Safety Reports (${reports.length})` },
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

          {tab === "users" && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name / Organization</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Verified</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-medium">
                        {u.organizationName || u.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 font-semibold text-[#166534]">{u.role}</td>
                      <td className="px-4 py-3">{u.emailVerified ? "Yes" : "No"}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100">
                          {u.approvalStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {u.approvalStatus !== "APPROVED" && (
                            <button
                              type="button"
                              onClick={() => handleUserAction(u.id, "approve")}
                              className="px-2.5 py-1 rounded-lg bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          )}
                          {u.approvalStatus === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => handleUserAction(u.id, "reject")}
                              className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <X className="w-3 h-3" /> Reject
                            </button>
                          )}
                          {u.role !== "ADMIN" && u.approvalStatus !== "SUSPENDED" && (
                            <button
                              type="button"
                              onClick={() => handleUserAction(u.id, "suspend")}
                              className="px-2.5 py-1 rounded-lg border border-amber-200 text-amber-800 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Ban className="w-3 h-3" /> Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "donations" && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Food Title</th>
                    <th className="px-4 py-3">Donor</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expiry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donations.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-medium">{d.foodTitle}</td>
                      <td className="px-4 py-3 text-slate-600">{d.donorName}</td>
                      <td className="px-4 py-3">
                        {d.quantity} {d.unit}
                      </td>
                      <td className="px-4 py-3 font-semibold">{d.status}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(d.expiryDateTime).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "requests" && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Donation</th>
                    <th className="px-4 py-3">NGO</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-medium">{r.donationTitle}</td>
                      <td className="px-4 py-3 text-slate-600">{r.ngoName}</td>
                      <td className="px-4 py-3">{r.requestedQuantity}</td>
                      <td className="px-4 py-3 font-semibold">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "reports" && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                  No unsafe food or content reports submitted.
                </div>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-red-700">
                        <ShieldAlert className="w-4 h-4" />
                        {rep.targetType}: {rep.targetTitle || rep.targetId}
                      </div>
                      <p className="text-slate-600 text-xs">{rep.reason}</p>
                      <div className="text-xs text-slate-500">Status: {rep.status}</div>
                    </div>
                    {rep.status !== "RESOLVED" && (
                      <button
                        type="button"
                        onClick={() => handleResolveReport(rep.id)}
                        className="px-4 py-2 rounded-xl bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532d]"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
