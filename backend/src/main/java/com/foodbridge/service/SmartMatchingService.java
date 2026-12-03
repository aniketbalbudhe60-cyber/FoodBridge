package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.NgoMatchDto;
import com.foodbridge.dto.PlatformDtos.SmartMatchResponse;
import com.foodbridge.dto.PlatformDtos.VolunteerMatchDto;
import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.Role;
import com.foodbridge.model.User;
import com.foodbridge.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Rule-based smart donor-to-NGO and volunteer matching engine.
 * Designed behind a clean service boundary for future AI/ML model replacement.
 */
@Service
public class SmartMatchingService {

    private final UserRepository userRepository;

    public SmartMatchingService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public SmartMatchResponse computeMatches(FoodDonation donation) {
        List<User> ngos = userRepository.findByRoleAndApprovalStatus(Role.NGO, ApprovalStatus.APPROVED);
        List<User> volunteers = userRepository.findByRoleAndApprovalStatusAndAvailableTrue(
                Role.VOLUNTEER, ApprovalStatus.APPROVED
        );

        double urgency = donation.getUrgencyScore();
        double qtyKg = Math.max(1.0, donation.getEstimatedKg() > 0 ? donation.getEstimatedKg() : donation.getQuantity());
        double hoursLeft = Math.max(0.2, Duration.between(Instant.now(), donation.getExpiryDateTime()).toMinutes() / 60.0);

        String priorityAction = urgency >= 80.0
                ? "Urgent: expires in " + Math.round(hoursLeft * 10.0) / 10.0 + "h — prioritize closest NGO & immediate pickup"
                : urgency >= 60.0
                    ? "High priority: assign nearby NGO and courier today"
                    : "Standard redistribution window";

        List<NgoMatchDto> ngoMatches = ngos.stream().map(ngo -> {
            double distKm = haversineKm(donation.getLatitude(), donation.getLongitude(), ngo.getLatitude(), ngo.getLongitude());
            double availableCap = Math.max(0.0, ngo.getCapacityKg() - ngo.getCurrentLoadKg());
            double capRatio = Math.min(1.0, availableCap / qtyKg);

            // Priority 1: urgency-weighted proximity; Priority 2: capacity; Priority 3: category match; Priority 4: volunteer presence
            double decay = urgency >= 70.0 ? 0.14 : 0.08;
            double proximityScore = 100.0 * Math.exp(-decay * distKm);
            double capacityScore = 100.0 * capRatio;
            boolean categoryMatch = ngo.getPreferredCategories() == null
                    || ngo.getPreferredCategories().isEmpty()
                    || ngo.getPreferredCategories().contains(donation.getFoodCategory());
            double categoryScore = categoryMatch ? 100.0 : 45.0;
            double volunteerBonus = volunteers.isEmpty() ? 40.0 : 100.0;

            double matchScore = Math.round((
                    0.42 * proximityScore
                    + 0.26 * capacityScore
                    + 0.20 * categoryScore
                    + 0.12 * volunteerBonus
            ) * 10.0) / 10.0;

            List<String> reasons = new ArrayList<>();
            reasons.add("Distance: " + distKm + " km");
            reasons.add(Math.round(availableCap) + " kg capacity available");
            if (categoryMatch) {
                reasons.add("Matches NGO food requirements");
            }
            if (!volunteers.isEmpty()) {
                reasons.add(volunteers.size() + " volunteer(s) available");
            }

            int etaMins = Math.max(8, (int) Math.round((distKm / 26.0) * 60 + 8));
            return new NgoMatchDto(
                    ngo.getId(),
                    ngo.getOrganizationName() != null && !ngo.getOrganizationName().isBlank() ? ngo.getOrganizationName() : ngo.getName(),
                    matchScore,
                    distKm,
                    etaMins,
                    Math.round(availableCap * 10.0) / 10.0,
                    reasons
            );
        }).sorted(Comparator.comparingDouble(NgoMatchDto::matchScore).reversed()).toList();

        List<VolunteerMatchDto> volMatches = volunteers.stream().map(vol -> {
            double distKm = haversineKm(vol.getLatitude(), vol.getLongitude(), donation.getLatitude(), donation.getLongitude());
            int eta = Math.max(5, (int) Math.round((distKm / 28.0) * 60 + 4));
            double score = Math.round(Math.max(10.0, 100.0 * Math.exp(-0.12 * distKm)) * 10.0) / 10.0;
            return new VolunteerMatchDto(vol.getId(), vol.getName(), vol.getVehicleType(), distKm, eta, score);
        }).sorted(Comparator.comparingDouble(VolunteerMatchDto::dispatchScore).reversed()).toList();

        return new SmartMatchResponse(urgency, donation.getRiskLevel(), priorityAction, ngoMatches, volMatches);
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
