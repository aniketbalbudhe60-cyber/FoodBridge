import React, { useEffect, useState } from "react";
import Navbar from "../components/common/Navbar";
import RescueMap from "../components/map/RescueMap";
import SkeletonCard from "../components/common/SkeletonCard";
import { donationApi, userApi } from "../services/api";

export default function MapPage() {
  const [donations, setDonations] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      donationApi.list({ status: "AVAILABLE" }),
      userApi.ngos(),
      userApi.volunteers(),
    ])
      .then(([d, n, v]) => {
        if (!active) return;
        setDonations(d.items || d || []);
        setNgos(n || []);
        setVolunteers(v || []);
      })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Food map</h1>
          <p className="text-sm text-slate-600 mt-1">
            Select a marker to see pickup details, local NGOs or volunteer couriers.
          </p>
        </div>

        {failed ? (
          <div role="alert" className="rounded-xl bg-white border p-6 text-center">
            <p>We couldn’t load the food map. Check your connection and try again.</p>
            <button className="mt-4 rounded-xl bg-[#166534] px-5 py-3 text-white"
              onClick={() => {
                setLoading(true);
                setFailed(false);
                setAttempt(value => value + 1);
              }}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <SkeletonCard count={2} />
        ) : (
          <RescueMap
            donations={donations}
            ngos={ngos}
            volunteers={volunteers}
            heightClass="h-[520px]"
            onSelectDonation={setSelected}
          />
        )}

        {selected && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm text-sm">
            <div className="font-bold text-base text-[#1E293B]">{selected.foodTitle}</div>
            <div className="text-slate-600 mt-1">
              {selected.quantity} {selected.unit} &middot; {selected.foodCategory} &middot; Pickup:{" "}
              {selected.pickupAddress}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
