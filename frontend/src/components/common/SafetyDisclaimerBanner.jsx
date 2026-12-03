import React from "react";
import { ShieldAlert } from "lucide-react";

export default function SafetyDisclaimerBanner() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3 text-sm text-amber-950">
      <ShieldAlert className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
      <div>
        <span className="font-semibold">Food Safety Notice:</span> FoodBridge facilitates
        surplus food connections using preparation time, storage condition, and expiry tracking,
        but <span className="font-semibold">FoodBridge is not a food safety certification authority</span>.
        Donors, NGOs, and volunteers must independently inspect food quality, temperature, and
        packaging prior to consumption.
      </div>
    </div>
  );
}
