import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, HandHeart, Leaf, MapPin, PackageOpen, Truck } from "lucide-react";
import Navbar from "../components/common/Navbar";
import { getDashboardPathForRole, useAuth } from "../context/AuthContext";
import groceries from "./groceries.svg";

const steps = [
  [PackageOpen, "List extra food", "Donors share what’s available, how it’s stored and when it needs to be picked up.", "bg-[#fff0d3] text-[#a6530d]"],
  [Truck, "Arrange pickup", "A local NGO requests the food and coordinates pickup with a volunteer.", "bg-[#e2f2df] text-[#236143]"],
  [HandHeart, "Share a meal", "NGOs announce distributions so people nearby can find food and request a share.", "bg-[#ffe5da] text-[#ac472a]"],
];

export default function LandingPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-white text-[#153f30]">
      <Navbar />
      <main>
        <section className="bg-[#fcf8ed]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid md:grid-cols-2 items-center gap-4 py-10 lg:py-14">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#35704a]">
                <Leaf size={18} /> Community food rescue
              </p>
              <h1 className="mt-5 font-extrabold font-sans text-[clamp(2.45rem,5.15vw,4.75rem)] leading-[1.08] tracking-[-.055em]">
                Share food.<br />
                <span className="text-[#248154]">Feed neighbors.</span>
              </h1>
              <p className="mt-5 max-w-[30rem] text-base lg:text-lg leading-relaxed text-[#475e53]">
                Connect with local NGOs and volunteers to turn surplus food into meals for people in your community.
              </p>
              <div className="mt-7 flex flex-wrap gap-3 text-sm sm:text-base font-bold">
                <Link to={user ? getDashboardPathForRole(user.role) : "/register?role=DONOR"}
                  className="flex items-center gap-2 rounded-full bg-[#166534] text-white px-5 sm:px-6 py-3.5 hover:bg-[#124c2a]">
                  {user ? "My dashboard" : "Donate food"} <ArrowRight size={18} />
                </Link>
                <Link to={user ? "/map" : "/register?role=RECEIVER"}
                  className="flex items-center gap-2 rounded-full border border-[#166534] text-[#166534] px-5 sm:px-6 py-3.5 hover:bg-white">
                  <MapPin size={18} /> {user ? "Food map" : "Find food"}
                </Link>
              </div>
              {!user && (
                <div className="flex flex-wrap items-center gap-3 mt-6 text-sm font-semibold text-[#246046] underline-offset-4">
                  <Link className="underline" to="/register?role=VOLUNTEER">Become a volunteer</Link>
                  <span aria-hidden="true">·</span>
                  <Link className="underline" to="/register?role=NGO">Register an NGO</Link>
                </div>
              )}
            </div>
            <img src={groceries} width="560" height="438" alt="" className="w-full max-w-[340px] md:max-w-[560px] justify-self-center" />
          </div>
        </section>

        <section className="max-w-6xl px-6 mx-auto py-12 lg:py-16">
          <h2 className="text-center text-3xl sm:text-4xl font-bold">How FoodBridge works</h2>
          <ol className="grid md:grid-cols-3 gap-9 mt-10 text-center">
            {steps.map(([Icon, title, description, color]) => (
              <li key={title}>
                <div className={`grid place-items-center rounded-full mx-auto w-16 h-16 ${color}`}>
                  <Icon size={30} strokeWidth={1.8} />
                </div>
                <h3 className="text-xl font-bold mt-4">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-[18rem] mx-auto">{description}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="border-t flex flex-wrap gap-5 items-center justify-between max-w-7xl mx-auto px-6 py-7 text-sm">
        <p className="text-slate-600">Donors and NGOs share responsibility for food safety. FoodBridge does not certify food.</p>
        <Link to="/impact" className="inline-flex items-center gap-2 font-bold hover:underline">Our impact <ArrowRight size={16} /></Link>
      </footer>
    </div>
  );
}
