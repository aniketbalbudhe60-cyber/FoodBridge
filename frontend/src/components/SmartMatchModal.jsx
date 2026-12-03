import React from "react";
import { Sparkles, Truck, X } from "lucide-react";

export default function SmartMatchModal({ donation, matches, loading, onClose, onDispatchVolunteer }) {
  if (!donation) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="panel-title">
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Sparkles size={19} color="#0f766e" /> AI Smart Match &amp; Dispatch
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <p style={{ marginTop: 0, color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Matching optimal shelters and couriers for <strong>{donation.title}</strong> (
          {donation.quantityKg} kg).
        </p>

        {loading ? (
          <p>Computing geospatial &amp; spoilage-priority scores...</p>
        ) : (
          <>
            {matches?.spoilageAssessment && (
              <div
                style={{
                  padding: "0.85rem",
                  borderRadius: 12,
                  background: "var(--primary-soft)",
                  marginBottom: "1rem",
                  fontSize: "0.86rem",
                }}
              >
                <strong>AI Spoilage Score:</strong> {matches.spoilageAssessment.urgencyScore}/100 (
                {matches.spoilageAssessment.riskLevel}) &middot;{" "}
                {matches.spoilageAssessment.priorityAction}
              </div>
            )}

            <h3 style={{ fontSize: "0.95rem", marginBottom: "0.55rem" }}>Top Ranked NGOs</h3>
            {(matches?.recommendedNgos || []).length === 0 ? (
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                No registered NGOs available.
              </p>
            ) : (
              matches.recommendedNgos.map((ngo) => (
                <div key={ngo.ngoId} className="match-row">
                  <div>
                    <strong>{ngo.ngoName}</strong>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {ngo.distanceKm} km away &middot; ~{ngo.estimatedPickupMinutes} mins &middot;{" "}
                      {ngo.availableCapacityKg} kg free capacity
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--primary-dark)" }}>
                      {(ngo.reasons || []).join(" · ")}
                    </div>
                  </div>
                  <span className="pill live">{ngo.matchScore}% match</span>
                </div>
              ))
            )}

            <h3 style={{ fontSize: "0.95rem", margin: "1rem 0 0.55rem" }}>
              Nearest Available Volunteers
            </h3>
            {(matches?.recommendedVolunteers || []).length === 0 ? (
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                No available volunteers nearby.
              </p>
            ) : (
              matches.recommendedVolunteers.map((vol) => (
                <div key={vol.volunteerId} className="match-row">
                  <div>
                    <strong>{vol.volunteerName}</strong> ({vol.vehicleType})
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {vol.distanceToDonorKm} km to pickup &middot; ETA {vol.etaMinutes} mins
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span className="pill">{vol.dispatchScore} pts</span>
                    {onDispatchVolunteer && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onDispatchVolunteer(donation.id, vol.volunteerId)}
                      >
                        <Truck size={14} /> Dispatch
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
