export const DEMO_USERS = [
  {
    id: "demo-donor-1",
    name: "GreenLeaf Catering",
    email: "donor@foodbridge.org",
    role: "DONOR",
    organizationName: "GreenLeaf Kitchen & Events",
    address: "14 MG Road, Bengaluru",
    latitude: 12.9756,
    longitude: 77.6066,
  },
  {
    id: "demo-ngo-1",
    name: "Hope Kitchen Shelter",
    email: "ngo@foodbridge.org",
    role: "NGO",
    organizationName: "Hope Kitchen Shelter",
    address: "Indiranagar, Bengaluru",
    latitude: 12.9784,
    longitude: 77.6408,
    capacityKg: 250,
    currentLoadKg: 45,
    preferredCategories: ["COOKED_MEALS", "PRODUCE", "BAKERY"],
    dietarySupport: ["vegetarian", "vegan", "halal"],
  },
  {
    id: "demo-ngo-2",
    name: "Sunrise Community Trust",
    email: "sunrise@foodbridge.org",
    role: "NGO",
    organizationName: "Sunrise Community Trust",
    address: "Koramangala, Bengaluru",
    latitude: 12.9352,
    longitude: 77.6245,
    capacityKg: 180,
    currentLoadKg: 30,
    preferredCategories: ["GRAINS", "PACKAGED", "DAIRY"],
    dietarySupport: ["vegetarian"],
  },
  {
    id: "demo-vol-1",
    name: "Aarav Sharma",
    email: "volunteer@foodbridge.org",
    role: "VOLUNTEER",
    organizationName: "FoodBridge Fleet",
    address: "Ulsoor, Bengaluru",
    latitude: 12.9817,
    longitude: 77.6285,
    vehicleType: "REFRIGERATED_VAN",
    available: true,
  },
  {
    id: "demo-admin-1",
    name: "Platform Coordinator",
    email: "admin@foodbridge.org",
    role: "ADMIN",
    organizationName: "FoodBridge Ops",
    address: "Central Hub, Bengaluru",
    latitude: 12.9716,
    longitude: 77.5946,
  },
];

const now = Date.now();

export const DEMO_DONATIONS = [
  {
    id: "don-101",
    donorId: "demo-donor-1",
    donorName: "GreenLeaf Kitchen & Events",
    title: "Hot Veg Pulao & Dal Trays (Corporate Lunch Surplus)",
    description: "Freshly prepared, sealed gastronorm trays held at 65C.",
    category: "COOKED_MEALS",
    storageCondition: "HEATED_HOLDING",
    quantityKg: 36,
    servingsEstimate: 80,
    dietaryTags: ["vegetarian"],
    pickupAddress: "14 MG Road, Bengaluru",
    latitude: 12.9756,
    longitude: 77.6066,
    expiresAt: new Date(now + 2 * 3600 * 1000).toISOString(),
    urgencyScore: 89.5,
    riskLevel: "CRITICAL",
    priorityAction: "Immediate express dispatch (< 90 mins)",
    co2SavedKg: 111.6,
    status: "AVAILABLE",
    imageUrl: "",
  },
  {
    id: "don-102",
    donorId: "demo-donor-1",
    donorName: "FreshMart Supermarket",
    title: "Organic Bananas, Tomatoes & Leafy Greens",
    description: "Grade-A produce crates surplus from morning stock rotation.",
    category: "PRODUCE",
    storageCondition: "REFRIGERATED",
    quantityKg: 45,
    servingsEstimate: 100,
    dietaryTags: ["vegetarian", "vegan"],
    pickupAddress: "80 Feet Rd, Indiranagar, Bengaluru",
    latitude: 12.9719,
    longitude: 77.6412,
    expiresAt: new Date(now + 18 * 3600 * 1000).toISOString(),
    urgencyScore: 54.0,
    riskLevel: "MEDIUM",
    priorityAction: "Schedule same-day redistribution window",
    co2SavedKg: 81.0,
    status: "CLAIMED",
    claimedByNgoId: "demo-ngo-1",
    claimedByNgoName: "Hope Kitchen Shelter",
    imageUrl: "",
  },
  {
    id: "don-103",
    donorId: "demo-donor-1",
    donorName: "Artisan Bakehouse",
    title: "Whole Wheat Loaves & Multigrain Rolls",
    description: "Unsold end-of-day bakery batch packed in food-grade crates.",
    category: "BAKERY",
    storageCondition: "AMBIENT",
    quantityKg: 22.5,
    servingsEstimate: 50,
    dietaryTags: ["vegetarian"],
    pickupAddress: "Church Street, Bengaluru",
    latitude: 12.9749,
    longitude: 77.6039,
    expiresAt: new Date(now + 5 * 3600 * 1000).toISOString(),
    urgencyScore: 68.0,
    riskLevel: "HIGH",
    priorityAction: "Prioritize nearby NGO & volunteer assignment",
    co2SavedKg: 36.0,
    status: "DELIVERED",
    claimedByNgoId: "demo-ngo-1",
    claimedByNgoName: "Hope Kitchen Shelter",
    assignedVolunteerId: "demo-vol-1",
    assignedVolunteerName: "Aarav Sharma",
    imageUrl: "",
  },
];

export const DEMO_NOTIFICATIONS = [
  {
    id: "notif-1",
    recipientRole: "NGO",
    type: "NEW_DONATION",
    title: "CRITICAL Urgency Surplus: Hot Veg Pulao & Dal Trays",
    message: "GreenLeaf Kitchen posted 36 kg (80 meals). Immediate express dispatch (< 90 mins).",
    donationId: "don-101",
    severity: "HIGH",
    read: false,
    createdAt: new Date(now - 5 * 60 * 1000).toISOString(),
  },
  {
    id: "notif-2",
    recipientRole: "VOLUNTEER",
    type: "PICKUP_NEEDED",
    title: "Pickup Ready: Organic Bananas, Tomatoes & Leafy Greens",
    message: "Hope Kitchen Shelter claimed 45 kg from FreshMart Supermarket.",
    donationId: "don-102",
    severity: "HIGH",
    read: false,
    createdAt: new Date(now - 18 * 60 * 1000).toISOString(),
  },
];

export function computeLocalImpact(donations) {
  let totalKgRescued = 0;
  let mealsSaved = 0;
  let co2PreventedKg = 0;
  let activeDonations = 0;
  let deliveredDonations = 0;
  let criticalAlertsCount = 0;
  const categoryKgBreakdown = {};

  for (const d of donations) {
    if (["CLAIMED", "DISPATCHED", "PICKED_UP", "DELIVERED"].includes(d.status)) {
      totalKgRescued += Number(d.quantityKg || 0);
      mealsSaved += Number(d.servingsEstimate || 0);
      co2PreventedKg += Number(d.co2SavedKg || 0);
    }
    if (d.status === "DELIVERED") deliveredDonations += 1;
    else if (d.status !== "EXPIRED") {
      activeDonations += 1;
      if (d.riskLevel === "CRITICAL" || d.riskLevel === "HIGH") criticalAlertsCount += 1;
    }
    categoryKgBreakdown[d.category] = (categoryKgBreakdown[d.category] || 0) + Number(d.quantityKg || 0);
  }

  return {
    totalKgRescued: Math.round(totalKgRescued * 10) / 10,
    mealsSaved,
    co2PreventedKg: Math.round(co2PreventedKg * 10) / 10,
    waterSavedLiters: Math.round(totalKgRescued * 1050),
    economicValueUsd: Math.round(totalKgRescued * 3.85 * 100) / 100,
    totalDonations: donations.length,
    activeDonations,
    deliveredDonations,
    criticalAlertsCount,
    categoryKgBreakdown,
  };
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const r = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a))) * 100) / 100;
}
