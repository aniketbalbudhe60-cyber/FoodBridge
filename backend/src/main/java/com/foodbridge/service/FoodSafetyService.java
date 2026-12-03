package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.DonationPayload;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.QuantityUnit;
import com.foodbridge.model.StorageCondition;
import com.foodbridge.repository.FoodDonationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
public class FoodSafetyService {

    private static final Logger log = LoggerFactory.getLogger(FoodSafetyService.class);

    private final FoodDonationRepository donationRepository;
    private final NotificationService notificationService;

    public FoodSafetyService(
            FoodDonationRepository donationRepository,
            NotificationService notificationService) {
        this.donationRepository = donationRepository;
        this.notificationService = notificationService;
    }

    public void validateDonationSafety(DonationPayload payload) {
        Instant now = Instant.now();
        if (!payload.safetyConfirmed()) {
            throw new BadRequestException("Donor must confirm preparation, storage, and expiry accuracy");
        }
        if (payload.expiryDateTime().isBefore(now.plusSeconds(600))) {
            throw new BadRequestException("Expired or imminently expiring food (<10 mins) cannot be donated");
        }
        if (payload.preparationDateTime().isAfter(now.plusSeconds(300))) {
            throw new BadRequestException("Preparation date and time cannot be in the future");
        }
        if (!payload.expiryDateTime().isAfter(payload.preparationDateTime())) {
            throw new BadRequestException("Expiry time must be after preparation time");
        }
        if (payload.foodCategory() == FoodCategory.COOKED_FOOD
                && payload.storageConditions() == StorageCondition.AMBIENT
                && Duration.between(payload.preparationDateTime(), payload.expiryDateTime()).toHours() > 12) {
            throw new BadRequestException("Cooked food at ambient temperature cannot exceed a 12-hour safety window");
        }
    }

    public double estimateWeightKg(double quantity, QuantityUnit unit) {
        return switch (unit) {
            case KG -> Math.round(quantity * 100.0) / 100.0;
            case PACKETS, MEALS -> Math.round(quantity * 0.45 * 100.0) / 100.0;
        };
    }

    public UrgencyResult evaluateUrgency(
            FoodCategory category,
            StorageCondition storage,
            Instant expiryDateTime) {
        double hoursLeft = Math.max(0.1, Duration.between(Instant.now(), expiryDateTime).toMinutes() / 60.0);
        double perishability = switch (category) {
            case COOKED_FOOD -> 1.35;
            case FRUITS, VEGETABLES -> 1.15;
            case BAKERY -> 1.00;
            case RAW_FOOD -> 0.85;
            case PACKAGED_FOOD -> 0.50;
        };
        double storageFactor = switch (storage) {
            case AMBIENT -> 1.30;
            case HEATED_HOLDING -> 1.15;
            case REFRIGERATED -> 0.80;
            case FROZEN -> 0.45;
        };
        double effectiveSafeHours = hoursLeft / (perishability * storageFactor);
        double score = hoursLeft <= 1.0 ? 96.0
                : (hoursLeft <= 3.0 && perishability >= 0.8 ? 84.0 : 100.0 * Math.exp(-0.065 * effectiveSafeHours));
        score = Math.round(Math.min(100.0, Math.max(5.0, score)) * 10.0) / 10.0;

        String risk = score >= 80.0 ? "CRITICAL" : score >= 60.0 ? "HIGH" : score >= 35.0 ? "MEDIUM" : "LOW";
        return new UrgencyResult(score, risk);
    }

    @Scheduled(fixedDelay = 60000)
    public void expireOverdueDonations() {
        try {
            List<FoodDonation> expired = donationRepository.findByStatusInAndExpiryDateTimeBefore(
                    List.of(DonationStatus.AVAILABLE, DonationStatus.REQUESTED),
                    Instant.now()
            );
            for (FoodDonation d : expired) {
                d.setStatus(DonationStatus.EXPIRED);
                d.setUpdatedAt(Instant.now());
                donationRepository.save(d);
                notificationService.publish(
                        "DONOR",
                        d.getDonorId(),
                        "DONATION_EXPIRED",
                        "Donation Expired: " + d.getFoodTitle(),
                        "Your surplus listing passed its expiry window and was automatically closed for food safety.",
                        d.getId(),
                        "HIGH"
                );
            }
        } catch (Exception ex) {
            log.warn("Scheduled expiry check skipped ({})", ex.getMessage());
        }
    }

    public record UrgencyResult(double urgencyScore, String riskLevel) {}
}
