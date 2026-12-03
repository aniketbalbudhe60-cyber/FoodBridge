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

  useEffect(() => {
    Promise.all([
      donationApi.list({ status: "AVAILABLE" }),
      userApi.ngos(),
      userApi.volunteers(),
    ])
      .then(([d, n, v]) => {
        setDonations(d.items || d || []);
        setNgos(n || []);
        setVolunteers(v || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Live Food Redistribution Map</h1>
          <p className="text-sm text-slate-600 mt-1">
            Explore active food donation pickup points, verified NGOs, and available volunteer
            couriers using OpenStreetMap.
          </p>
        </div>

        {loading ? (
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
