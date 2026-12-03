package com.foodbridge.service;

import com.foodbridge.dto.DonationDtos.NgoMatchDto;
import com.foodbridge.dto.DonationDtos.SmartMatchResponse;
import com.foodbridge.dto.DonationDtos.SpoilageAssessmentDto;
import com.foodbridge.dto.DonationDtos.VolunteerMatchDto;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.StorageCondition;
import com.foodbridge.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AiClientService {

    private static final Logger log = LoggerFactory.getLogger(AiClientService.class);
    private final RestClient restClient;

    public AiClientService(@Value("${foodbridge.ai.service-url:http://localhost:5001}") String aiServiceUrl) {
        String normalized = (aiServiceUrl.startsWith("http://") || aiServiceUrl.startsWith("https://"))
                ? aiServiceUrl
                : "http://" + aiServiceUrl;
        this.restClient = RestClient.builder().baseUrl(normalized).build();
    }

    public SpoilageAssessmentDto assessSpoilageRisk(
            FoodCategory category,
            StorageCondition storageCondition,
            double hoursUntilExpiry,
            double quantityKg,
            double preparedHoursAgo) {
        Map<String, Object> body = Map.of(
                "category", category.name(),
                "storageCondition", storageCondition.name(),
                "hoursUntilExpiry", hoursUntilExpiry,
                "quantityKg", quantityKg,
                "preparedHoursAgo", preparedHoursAgo
        );
        try {
            SpoilageAssessmentDto response = restClient.post()
                    .uri("/api/ai/spoilage-risk")
                    .body(body)
                    .retrieve()
                    .body(SpoilageAssessmentDto.class);
            if (response != null) {
                return response;
            }
        } catch (Exception ex) {
            log.warn("AI service unavailable for spoilage-risk ({}); using local fallback", ex.getMessage());
        }
        return fallbackSpoilageAssessment(category, storageCondition, hoursUntilExpiry, quantityKg);
    }

    public SmartMatchResponse computeSmartMatches(FoodDonation donation, List<User> ngos, List<User> volunteers) {
        double hoursLeft = Math.max(0.5, Duration.between(Instant.now(), donation.getExpiresAt()).toMinutes() / 60.0);

        Map<String, Object> donationMap = new HashMap<>();
        donationMap.put("latitude", donation.getLatitude());
        donationMap.put("longitude", donation.getLongitude());
        donationMap.put("category", donation.getCategory().name());
        donationMap.put("storageCondition", donation.getStorageCondition().name());
        donationMap.put("quantityKg", donation.getQuantityKg());
        donationMap.put("hoursUntilExpiry", hoursLeft);
        donationMap.put("dietaryTags", donation.getDietaryTags());

        List<Map<String, Object>> ngoMaps = ngos.stream().map(ngo -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", ngo.getId());
            m.put("name", ngo.getOrganizationName() != null ? ngo.getOrganizationName() : ngo.getName());
            m.put("latitude", ngo.getLatitude());
            m.put("longitude", ngo.getLongitude());
            m.put("capacityKg", ngo.getCapacityKg());
            m.put("currentLoadKg", ngo.getCurrentLoadKg());
            m.put("preferredCategories", ngo.getPreferredCategories().stream().map(Enum::name).toList());
            m.put("dietarySupport", ngo.getDietarySupport());
            return m;
        }).toList();

        List<Map<String, Object>> volMaps = volunteers.stream().map(vol -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", vol.getId());
            m.put("name", vol.getName());
            m.put("latitude", vol.getLatitude());
            m.put("longitude", vol.getLongitude());
            m.put("available", vol.isAvailable());
            m.put("vehicleType", vol.getVehicleType());
            return m;
        }).toList();

        Map<String, Object> payload = Map.of(
                "donation", donationMap,
                "ngos", ngoMaps,
                "volunteers", volMaps
        );

        try {
            SmartMatchResponse response = restClient.post()
                    .uri("/api/ai/smart-match")
                    .body(payload)
                    .retrieve()
                    .body(SmartMatchResponse.class);
            if (response != null) {
                return response;
            }
        } catch (Exception ex) {
            log.warn("AI service unavailable for smart-match ({}); using local fallback", ex.getMessage());
        }
        return fallbackSmartMatch(donation, ngos, volunteers, hoursLeft);
    }

    private SpoilageAssessmentDto fallbackSpoilageAssessment(
            FoodCategory category,
            StorageCondition storage,
            double hoursUntilExpiry,
            double quantityKg) {
        double perishability = switch (category) {
            case COOKED_MEALS -> 1.35;
            case DAIRY -> 1.25;
            case PRODUCE -> 1.10;
            case BAKERY -> 1.00;
            case BEVERAGES -> 0.65;
            case PACKAGED -> 0.50;
            case GRAINS -> 0.45;
        };
        double storageFactor = switch (storage) {
            case AMBIENT -> 1.30;
            case HEATED_HOLDING -> 1.15;
            case REFRIGERATED -> 0.80;
            case FROZEN -> 0.45;
        };
        double safeHours = hoursUntilExpiry / (perishability * storageFactor);
        double score = hoursUntilExpiry <= 1.0 ? 96.0
                : (hoursUntilExpiry <= 3.0 && perishability >= 0.8 ? 84.0 : 100.0 * Math.exp(-0.065 * safeHours));
        score = Math.round(Math.min(100.0, Math.max(5.0, score)) * 10.0) / 10.0;

        String risk = score >= 80.0 ? "CRITICAL" : score >= 60.0 ? "HIGH" : score >= 35.0 ? "MEDIUM" : "LOW";
        String action = switch (risk) {
            case "CRITICAL" -> "Immediate express dispatch (< 90 mins)";
            case "HIGH" -> "Prioritize nearby NGO & volunteer assignment";
            case "MEDIUM" -> "Schedule same-day redistribution window";
            default -> "Standard batch routing eligible";
        };
        int meals = Math.max(1, (int) Math.round(quantityKg / 0.45));
        double co2 = Math.round(quantityKg * 2.5 * 100.0) / 100.0;
        return new SpoilageAssessmentDto(score, risk, action, Math.round(safeHours * 10.0) / 10.0, meals, co2);
    }

    private SmartMatchResponse fallbackSmartMatch(
            FoodDonation donation,
            List<User> ngos,
            List<User> volunteers,
            double hoursLeft) {
        SpoilageAssessmentDto spoilage = fallbackSpoilageAssessment(
                donation.getCategory(), donation.getStorageCondition(), hoursLeft, donation.getQuantityKg());

        List<NgoMatchDto> ngoMatches = ngos.stream().map(ngo -> {
            double dist = haversineKm(donation.getLatitude(), donation.getLongitude(), ngo.getLatitude(), ngo.getLongitude());
            double available = Math.max(0.0, ngo.getCapacityKg() - ngo.getCurrentLoadKg());
            double capRatio = Math.min(1.0, available / Math.max(1.0, donation.getQuantityKg()));
            double proxScore = 100.0 * Math.exp(-0.10 * dist);
            double score = Math.round((0.5 * proxScore + 0.5 * (capRatio * 100.0)) * 10.0) / 10.0;
            int eta = Math.max(8, (int) Math.round((dist / 26.0) * 60 + 8));
            List<String> reasons = new ArrayList<>();
            reasons.add("Distance " + dist + " km");
            reasons.add(Math.round(available) + " kg shelter capacity free");
            return new NgoMatchDto(
                    ngo.getId(),
                    ngo.getOrganizationName() != null ? ngo.getOrganizationName() : ngo.getName(),
                    score,
                    dist,
                    eta,
                    Math.round(available * 10.0) / 10.0,
                    Math.round(capRatio * 100.0) / 100.0,
                    reasons
            );
        }).sorted(Comparator.comparingDouble(NgoMatchDto::matchScore).reversed()).toList();

        List<VolunteerMatchDto> volMatches = volunteers.stream().filter(User::isAvailable).map(vol -> {
            double dist = haversineKm(vol.getLatitude(), vol.getLongitude(), donation.getLatitude(), donation.getLongitude());
            int eta = Math.max(5, (int) Math.round((dist / 28.0) * 60 + 4));
            double score = Math.round(Math.max(10.0, 100.0 * Math.exp(-0.12 * dist)) * 10.0) / 10.0;
            return new VolunteerMatchDto(vol.getId(), vol.getName(), vol.getVehicleType(), dist, eta, score);
        }).sorted(Comparator.comparingDouble(VolunteerMatchDto::dispatchScore).reversed()).toList();

        return new SmartMatchResponse(spoilage, ngoMatches, volMatches);
    }

    public static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0.0, 1.0 - a)));
        return Math.round(r * c * 100.0) / 100.0;
    }
}
