package com.foodbridge.dto;

import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.StorageCondition;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;
import java.util.Map;

public class DonationDtos {

    public record CreateDonationRequest(
            @NotBlank String title,
            String description,
            @NotNull FoodCategory category,
            @NotNull StorageCondition storageCondition,
            @Positive double quantityKg,
            @Positive double hoursUntilExpiry,
            double preparedHoursAgo,
            List<String> dietaryTags,
            @NotBlank String pickupAddress,
            double latitude,
            double longitude,
            String imageUrl
    ) {}

    public record DispatchRequest(
            String volunteerId
    ) {}

    public record StatusUpdateRequest(
            @NotNull DonationStatus status
    ) {}

    public record LocationUpdateRequest(
            double latitude,
            double longitude,
            Boolean available
    ) {}

    public record SpoilageAssessmentDto(
            double urgencyScore,
            String riskLevel,
            String priorityAction,
            double effectiveSafeHours,
            int mealsEquivalent,
            double co2SavedKg
    ) {}

    public record NgoMatchDto(
            String ngoId,
            String ngoName,
            double matchScore,
            double distanceKm,
            int estimatedPickupMinutes,
            double availableCapacityKg,
            double capacityFitRatio,
            List<String> reasons
    ) {}

    public record VolunteerMatchDto(
            String volunteerId,
            String volunteerName,
            String vehicleType,
            double distanceToDonorKm,
            int etaMinutes,
            double dispatchScore
    ) {}

    public record SmartMatchResponse(
            SpoilageAssessmentDto spoilageAssessment,
            List<NgoMatchDto> recommendedNgos,
            List<VolunteerMatchDto> recommendedVolunteers
    ) {}

    public record ImpactSummaryDto(
            double totalKgRescued,
            long mealsSaved,
            double co2PreventedKg,
            long waterSavedLiters,
            double economicValueUsd,
            long totalDonations,
            long activeDonations,
            long deliveredDonations,
            long criticalAlertsCount,
            Map<String, Double> categoryKgBreakdown
    ) {}
}
