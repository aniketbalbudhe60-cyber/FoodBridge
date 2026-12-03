"""Unit tests for FoodBridge AI engine and Flask endpoints."""

import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from engine import assess_spoilage_risk, forecast_impact, haversine_km, rank_ngo_matches


class TestAiEngine(unittest.TestCase):
    def test_critical_cooked_meals_ambient_urgency(self):
        result = assess_spoilage_risk(
            {
                "category": "COOKED_MEALS",
                "storageCondition": "AMBIENT",
                "hoursUntilExpiry": 1.5,
                "quantityKg": 25.0,
                "preparedHoursAgo": 2.0,
            }
        )
        self.assertGreaterEqual(result["urgencyScore"], 80.0)
        self.assertEqual(result["riskLevel"], "CRITICAL")
        self.assertEqual(result["mealsEquivalent"], round(25.0 / 0.45))

    def test_low_risk_frozen_grains(self):
        result = assess_spoilage_risk(
            {
                "category": "GRAINS",
                "storageCondition": "FROZEN",
                "hoursUntilExpiry": 240.0,
                "quantityKg": 15.0,
            }
        )
        self.assertLess(result["urgencyScore"], 35.0)
        self.assertEqual(result["riskLevel"], "LOW")

    def test_smart_match_prefers_closer_capable_ngo(self):
        payload = {
            "donation": {
                "latitude": 12.9716,
                "longitude": 77.5946,
                "category": "COOKED_MEALS",
                "quantityKg": 20.0,
                "hoursUntilExpiry": 2.0,
                "storageCondition": "HEATED_HOLDING",
                "dietaryTags": ["vegetarian"],
            },
            "ngos": [
                {
                    "id": "ngo-far",
                    "name": "Far Shelter",
                    "latitude": 13.0827,
                    "longitude": 77.7000,
                    "capacityKg": 100.0,
                    "currentLoadKg": 20.0,
                    "preferredCategories": ["COOKED_MEALS"],
                    "dietarySupport": ["vegetarian"],
                },
                {
                    "id": "ngo-near",
                    "name": "Hope Kitchen",
                    "latitude": 12.9780,
                    "longitude": 77.6010,
                    "capacityKg": 80.0,
                    "currentLoadKg": 10.0,
                    "preferredCategories": ["COOKED_MEALS"],
                    "dietarySupport": ["vegetarian", "vegan"],
                },
            ],
            "volunteers": [
                {
                    "id": "vol-1",
                    "name": "Aarav",
                    "latitude": 12.9750,
                    "longitude": 77.5980,
                    "available": True,
                    "vehicleType": "VAN",
                }
            ],
        }
        result = rank_ngo_matches(payload)
        self.assertEqual(result["recommendedNgos"][0]["ngoId"], "ngo-near")
        self.assertGreater(
            result["recommendedNgos"][0]["matchScore"],
            result["recommendedNgos"][1]["matchScore"],
        )
        self.assertEqual(result["recommendedVolunteers"][0]["volunteerId"], "vol-1")

    def test_impact_forecast(self):
        impact = forecast_impact({"categoryKg": {"COOKED_MEALS": 45.0, "PRODUCE": 45.0}})
        self.assertEqual(impact["totalKgRescued"], 90.0)
        self.assertEqual(impact["mealsSaved"], 200)
        self.assertGreater(impact["co2PreventedKg"], 200.0)

    def test_haversine_zero_for_same_point(self):
        self.assertEqual(haversine_km(28.6139, 77.2090, 28.6139, 77.2090), 0.0)


try:
    from app import create_app

    HAS_FLASK = True
except ImportError:
    HAS_FLASK = False


@unittest.skipUnless(HAS_FLASK, "Flask not installed in current Python interpreter")
class TestFlaskApi(unittest.TestCase):
    def setUp(self):
        self.client = create_app().test_client()

    def test_health_endpoint(self):
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.get_json()["status"], "UP")

    def test_spoilage_risk_endpoint(self):
        resp = self.client.post(
            "/api/ai/spoilage-risk",
            json={"category": "DAIRY", "storageCondition": "AMBIENT", "hoursUntilExpiry": 2, "quantityKg": 12},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn("urgencyScore", resp.get_json())


if __name__ == "__main__":
    unittest.main()
