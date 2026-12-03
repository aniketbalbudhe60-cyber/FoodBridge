import React from "react";
import { Truck } from "lucide-react";
import DonationCard from "./DonationCard";

export default function VolunteerDashboard({
  user,
  donations,
  onViewMatches,
  onDispatch,
  onUpdateStatus,
}) {
  const queue = donations.filter((d) =>
    ["CLAIMED", "DISPATCHED", "PICKED_UP"].includes(d.status)
  );
  const completed = donations.filter((d) => d.status === "DELIVERED");

  return (
    <div>
      <div className="panel" style={{ marginBottom: "1rem" }}>
        <div className="panel-title" style={{ marginBottom: 0 }}>
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Truck size={19} color="#0f766e" /> Volunteer Pickup &amp; Dispatch Queue ({queue.length})
          </h2>
          <span className="pill live">
            {user?.vehicleType || "REFRIGERATED_VAN"} &middot; Ready for Dispatch
          </span>
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="panel">
          <p style={{ margin: 0, color: "var(--text-muted)" }}>
            No active pickups waiting right now. Claimed surplus batches appear here automatically.
          </p>
        </div>
      ) : (
        <div className="donation-grid" style={{ marginBottom: "1.5rem" }}>
          {queue.map((d) => (
            <DonationCard
              key={d.id}
              donation={d}
              userRole={user?.role || "VOLUNTEER"}
              onViewMatches={onViewMatches}
              onDispatch={onDispatch}
              onUpdateStatus={onUpdateStatus}
            />
          ))}
        </div>
      )}

      {completed.length > 0 && (
        <div>
          <h3 style={{ marginBottom: "0.75rem" }}>Completed Deliveries ({completed.length})</h3>
          <div className="donation-grid">
            {completed.map((d) => (
              <DonationCard
                key={d.id}
                donation={d}
                userRole={user?.role || "VOLUNTEER"}
                onViewMatches={onViewMatches}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
