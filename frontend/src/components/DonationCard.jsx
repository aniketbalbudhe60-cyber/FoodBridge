import React from "react";
import { Clock, Flame, MapPin, Sparkles, Truck, Utensils } from "lucide-react";

function formatHoursLeft(expiresAt) {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return "Expired / Urgent";
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${mins}m left`;
  const hrs = (mins / 60).toFixed(1);
  return `${hrs}h left`;
}

export default function DonationCard({
  donation,
  userRole,
  onViewMatches,
  onClaim,
  onDispatch,
  onUpdateStatus,
}) {
  const risk = donation.riskLevel || "MEDIUM";
  const urgencyColor =
    risk === "CRITICAL"
      ? "#dc2626"
      : risk === "HIGH"
        ? "#ea580c"
        : risk === "MEDIUM"
          ? "#d97706"
          : "#059669";

  return (
    <article className="donation-card">
      {donation.imageUrl && (
        <div className="donation-thumb">
          <img src={donation.imageUrl} alt={donation.title} />
        </div>
      )}
      <div className="donation-body">
        <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
          <span className={`risk-badge risk-${risk}`}>
            {risk} &middot; {Math.round(donation.urgencyScore || 0)}/100
          </span>
          <span className="status-badge">{donation.status.replace("_", " ")}</span>
        </div>

        <h3 style={{ fontSize: "1.02rem" }}>{donation.title}</h3>
        <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
          Donor: <strong>{donation.donorName}</strong>
          {donation.claimedByNgoName && (
            <>
              {" "}
              &rarr; NGO: <strong>{donation.claimedByNgoName}</strong>
            </>
          )}
        </div>

        <div className="urgency-bar" title={`AI Urgency Score ${donation.urgencyScore}`}>
          <div
            className="urgency-fill"
            style={{
              width: `${Math.min(100, Math.max(8, donation.urgencyScore || 0))}%`,
              background: urgencyColor,
            }}
          />
        </div>

        <div className="meta-row">
          <span className="meta-item">
            <Utensils size={14} /> {donation.quantityKg} kg ({donation.servingsEstimate} meals)
          </span>
          <span className="meta-item">
            <Clock size={14} /> {formatHoursLeft(donation.expiresAt)}
          </span>
          <span className="meta-item">
            <MapPin size={14} /> {donation.pickupAddress}
          </span>
          <span className="meta-item">
            <Flame size={14} /> {donation.storageCondition.replace("_", " ")}
          </span>
        </div>

        {donation.priorityAction && (
          <div style={{ fontSize: "0.78rem", color: "var(--primary-dark)", fontWeight: 600 }}>
            AI Advice: {donation.priorityAction}
          </div>
        )}

        <div className="card-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onViewMatches?.(donation)}
          >
            <Sparkles size={14} /> Smart Matches
          </button>

          {donation.status === "AVAILABLE" && (userRole === "NGO" || userRole === "ADMIN") && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onClaim?.(donation.id)}
            >
              Claim Surplus
            </button>
          )}

          {donation.status === "CLAIMED" &&
            (userRole === "VOLUNTEER" || userRole === "NGO" || userRole === "ADMIN") && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onDispatch?.(donation.id)}
              >
                <Truck size={14} /> Accept &amp; Dispatch
              </button>
            )}

          {donation.status === "DISPATCHED" &&
            (userRole === "VOLUNTEER" || userRole === "ADMIN") && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onUpdateStatus?.(donation.id, "PICKED_UP")}
              >
                Mark Picked Up
              </button>
            )}

          {donation.status === "PICKED_UP" &&
            (userRole === "VOLUNTEER" || userRole === "NGO" || userRole === "ADMIN") && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onUpdateStatus?.(donation.id, "DELIVERED")}
              >
                Confirm Delivered
              </button>
            )}
        </div>
      </div>
    </article>
  );
}
