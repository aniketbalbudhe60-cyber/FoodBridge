import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Navigation, ShieldCheck, Truck } from "lucide-react";

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

const RISK_COLORS = {
  CRITICAL: "#dc2626",
  HIGH: "#ea580c",
  MEDIUM: "#d97706",
  LOW: "#059669",
};

export default function RescueMap({ donations, ngos, volunteers, onSelectDonation }) {
  const mapRef = useRef(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [googleReady, setGoogleReady] = useState(false);

  useEffect(() => {
    if (!GOOGLE_MAPS_KEY) return;
    if (window.google?.maps) {
      setGoogleReady(true);
      return;
    }
    const existing = document.getElementById("google-maps-script");
    if (existing) return;

    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}`;
    script.async = true;
    script.onload = () => setGoogleReady(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!googleReady || !mapRef.current || !window.google?.maps) return;
    const center = donations[0]
      ? { lat: donations[0].latitude || 12.9716, lng: donations[0].longitude || 77.5946 }
      : { lat: 12.9716, lng: 77.5946 };
    const map = new window.google.maps.Map(mapRef.current, {
      center,
      zoom: 12,
      mapTypeControl: false,
      streetViewControl: false,
    });

    donations.forEach((d) => {
      const marker = new window.google.maps.Marker({
        position: { lat: d.latitude, lng: d.longitude },
        map,
        title: `${d.title} (${d.riskLevel})`,
      });
      marker.addListener("click", () => {
        setSelectedItem({ kind: "DONATION", data: d });
        onSelectDonation?.(d);
      });
    });

    ngos.forEach((n) => {
      new window.google.maps.Marker({
        position: { lat: n.latitude, lng: n.longitude },
        map,
        title: `NGO: ${n.organizationName || n.name}`,
        icon: "https://maps.google.com/mapfiles/ms/icons/green-dot.png",
      });
    });

    volunteers.forEach((v) => {
      new window.google.maps.Marker({
        position: { lat: v.latitude, lng: v.longitude },
        map,
        title: `Volunteer: ${v.name}`,
        icon: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png",
      });
    });
  }, [googleReady, donations, ngos, volunteers, onSelectDonation]);

  const points = useMemo(() => {
    const all = [
      ...donations.map((d) => ({ kind: "DONATION", lat: d.latitude, lng: d.longitude, data: d })),
      ...ngos.map((n) => ({ kind: "NGO", lat: n.latitude, lng: n.longitude, data: n })),
      ...volunteers.map((v) => ({ kind: "VOLUNTEER", lat: v.latitude, lng: v.longitude, data: v })),
    ].filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));

    if (all.length === 0) return [];
    const lats = all.map((p) => p.lat);
    const lngs = all.map((p) => p.lng);
    const minLat = Math.min(...lats) - 0.015;
    const maxLat = Math.max(...lats) + 0.015;
    const minLng = Math.min(...lngs) - 0.015;
    const maxLng = Math.max(...lngs) + 0.015;

    return all.map((p) => ({
      ...p,
      x: ((p.lng - minLng) / Math.max(0.001, maxLng - minLng)) * 84 + 8,
      y: (1 - (p.lat - minLat) / Math.max(0.001, maxLat - minLat)) * 78 + 11,
    }));
  }, [donations, ngos, volunteers]);

  const donationPts = points.filter((p) => p.kind === "DONATION");
  const ngoPts = points.filter((p) => p.kind === "NGO");

  return (
    <div className="panel">
      <div className="panel-title">
        <h2>Live Geospatial Rescue Map</h2>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.78rem" }}>
          <span className="pill">
            <MapPin size={13} color="#dc2626" /> Surplus Pickup
          </span>
          <span className="pill">
            <ShieldCheck size={13} color="#0f766e" /> NGO Shelter
          </span>
          <span className="pill">
            <Truck size={13} color="#2563eb" /> Volunteer Fleet
          </span>
        </div>
      </div>

      {GOOGLE_MAPS_KEY ? (
        <div ref={mapRef} className="map-container" />
      ) : (
        <div className="map-container">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{ width: "100%", height: "100%", display: "block" }}
          >
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#dce8df" strokeWidth="0.35" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />

            {/* Route arcs between claimed donations and nearest NGO */}
            {donationPts.map((dp) => {
              const target =
                ngoPts.find((np) => np.data.id === dp.data.claimedByNgoId) || ngoPts[0];
              if (!target) return null;
              return (
                <line
                  key={`route-${dp.data.id}`}
                  x1={dp.x}
                  y1={dp.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={dp.data.status === "AVAILABLE" ? "#94a3b8" : "#0f766e"}
                  strokeWidth="0.55"
                  strokeDasharray={dp.data.status === "AVAILABLE" ? "1.4 1.4" : "none"}
                />
              );
            })}

            {points.map((pt, idx) => {
              const isDonation = pt.kind === "DONATION";
              const isNgo = pt.kind === "NGO";
              const fill = isDonation
                ? RISK_COLORS[pt.data.riskLevel] || "#0f766e"
                : isNgo
                  ? "#0f766e"
                  : "#2563eb";
              const label = isDonation
                ? pt.data.title.slice(0, 22)
                : isNgo
                  ? pt.data.organizationName || pt.data.name
                  : pt.data.name;

              return (
                <g
                  key={`${pt.kind}-${pt.data.id || idx}`}
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setSelectedItem(pt);
                    if (isDonation) onSelectDonation?.(pt.data);
                  }}
                >
                  {isDonation && pt.data.riskLevel === "CRITICAL" && (
                    <circle cx={pt.x} cy={pt.y} r="3.8" fill={fill} opacity="0.22" />
                  )}
                  <circle cx={pt.x} cy={pt.y} r="2.1" fill={fill} stroke="#fff" strokeWidth="0.6" />
                  <text
                    x={pt.x + 2.6}
                    y={pt.y + 0.8}
                    fontSize="2.5"
                    fontWeight="600"
                    fill="#143325"
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div
            style={{
              position: "absolute",
              bottom: 10,
              left: 10,
              background: "rgba(255,255,255,0.92)",
              padding: "0.38rem 0.7rem",
              borderRadius: 8,
              fontSize: "0.75rem",
              border: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
            }}
          >
            <Navigation size={13} color="#0f766e" />
            Interactive Map Preview (add <code>VITE_GOOGLE_MAPS_API_KEY</code> for live Google Maps)
          </div>
        </div>
      )}

      {selectedItem && (
        <div
          style={{
            marginTop: "0.85rem",
            padding: "0.75rem 0.95rem",
            borderRadius: 10,
            background: "var(--surface-alt)",
            border: "1px solid var(--border)",
            fontSize: "0.85rem",
          }}
        >
          {selectedItem.kind === "DONATION" ? (
            <div>
              <strong>{selectedItem.data.title}</strong> &middot; {selectedItem.data.quantityKg} kg (
              {selectedItem.data.riskLevel} risk) &middot; {selectedItem.data.pickupAddress}
            </div>
          ) : (
            <div>
              <strong>{selectedItem.data.organizationName || selectedItem.data.name}</strong> (
              {selectedItem.kind}) &middot; {selectedItem.data.address}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
