import React from "react";
import { AlertTriangle, Droplets, Leaf, PackageCheck, Utensils } from "lucide-react";

export default function ImpactOverview({ impact }) {
  const categories = Object.entries(impact?.categoryKgBreakdown || {});
  const maxCategoryKg = Math.max(1, ...categories.map(([, kg]) => Number(kg || 0)));

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span>Meals Rescued</span>
            <Utensils size={18} color="#0f766e" />
          </div>
          <div className="kpi-value">{(impact?.mealsSaved ?? 0).toLocaleString()}</div>
          <div className="kpi-sub">
            {impact?.totalKgRescued ?? 0} kg redistributed (~$
            {(impact?.economicValueUsd ?? 0).toLocaleString()} value)
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span>CO2 Emissions Prevented</span>
            <Leaf size={18} color="#16a34a" />
          </div>
          <div className="kpi-value">{(impact?.co2PreventedKg ?? 0).toLocaleString()} kg</div>
          <div className="kpi-sub">Avoided landfill methane &amp; food waste</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span>Water Footprint Saved</span>
            <Droplets size={18} color="#0284c7" />
          </div>
          <div className="kpi-value">
            {((impact?.waterSavedLiters ?? 0) / 1000).toFixed(1)}k L
          </div>
          <div className="kpi-sub">Embedded agricultural water preserved</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span>Active Urgent Rescues</span>
            <AlertTriangle size={18} color="#ea580c" />
          </div>
          <div className="kpi-value">{impact?.criticalAlertsCount ?? 0}</div>
          <div className="kpi-sub">
            {impact?.activeDonations ?? 0} active &middot; {impact?.deliveredDonations ?? 0}{" "}
            delivered
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: "1.25rem" }}>
        <div className="panel-title">
          <h2>Surplus Volume by Food Category</h2>
          <span className="pill">
            <PackageCheck size={14} /> {impact?.totalDonations ?? 0} Total Batches
          </span>
        </div>
        {categories.length === 0 ? (
          <p style={{ color: "var(--text-muted)", margin: 0 }}>
            No donation batches recorded yet.
          </p>
        ) : (
          categories.map(([cat, kg]) => (
            <div key={cat} className="category-bar-row">
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
                <strong>{cat.replace("_", " ")}</strong>
                <span>{Number(kg).toFixed(1)} kg</span>
              </div>
              <div className="category-bar-track">
                <div
                  className="category-bar-fill"
                  style={{ width: `${Math.min(100, (Number(kg) / maxCategoryKg) * 100)}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
