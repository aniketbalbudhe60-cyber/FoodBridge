import React, { useState } from "react";
import { Filter } from "lucide-react";
import DonationCard from "./DonationCard";

export default function NgoDashboard({
  user,
  donations,
  onViewMatches,
  onClaim,
  onDispatch,
  onUpdateStatus,
}) {
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = donations.filter((d) => {
    if (riskFilter !== "ALL" && d.riskLevel !== riskFilter) return false;
    if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="panel" style={{ marginBottom: "1rem" }}>
        <div className="panel-title" style={{ marginBottom: 0 }}>
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Filter size={18} color="#0f766e" /> Priority-Ranked Surplus Feed
          </h2>
          <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              style={{ padding: "0.4rem 0.65rem", borderRadius: 9, border: "1px solid var(--border)" }}
            >
              <option value="ALL">All Urgency Tiers</option>
              <option value="CRITICAL">CRITICAL Only</option>
              <option value="HIGH">HIGH Only</option>
              <option value="MEDIUM">MEDIUM Only</option>
              <option value="LOW">LOW Only</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: "0.4rem 0.65rem", borderRadius: 9, border: "1px solid var(--border)" }}
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available to Claim</option>
              <option value="CLAIMED">Claimed</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="DELIVERED">Delivered</option>
            </select>
          </div>
        </div>
      </div>

      <div className="donation-grid">
        {filtered.map((d) => (
          <DonationCard
            key={d.id}
            donation={d}
            userRole={user?.role || "NGO"}
            onViewMatches={onViewMatches}
            onClaim={onClaim}
            onDispatch={onDispatch}
            onUpdateStatus={onUpdateStatus}
          />
        ))}
      </div>
    </div>
  );
}
