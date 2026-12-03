"""Core FoodBridge AI scoring, geospatial matching, and impact forecasting logic."""

from __future__ import annotations

import math
from typing import Any

CATEGORY_PROFILES: dict[str, dict[str, float]] = {
    "COOKED_MEALS": {"base_perishability": 1.35, "ideal_window_h": 6.0, "co2_per_kg": 3.1},
    "DAIRY": {"base_perishability": 1.25, "ideal_window_h": 18.0, "co2_per_kg": 3.4},
    "PRODUCE": {"base_perishability": 1.10, "ideal_window_h": 36.0, "co2_per_kg": 1.8},
    "BAKERY": {"base_perishability": 1.00, "ideal_window_h": 24.0, "co2_per_kg": 1.6},
    "BEVERAGES": {"base_perishability": 0.65, "ideal_window_h": 96.0, "co2_per_kg": 1.2},
    "GRAINS": {"base_perishability": 0.45, "ideal_window_h": 240.0, "co2_per_kg": 1.4},
    "PACKAGED": {"base_perishability": 0.50, "ideal_window_h": 168.0, "co2_per_kg": 2.0},
}

STORAGE_MULTIPLIERS: dict[str, float] = {
    "AMBIENT": 1.30,
    "HEATED_HOLDING": 1.15,
    "REFRIGERATED": 0.80,
    "FROZEN": 0.45,
}

MEAL_WEIGHT_KG = 0.45
WATER_LITERS_PER_KG = 1050.0
ECONOMIC_VALUE_USD_PER_KG = 3.85


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate great-circle distance in kilometers between two coordinates."""
    radius_km = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return round(radius_km * c, 2)


def assess_spoilage_risk(payload: dict[str, Any]) -> dict[str, Any]:
    """Compute urgency score (0-100), risk tier, and rescue recommendations."""
    category = str(payload.get("category", "COOKED_MEALS")).upper()
    storage = str(payload.get("storageCondition", "REFRIGERATED")).upper()
    hours_left = max(0.0, float(payload.get("hoursUntilExpiry", 12.0)))
    quantity_kg = max(0.1, float(payload.get("quantityKg", 10.0)))
    prepared_hours_ago = max(0.0, float(payload.get("preparedHoursAgo", 0.0)))

    profile = CATEGORY_PROFILES.get(category, CATEGORY_PROFILES["COOKED_MEALS"])
    storage_factor = STORAGE_MULTIPLIERS.get(storage, 1.0)

    # Effective safe hours shrink for perishable categories or warm storage,
    # and expand for shelf-stable categories or frozen storage.
    effective_safe_hours = hours_left / (profile["base_perishability"] * storage_factor)

    if hours_left <= 1.0:
        time_pressure = 96.0
    elif hours_left <= 3.0 and profile["base_perishability"] >= 0.8:
        time_pressure = 84.0
    else:
        time_pressure = 100.0 * math.exp(-0.065 * effective_safe_hours)

    age_penalty = min(15.0, prepared_hours_ago * 1.5 * profile["base_perishability"])
    volume_bonus = min(6.0, math.log1p(quantity_kg) * 1.3)

    raw_score = time_pressure + age_penalty + volume_bonus
    urgency_score = round(min(100.0, max(5.0, raw_score)), 1)

    if urgency_score >= 80.0:
        risk_level = "CRITICAL"
        priority_action = "Immediate express dispatch (< 90 mins)"
    elif urgency_score >= 60.0:
        risk_level = "HIGH"
        priority_action = "Prioritize nearby NGO & volunteer assignment"
    elif urgency_score >= 35.0:
        risk_level = "MEDIUM"
        priority_action = "Schedule same-day redistribution window"
    else:
        risk_level = "LOW"
        priority_action = "Standard batch routing eligible"

    meals_equivalent = max(1, round(quantity_kg / MEAL_WEIGHT_KG))
    co2_saved_kg = round(quantity_kg * profile["co2_per_kg"], 2)

    return {
        "urgencyScore": urgency_score,
        "riskLevel": risk_level,
        "priorityAction": priority_action,
        "effectiveSafeHours": round(max(0.5, hours_left / storage_factor), 1),
        "mealsEquivalent": meals_equivalent,
        "co2SavedKg": co2_saved_kg,
        "factors": {
            "category": category,
            "storageCondition": storage,
            "perishabilityWeight": profile["base_perishability"],
            "storageMultiplier": storage_factor,
        },
    }


def rank_ngo_matches(payload: dict[str, Any]) -> dict[str, Any]:
    """Rank NGOs and optional volunteers for a donation using multi-factor scoring."""
    donation = payload.get("donation", {})
    ngos = payload.get("ngos", [])
    volunteers = payload.get("volunteers", [])

    spoilage = assess_spoilage_risk(donation)
    urgency_score = spoilage["urgencyScore"]
    d_lat = float(donation.get("latitude", 0.0))
    d_lng = float(donation.get("longitude", 0.0))
    d_qty = max(0.5, float(donation.get("quantityKg", 10.0)))
    d_cat = str(donation.get("category", "COOKED_MEALS")).upper()
    d_tags = {str(t).lower() for t in donation.get("dietaryTags", [])}

    ranked_ngos: list[dict[str, Any]] = []
    for ngo in ngos:
        n_lat = float(ngo.get("latitude", 0.0))
        n_lng = float(ngo.get("longitude", 0.0))
        distance_km = haversine_km(d_lat, d_lng, n_lat, n_lng)

        capacity_kg = max(1.0, float(ngo.get("capacityKg", 100.0)))
        current_load_kg = max(0.0, float(ngo.get("currentLoadKg", 0.0)))
        available_capacity = max(0.0, capacity_kg - current_load_kg)
        capacity_ratio = min(1.0, available_capacity / d_qty)

        # High urgency donations penalize distance more steeply.
        decay_rate = 0.14 if urgency_score >= 70.0 else 0.08
        proximity_score = 100.0 * math.exp(-decay_rate * distance_km)
        capacity_score = 100.0 * capacity_ratio

        preferred_cats = {str(c).upper() for c in ngo.get("preferredCategories", [])}
        category_score = 100.0 if (not preferred_cats or d_cat in preferred_cats) else 45.0

        ngo_dietary = {str(t).lower() for t in ngo.get("dietarySupport", [])}
        dietary_score = 100.0 if (not d_tags or d_tags.issubset(ngo_dietary) or not ngo_dietary) else 65.0

        match_score = round(
            0.42 * proximity_score
            + 0.28 * capacity_score
            + 0.18 * category_score
            + 0.12 * dietary_score,
            1,
        )

        reasons: list[str] = []
        if distance_km <= 5.0:
            reasons.append(f"Close proximity ({distance_km} km)")
        else:
            reasons.append(f"Distance {distance_km} km")

        if capacity_ratio >= 1.0:
            reasons.append(f"Full capacity available ({round(available_capacity, 1)} kg free)")
        elif capacity_ratio > 0.4:
            reasons.append(f"Partial capacity ({round(available_capacity, 1)} kg free)")
        else:
            reasons.append("Limited remaining cold/shelf capacity")

        if d_cat in preferred_cats:
            reasons.append(f"Actively requests {d_cat.replace('_', ' ').lower()}")

        est_minutes = max(8, round((distance_km / 26.0) * 60 + 8))

        ranked_ngos.append(
            {
                "ngoId": ngo.get("id") or ngo.get("ngoId"),
                "ngoName": ngo.get("name") or ngo.get("ngoName", "Partner NGO"),
                "matchScore": match_score,
                "distanceKm": distance_km,
                "estimatedPickupMinutes": est_minutes,
                "availableCapacityKg": round(available_capacity, 1),
                "capacityFitRatio": round(capacity_ratio, 2),
                "reasons": reasons,
            }
        )

    ranked_ngos.sort(key=lambda item: item["matchScore"], reverse=True)

    ranked_volunteers: list[dict[str, Any]] = []
    for vol in volunteers:
        if not vol.get("available", True):
            continue
        v_lat = float(vol.get("latitude", 0.0))
        v_lng = float(vol.get("longitude", 0.0))
        to_donor_km = haversine_km(v_lat, v_lng, d_lat, d_lng)
        eta_min = max(5, round((to_donor_km / 28.0) * 60 + 4))
        ranked_volunteers.append(
            {
                "volunteerId": vol.get("id") or vol.get("volunteerId"),
                "volunteerName": vol.get("name", "Volunteer Courier"),
                "vehicleType": vol.get("vehicleType", "VAN"),
                "distanceToDonorKm": to_donor_km,
                "etaMinutes": eta_min,
                "dispatchScore": round(max(10.0, 100.0 * math.exp(-0.12 * to_donor_km)), 1),
            }
        )
    ranked_volunteers.sort(key=lambda item: item["dispatchScore"], reverse=True)

    return {
        "spoilageAssessment": spoilage,
        "recommendedNgos": ranked_ngos,
        "recommendedVolunteers": ranked_volunteers,
    }


def forecast_impact(payload: dict[str, Any]) -> dict[str, Any]:
    """Compute environmental and social impact metrics from rescued food volumes."""
    total_kg = max(0.0, float(payload.get("totalKgRescued", 0.0)))
    category_breakdown: dict[str, float] = payload.get("categoryKg", {})

    if category_breakdown:
        computed_kg = sum(max(0.0, float(v)) for v in category_breakdown.values())
        if total_kg <= 0.0:
            total_kg = computed_kg
        co2_kg = sum(
            max(0.0, float(v))
            * CATEGORY_PROFILES.get(str(cat).upper(), CATEGORY_PROFILES["COOKED_MEALS"])["co2_per_kg"]
            for cat, v in category_breakdown.items()
        )
    else:
        co2_kg = total_kg * 2.45

    meals_saved = round(total_kg / MEAL_WEIGHT_KG)
    water_saved_liters = round(total_kg * WATER_LITERS_PER_KG)
    economic_value_usd = round(total_kg * ECONOMIC_VALUE_USD_PER_KG, 2)

    return {
        "totalKgRescued": round(total_kg, 2),
        "mealsSaved": meals_saved,
        "co2PreventedKg": round(co2_kg, 2),
        "waterSavedLiters": water_saved_liters,
        "economicValueUsd": economic_value_usd,
    }
