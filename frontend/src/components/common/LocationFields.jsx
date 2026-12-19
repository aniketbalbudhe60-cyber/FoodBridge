import React, { useState } from "react";
import { LocateFixed } from "lucide-react";

export default function LocationFields({ form, setForm, registration = false }) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  function locate() {
    const unavailable = () => {
      setError("Location unavailable. Enter the coordinates manually.");
      setLocating(false);
    };
    if (!navigator.geolocation) return unavailable();
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setForm(current => ({
        ...current,
        latitude: coords.latitude.toFixed(4),
        longitude: coords.longitude.toFixed(4),
      }));
      setLocating(false);
    }, unavailable, { timeout: 10000 });
  }

  return (
    <fieldset className="sm:col-span-2 text-sm space-y-2">
      <legend className="font-semibold">{registration ? "Map location" : "Pickup location"}</legend>
      <p className="text-xs leading-relaxed text-slate-600">
        {registration && "The default is central Bengaluru. "}
        Choose a public meeting point. NGO, volunteer and pickup locations can appear on the public food map.
      </p>
      <button type="button" className="inline-flex items-center gap-2 font-semibold text-[#166534] py-1"
        disabled={locating} onClick={locate}>
        <LocateFixed size={16} /> {locating ? "Finding location…" : "Use my current location"}
      </button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        {["latitude", "longitude"].map((key, index) => (
          <label key={key} className="text-xs font-semibold text-slate-700">
            {index ? "Longitude" : "Latitude"}
            <input type="number" required step="any" min={index ? -180 : -90} max={index ? 180 : 90}
              value={form[key]} readOnly={locating}
              onChange={e => setForm({ ...form, [key]: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-normal" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
