import React, { useCallback, useEffect, useState } from "react";
import { Check, MapPin, Phone, Truck, X } from "lucide-react";
import DashboardLayout from "../components/common/DashboardLayout";
import SkeletonCard from "../components/common/SkeletonCard";
import RescueMap from "../components/map/RescueMap";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage, volunteerApi } from "../services/api";

export default function VolunteerDashboard() {
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async () => {
    try {
      const data = await volunteerApi.tasks();
      setTasks(data || []);
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to load volunteer tasks"), "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleAction = async (taskId, action) => {
    try {
      if (action === "accept") await volunteerApi.acceptTask(taskId);
      if (action === "reject") await volunteerApi.rejectTask(taskId);
      if (action === "pickup") await volunteerApi.pickup(taskId);
      if (action === "complete") await volunteerApi.complete(taskId);
      addToast(`Task ${action} updated!`, "success");
      await loadTasks();
    } catch (err) {
      addToast(extractErrorMessage(err, "Could not update task"), "error");
    }
  };

  const mapRoutes = tasks
    .filter((t) => t.status !== "REJECTED")
    .map((t) => ({
      fromLat: t.pickupLat,
      fromLng: t.pickupLng,
      toLat: t.deliveryLat,
      toLng: t.deliveryLng,
    }));

  const mapDonations = tasks.map((t) => ({
    id: t.donationId,
    foodTitle: t.donationTitle || "Pickup",
    foodCategory: "DELIVERY",
    quantity: t.quantity || "",
    unit: "",
    status: t.status,
    pickupAddress: t.pickupAddress,
    latitude: t.pickupLat,
    longitude: t.pickupLng,
  }));

  const mapNgos = tasks.map((t) => ({
    id: t.ngoId,
    organizationName: t.ngoName,
    address: t.deliveryAddress,
    latitude: t.deliveryLat,
    longitude: t.deliveryLng,
  }));

  return (
    <DashboardLayout
      title="Volunteer Courier Dashboard"
      subtitle="Accept delivery assignments, view donor & NGO contacts, and confirm handoffs"
    >
      {loading ? (
        <SkeletonCard count={3} />
      ) : (
        <div className="space-y-6">
          {tasks.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              No delivery tasks assigned to you yet. Once an NGO assigns a pickup, it appears here.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {tasks.map((task) => {
                const showContacts = ["ASSIGNED", "ACCEPTED", "PICKED_UP", "COMPLETED"].includes(
                  task.status
                );
                return (
                  <div
                    key={task.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#1E293B]">
                        <Truck className="w-4 h-4 text-[#166534]" />
                        {task.donationTitle || "Food Delivery"}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#166534]">
                        {task.status}
                      </span>
                    </div>

                    <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                      <div>
                        <div className="font-semibold text-[#1E293B] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#166534]" />
                          Pickup: {task.donorName}
                        </div>
                        <div className="text-slate-600">{task.pickupAddress}</div>
                        {showContacts && task.donorPhone && (
                          <div className="text-slate-700 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" /> {task.donorPhone}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-200">
                        <div className="font-semibold text-[#1E293B] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#10B981]" />
                          Delivery: {task.ngoName}
                        </div>
                        <div className="text-slate-600">{task.deliveryAddress}</div>
                        {showContacts && task.ngoPhone && (
                          <div className="text-slate-700 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" /> {task.ngoPhone}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {task.status === "ASSIGNED" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(task.id, "accept")}
                            className="flex-1 py-2 rounded-xl bg-[#166534] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#14532d]"
                          >
                            <Check className="w-3.5 h-3.5" /> Accept Task
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(task.id, "reject")}
                            className="flex-1 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-red-50"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}

                      {task.status === "ACCEPTED" && (
                        <button
                          type="button"
                          onClick={() => handleAction(task.id, "pickup")}
                          className="w-full py-2 rounded-xl bg-[#F59E0B] text-white text-xs font-semibold hover:bg-amber-600"
                        >
                          Confirm Food Pickup
                        </button>
                      )}

                      {task.status === "PICKED_UP" && (
                        <button
                          type="button"
                          onClick={() => handleAction(task.id, "complete")}
                          className="w-full py-2 rounded-xl bg-[#10B981] text-white text-xs font-semibold hover:bg-emerald-600"
                        >
                          Confirm Successful Delivery
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tasks.length > 0 && (
            <RescueMap
              donations={mapDonations}
              ngos={mapNgos}
              routes={mapRoutes}
              heightClass="h-[360px]"
            />
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
