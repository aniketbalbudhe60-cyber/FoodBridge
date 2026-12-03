import React, { useState } from "react";
import { ImagePlus, PackagePlus, Sparkles } from "lucide-react";
import DonationCard from "./DonationCard";

export default function DonorDashboard({
  user,
  donations,
  onCreateDonation,
  onUploadImage,
  onPreviewAi,
  onViewMatches,
}) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "COOKED_MEALS",
    storageCondition: "HEATED_HOLDING",
    quantityKg: 20,
    hoursUntilExpiry: 3,
    preparedHoursAgo: 1,
    dietaryTags: "vegetarian",
    pickupAddress: user?.address || "MG Road, Bengaluru",
    latitude: user?.latitude || 12.9756,
    longitude: user?.longitude || 77.6066,
    imageUrl: "",
  });
  const [aiPreview, setAiPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await onUploadImage(file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
    } finally {
      setUploading(false);
    }
  };

  const handleAiCheck = async () => {
    const preview = await onPreviewAi({
      category: form.category,
      storageCondition: form.storageCondition,
      hoursUntilExpiry: Number(form.hoursUntilExpiry),
      quantityKg: Number(form.quantityKg),
      preparedHoursAgo: Number(form.preparedHoursAgo),
    });
    setAiPreview(preview);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg("");
    try {
      await onCreateDonation({
        ...form,
        quantityKg: Number(form.quantityKg),
        hoursUntilExpiry: Number(form.hoursUntilExpiry),
        preparedHoursAgo: Number(form.preparedHoursAgo),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        dietaryTags: form.dietaryTags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setForm((prev) => ({ ...prev, title: "", description: "", imageUrl: "" }));
      setAiPreview(null);
      setStatusMsg("Surplus batch posted and scored by AI!");
    } catch (err) {
      setStatusMsg(err.message || "Could not post donation");
    } finally {
      setSubmitting(false);
    }
  };

  const myDonations = user
    ? donations.filter((d) => d.donorId === user.id || user.role === "ADMIN")
    : donations;

  return (
    <div className="two-col">
      <section className="panel">
        <div className="panel-title">
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <PackagePlus size={19} color="#0f766e" /> Post Surplus Food Donation
          </h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleAiCheck}>
            <Sparkles size={14} /> Preview AI Risk Score
          </button>
        </div>

        {aiPreview && (
          <div
            style={{
              marginBottom: "1rem",
              padding: "0.85rem",
              borderRadius: 12,
              background: "var(--primary-soft)",
              fontSize: "0.85rem",
            }}
          >
            <strong>AI Spoilage Forecast:</strong> {aiPreview.urgencyScore}/100 ({aiPreview.riskLevel}
            ) &middot; ~{aiPreview.mealsEquivalent} meals &middot; {aiPreview.co2SavedKg} kg CO2 saved
            <div style={{ marginTop: "0.2rem", color: "var(--primary-dark)" }}>
              {aiPreview.priorityAction}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field full">
            <label>Surplus Batch Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Freshly Prepared Veg Biryani Trays"
            />
          </div>

          <div className="field">
            <label>Food Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="COOKED_MEALS">Cooked Meals</option>
              <option value="PRODUCE">Fresh Produce</option>
              <option value="DAIRY">Dairy</option>
              <option value="BAKERY">Bakery</option>
              <option value="GRAINS">Grains &amp; Dry Goods</option>
              <option value="PACKAGED">Packaged Food</option>
              <option value="BEVERAGES">Beverages</option>
            </select>
          </div>

          <div className="field">
            <label>Storage Condition</label>
            <select
              value={form.storageCondition}
              onChange={(e) => setForm({ ...form, storageCondition: e.target.value })}
            >
              <option value="HEATED_HOLDING">Heated Holding (&gt;60C)</option>
              <option value="REFRIGERATED">Refrigerated (2-5C)</option>
              <option value="AMBIENT">Ambient / Room Temp</option>
              <option value="FROZEN">Frozen (&lt;-18C)</option>
            </select>
          </div>

          <div className="field">
            <label>Quantity (kg)</label>
            <input
              type="number"
              min="1"
              step="0.5"
              required
              value={form.quantityKg}
              onChange={(e) => setForm({ ...form, quantityKg: e.target.value })}
            />
          </div>

          <div className="field">
            <label>Safe Window Remaining (hours)</label>
            <input
              type="number"
              min="0.5"
              step="0.5"
              required
              value={form.hoursUntilExpiry}
              onChange={(e) => setForm({ ...form, hoursUntilExpiry: e.target.value })}
            />
          </div>

          <div className="field full">
            <label>Pickup Address</label>
            <input
              required
              value={form.pickupAddress}
              onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
            />
          </div>

          <div className="field">
            <label>Dietary Tags (comma-separated)</label>
            <input
              value={form.dietaryTags}
              onChange={(e) => setForm({ ...form, dietaryTags: e.target.value })}
              placeholder="vegetarian, vegan"
            />
          </div>

          <div className="field">
            <label>Food Photo (Cloudinary)</label>
            <label className="btn btn-outline btn-sm" style={{ justifyContent: "flex-start" }}>
              <ImagePlus size={15} />
              {uploading ? "Uploading..." : form.imageUrl ? "Photo Ready" : "Upload Photo"}
              <input type="file" accept="image/*" hidden onChange={handleImageChange} />
            </label>
          </div>

          <div className="field full">
            <label>Handling Notes</label>
            <textarea
              rows="2"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Allergen info, packaging type, loading dock instructions..."
            />
          </div>

          {statusMsg && (
            <div className="full" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--primary)" }}>
              {statusMsg}
            </div>
          )}

          <div className="field full">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Posting Surplus..." : "Publish Surplus & Trigger Smart Alerts"}
            </button>
          </div>
        </form>
      </section>

      <section>
        <div className="panel-title">
          <h2>Recent Donor Batches ({myDonations.length})</h2>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {myDonations.map((d) => (
            <DonationCard
              key={d.id}
              donation={d}
              userRole={user?.role}
              onViewMatches={onViewMatches}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
