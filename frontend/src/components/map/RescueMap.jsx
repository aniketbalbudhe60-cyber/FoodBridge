import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { MapPin, Navigation } from "lucide-react";

function escapeText(value) {
  const span = document.createElement("span");
  span.textContent = value ?? "";
  return span.innerHTML;
}

const emptyList = [];

function createPinIcon(color, label) {
  return L.divIcon({
    className: "foodbridge-map-pin",
    html: `<div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-100%);">
      <div style="width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
      <span style="background:rgba(255,255,255,0.95);color:#1E293B;font-size:11px;font-weight:600;padding:1px 6px;border-radius:6px;border:1px solid #cbd5e1;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.12);">${escapeText(label)}</span>
    </div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  if (!Number.isFinite(lat1) || !Number.isFinite(lng1) || !Number.isFinite(lat2) || !Number.isFinite(lng2)) {
    return null;
  }
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a))) * 100) / 100;
}

export default function RescueMap({
  donations = emptyList,
  ngos = emptyList,
  volunteers = emptyList,
  routes = emptyList,
  heightClass = "h-[420px]",
  onSelectDonation,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [12.9716, 77.5946],
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = [];

    donations.forEach((d) => {
      if (!Number.isFinite(d.latitude) || !Number.isFinite(d.longitude)) return;
      const color =
        d.riskLevel === "CRITICAL"
          ? "#dc2626"
          : d.riskLevel === "HIGH"
            ? "#F59E0B"
            : "#166534";
      const label = (d.foodTitle || d.title || "Surplus").slice(0, 20);
      const marker = L.marker([d.latitude, d.longitude], {
        icon: createPinIcon(color, label),
      }).addTo(group);

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.45;">
          <strong>${escapeText(d.foodTitle || d.title)}</strong><br/>
          Category: ${escapeText(d.foodCategory || d.category)}<br/>
          Quantity: ${escapeText(d.quantity)} ${escapeText(d.unit || "kg")}<br/>
          Status: ${escapeText(d.status)}<br/>
          Address: ${escapeText(d.pickupAddress)}
        </div>`
      );
      marker.on("click", () => onSelectDonation?.(d));
      bounds.push([d.latitude, d.longitude]);
    });

    ngos.forEach((n) => {
      if (!Number.isFinite(n.latitude) || !Number.isFinite(n.longitude)) return;
      const marker = L.marker([n.latitude, n.longitude], {
        icon: createPinIcon("#10B981", (n.organizationName || n.name || "NGO").slice(0, 18)),
      }).addTo(group);
      marker.bindPopup(
        `<div style="font-size:12px;">
          <strong>NGO: ${escapeText(n.organizationName || n.name)}</strong><br/>
          ${escapeText(n.address || "")}
        </div>`
      );
      bounds.push([n.latitude, n.longitude]);
    });

    volunteers.forEach((v) => {
      if (!Number.isFinite(v.latitude) || !Number.isFinite(v.longitude)) return;
      const marker = L.marker([v.latitude, v.longitude], {
        icon: createPinIcon("#2563eb", (v.name || "Volunteer").slice(0, 16)),
      }).addTo(group);
      marker.bindPopup(
        `<div style="font-size:12px;">
          <strong>Volunteer: ${escapeText(v.name)}</strong><br/>
          Vehicle: ${escapeText(v.vehicleType || "VAN")}
        </div>`
      );
      bounds.push([v.latitude, v.longitude]);
    });

    routes.forEach((r) => {
      if (
        Number.isFinite(r.fromLat) &&
        Number.isFinite(r.fromLng) &&
        Number.isFinite(r.toLat) &&
        Number.isFinite(r.toLng)
      ) {
        L.polyline(
          [
            [r.fromLat, r.fromLng],
            [r.toLat, r.toLng],
          ],
          { color: "#166534", weight: 3, dashArray: "6 6" }
        ).addTo(group);
      }
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [donations, ngos, volunteers, routes, onSelectDonation]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 font-semibold text-[#1E293B]">
          <Navigation className="w-4 h-4 text-[#166534]" />
          <span>Map key</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-red-600" /> Urgent Donation
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#166534]" /> Donation
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#10B981]" /> NGO
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-blue-600" /> Volunteer
          </span>
        </div>
      </div>
      <div ref={containerRef} className={`w-full ${heightClass} rounded-xl border border-slate-200`} />
    </div>
  );
}
