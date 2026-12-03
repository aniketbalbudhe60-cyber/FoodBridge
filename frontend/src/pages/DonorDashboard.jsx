import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Clock,
  Edit3,
  ImagePlus,
  Package,
  PlusCircle,
  Trash2,
  X,
} from "lucide-react";
import DashboardLayout from "../components/common/DashboardLayout";
import SkeletonCard from "../components/common/SkeletonCard";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  donationApi,
  extractErrorMessage,
  mediaApi,
  requestApi,
} from "../services/api";

const DEFAULT_FORM = (user) => {
  const now = new Date();
  const expiry = new Date(now.getTime() + 4 * 3600 * 1000);
  const toLocalInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return {
    foodTitle: "",
    foodCategory: "COOKED_FOOD",
    foodDescription: "",
    quantity: 20,
    unit: "KG",
    preparationDateTime: toLocalInput(now),
    expiryDateTime: toLocalInput(expiry),
    storageConditions: "HEATED_HOLDING",
    dietaryType: "VEGETARIAN",
    imageUrl: "",
    pickupAddress: user?.address || "MG Road, Bengaluru",
    latitude: user?.latitude ?? 12.9756,
    longitude: user?.longitude ?? 77.6066,
    contactName: user?.name || "",
    contactPhone: user?.phone || "",
    safetyConfirmed: false,
  };
};

export default function DonorDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [donations, setDonations] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => DEFAULT_FORM(user));
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [myDons, reqs] = await Promise.all([
        donationApi.myDonations(),
        requestApi.donorIncoming(),
      ]);
      setDonations(myDons || []);
      setIncomingRequests(reqs || []);
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to load donor data"), "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await mediaApi.uploadImage(file);
      setForm((prev) => ({ ...prev, imageUrl: res.url }));
      addToast("Food photo uploaded!", "success");
    } catch (err) {
      addToast(extractErrorMessage(err, "Image upload failed"), "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.safetyConfirmed) {
      addToast("Please confirm food handling and storage accuracy before posting.", "warning");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        quantity: Number(form.quantity),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        preparationDateTime: new Date(form.preparationDateTime).toISOString(),
        expiryDateTime: new Date(form.expiryDateTime).toISOString(),
      };
      if (editingId) {
        await donationApi.update(editingId, payload);
        addToast("Donation updated!", "success");
        setEditingId(null);
      } else {
        await donationApi.create(payload);
        addToast("Surplus donation published!", "success");
      }
      setForm(DEFAULT_FORM(user));
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to save donation"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (d) => {
    const toLocal = (iso) => {
      const dt = new Date(iso);
      return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };
    setEditingId(d.id);
    setForm({
      foodTitle: d.foodTitle,
      foodCategory: d.foodCategory,
      foodDescription: d.foodDescription || "",
      quantity: d.quantity,
      unit: d.unit,
      preparationDateTime: toLocal(d.preparationDateTime),
      expiryDateTime: toLocal(d.expiryDateTime),
      storageConditions: d.storageConditions,
      dietaryType: d.dietaryType,
      imageUrl: d.imageUrl || "",
      pickupAddress: d.pickupAddress,
      latitude: d.latitude,
      longitude: d.longitude,
      contactName: d.contactName || user?.name || "",
      contactPhone: d.contactPhone || user?.phone || "",
      safetyConfirmed: true,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    try {
      await donationApi.remove(id);
      addToast("Donation deleted.", "info");
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Cannot delete donation"), "error");
    }
  };

  const handleRequestAction = async (reqId, accept) => {
    try {
      if (accept) {
        await requestApi.accept(reqId);
        addToast("NGO request accepted!", "success");
      } else {
        await requestApi.reject(reqId);
        addToast("NGO request rejected.", "info");
      }
      await loadData();
    } catch (err) {
      addToast(extractErrorMessage(err, "Action failed"), "error");
    }
  };

  const activeCount = donations.filter((d) =>
    ["AVAILABLE", "REQUESTED", "ACCEPTED", "ASSIGNED", "PICKED_UP"].includes(d.status)
  ).length;
  const completedCount = donations.filter((d) =>
    ["DELIVERED", "COMPLETED"].includes(d.status)
  ).length;
  const pendingReqCount = incomingRequests.filter((r) => r.status === "PENDING").length;

  return (
    <DashboardLayout
      title="Donor Dashboard"
      subtitle="Post surplus food safely, review NGO requests, and track pickups"
    >
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Total Donations</div>
          <div className="text-2xl font-bold text-[#1E293B] mt-1">{donations.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Active Donations</div>
          <div className="text-2xl font-bold text-[#166534] mt-1">{activeCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Completed Donations</div>
          <div className="text-2xl font-bold text-[#10B981] mt-1">{completedCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Pending Requests</div>
          <div className="text-2xl font-bold text-[#F59E0B] mt-1">{pendingReqCount}</div>
        </div>
      </div>

      {/* Donation Form + Requests */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-[#1E293B] flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#166534]" />
              {editingId ? "Edit Surplus Donation" : "Create Food Donation"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(DEFAULT_FORM(user));
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Title</label>
              <input
                required
                value={form.foodTitle}
                onChange={(e) => setForm({ ...form, foodTitle: e.target.value })}
                placeholder="e.g., Fresh Vegetable Pulao & Chapati Trays"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Food Category
              </label>
              <select
                value={form.foodCategory}
                onChange={(e) => setForm({ ...form, foodCategory: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="COOKED_FOOD">Cooked Food</option>
                <option value="RAW_FOOD">Raw Food</option>
                <option value="FRUITS">Fruits</option>
                <option value="VEGETABLES">Vegetables</option>
                <option value="BAKERY">Bakery</option>
                <option value="PACKAGED_FOOD">Packaged Food</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vegetarian / Non-Vegetarian
              </label>
              <select
                value={form.dietaryType}
                onChange={(e) => setForm({ ...form, dietaryType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="VEGETARIAN">Vegetarian</option>
                <option value="NON_VEGETARIAN">Non-Vegetarian</option>
                <option value="VEGAN">Vegan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity</label>
              <input
                type="number"
                min="1"
                step="0.5"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="KG">Kilograms (kg)</option>
                <option value="PACKETS">Packets</option>
                <option value="MEALS">Meals</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preparation Date &amp; Time
              </label>
              <input
                type="datetime-local"
                required
                value={form.preparationDateTime}
                onChange={(e) => setForm({ ...form, preparationDateTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expiry Date &amp; Time
              </label>
              <input
                type="datetime-local"
                required
                value={form.expiryDateTime}
                onChange={(e) => setForm({ ...form, expiryDateTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Storage Conditions
              </label>
              <select
                value={form.storageConditions}
                onChange={(e) => setForm({ ...form, storageConditions: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="HEATED_HOLDING">Heated Holding (&gt;60C)</option>
                <option value="REFRIGERATED">Refrigerated (2-5C)</option>
                <option value="AMBIENT">Ambient / Room Temp</option>
                <option value="FROZEN">Frozen (&lt;-18C)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Food Image (Cloudinary)
              </label>
              <label className="w-full px-3 py-2 rounded-xl border border-dashed border-slate-300 text-sm flex items-center gap-2 cursor-pointer hover:bg-slate-50">
                <ImagePlus className="w-4 h-4 text-[#166534]" />
                <span className="truncate">
                  {uploading ? "Uploading..." : form.imageUrl ? "Photo Uploaded" : "Upload Photo"}
                </span>
                <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pickup Address
              </label>
              <input
                required
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Person
              </label>
              <input
                required
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                required
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Food Description &amp; Allergen Notes
              </label>
              <textarea
                rows="2"
                value={form.foodDescription}
                onChange={(e) => setForm({ ...form, foodDescription: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <label className="sm:col-span-2 flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={form.safetyConfirmed}
                onChange={(e) => setForm({ ...form, safetyConfirmed: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-[#166534]"
              />
              <span>
                I confirm the preparation time, expiry time, and storage conditions are accurate.
                I understand FoodBridge is not a food safety certification authority.
              </span>
            </label>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532d] disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Save Donation Changes"
                    : "Publish Surplus Food"}
              </button>
            </div>
          </form>
        </section>

        {/* Incoming NGO Requests */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-[#1E293B]">Incoming NGO Requests</h2>
          {incomingRequests.length === 0 ? (
            <div className="text-sm text-slate-500 py-8 text-center">
              No NGO requests received yet.
            </div>
          ) : (
            <div className="space-y-3">
              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#1E293B]">{req.ngoName}</div>
                      <div className="text-xs text-slate-500">
                        Requested: {req.requestedQuantity} {req.unit || "units"} &middot;{" "}
                        {req.donationTitle}
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200">
                      {req.status}
                    </span>
                  </div>
                  {req.message && <p className="text-xs text-slate-600">{req.message}</p>}
                  {req.status === "PENDING" && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleRequestAction(req.id, true)}
                        className="flex-1 py-1.5 rounded-lg bg-[#166534] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#14532d]"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestAction(req.id, false)}
                        className="flex-1 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-red-50"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Donation History & Management */}
      <section className="space-y-4">
        <h2 className="font-bold text-lg text-[#1E293B]">My Donation History</h2>
        {loading ? (
          <SkeletonCard count={3} />
        ) : donations.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            You haven&apos;t posted any donations yet. Use the form above to list surplus food.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {donations.map((d) => {
              const canModify = d.status === "AVAILABLE" || d.status === "REQUESTED";
              const canDelete = d.status === "AVAILABLE" || d.status === "EXPIRED";
              return (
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
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#166534]">
                        {d.status}
                      </span>
                      <span className="text-xs text-slate-500">{d.foodCategory}</span>
                    </div>
                    <h3 className="font-bold text-base text-[#1E293B]">{d.foodTitle}</h3>
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" /> {d.quantity} {d.unit} ({d.dietaryType})
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Expires:{" "}
                      {new Date(d.expiryDateTime).toLocaleString()}
                    </div>

                    <div className="mt-auto pt-3 flex gap-2">
                      {canModify && (
                        <button
                          type="button"
                          onClick={() => handleEdit(d)}
                          className="flex-1 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-slate-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(d.id)}
                          className="flex-1 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}
