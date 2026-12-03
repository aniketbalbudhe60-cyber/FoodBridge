"""Flask microservice exposing FoodBridge AI endpoints."""

from __future__ import annotations

import os
from flask import Flask, jsonify, request
from flask_cors import CORS

from engine import assess_spoilage_risk, forecast_impact, rank_ngo_matches


def create_app() -> Flask:
    app = Flask(__name__)
    origins = os.getenv("ALLOWED_ORIGINS", "*").split(",")
    CORS(app, resources={r"/api/*": {"origins": origins}, r"/health": {"origins": "*"}})

    @app.get("/health")
    def health():
        return jsonify({"status": "UP", "service": "foodbridge-ai", "version": "1.0.0"}), 200

    @app.post("/api/ai/spoilage-risk")
    def spoilage_risk():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON payload"}), 400
        return jsonify(assess_spoilage_risk(data)), 200

    @app.post("/api/ai/smart-match")
    def smart_match():
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or "donation" not in data:
            return jsonify({"error": "Payload must include a 'donation' object"}), 400
        return jsonify(rank_ngo_matches(data)), 200

    @app.post("/api/ai/impact-forecast")
    def impact_forecast():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON payload"}), 400
        return jsonify(forecast_impact(data)), 200

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5001"))
    app.run(host="0.0.0.0", port=port, debug=os.getenv("FLASK_ENV") == "development")
