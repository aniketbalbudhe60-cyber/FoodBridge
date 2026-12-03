package com.foodbridge.dto;

import com.foodbridge.model.DietaryType;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.QuantityUnit;
import com.foodbridge.model.StorageCondition;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public class PlatformDtos {

    public record DonationPayload(
            @NotBlank String foodTitle,
            @NotNull FoodCategory foodCategory,
            String foodDescription,
            @Positive double quantity,
            @NotNull QuantityUnit unit,
            @NotNull Instant preparationDateTime,
            @NotNull Instant expiryDateTime,
            @NotNull StorageCondition storageConditions,
            @NotNull DietaryType dietaryType,
            String imageUrl,
            @NotBlank String pickupAddress,
            double latitude,
            double longitude,
            String contactName,
            String contactPhone,
            boolean safetyConfirmed
    ) {}

    public record CreateRequestPayload(
            @NotBlank String donationId,
            @Positive double requestedQuantity,
            String message
    ) {}

    public record AssignVolunteerPayload(
            @NotBlank String requestId,
            @NotBlank String volunteerId
    ) {}

    public record ReportPayload(
            @NotBlank String reason
    ) {}

    public record ResolveReportPayload(
            String resolutionNotes
    ) {}

    public record CreateDistributionPayload(
            @NotBlank String title,
            @NotBlank String location,
            @NotNull Instant scheduleDateTime,
            @Positive int portionsAvailable,
            String notes
    ) {}

    public record ReceiverInterestPayload(
            @NotBlank String distributionId,
            @Positive int portionsRequested,
            String notes
    ) {}

    public record NgoMatchDto(
            String ngoId,
            String ngoName,
            double matchScore,
            double distanceKm,
            int estimatedPickupMinutes,
            double availableCapacityKg,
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
            double urgencyScore,
            String riskLevel,
            String priorityAction,
            List<NgoMatchDto> recommendedNgos,
            List<VolunteerMatchDto> recommendedVolunteers
    ) {}

    public record AdminDashboardDto(
            long totalUsers,
            long totalDonors,
            long totalNgos,
            long totalVolunteers,
            long totalDonations,
            long completedDonations,
            long pendingRequests,
            long rejectedDonations,
            double estimatedFoodRescuedKg
    ) {}

    public record AnalyticsOverviewDto(
            double totalFoodRescuedKg,
            long estimatedMealsRedistributed,
            long totalSuccessfulDonations,
            long activeNgos,
            long activeVolunteers,
            double estimatedCo2PreventedKg
    ) {}

    public record MonthlyStatDto(
            String month,
            double foodKg,
            long donationsCount
    ) {}

    public record ImpactDetailsDto(
            Map<String, Double> categoryBreakdown,
            Map<String, Long> locationBreakdown,
            String assumptionsNote
    ) {}
}
