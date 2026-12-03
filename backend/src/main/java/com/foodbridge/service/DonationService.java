package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.DonationPayload;
import com.foodbridge.dto.PlatformDtos.SmartMatchResponse;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ForbiddenException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.Role;
import com.foodbridge.model.SafetyReport;
import com.foodbridge.model.User;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.SafetyReportRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class DonationService {

    private final FoodDonationRepository donationRepository;
    private final SafetyReportRepository reportRepository;
    private final FoodSafetyService foodSafetyService;
    private final SmartMatchingService smartMatchingService;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    public DonationService(
            FoodDonationRepository donationRepository,
            SafetyReportRepository reportRepository,
            FoodSafetyService foodSafetyService,
            SmartMatchingService smartMatchingService,
            NotificationService notificationService,
            SimpMessagingTemplate messagingTemplate) {
        this.donationRepository = donationRepository;
        this.reportRepository = reportRepository;
        this.foodSafetyService = foodSafetyService;
        this.smartMatchingService = smartMatchingService;
        this.notificationService = notificationService;
        this.messagingTemplate = messagingTemplate;
    }

    public FoodDonation createDonation(DonationPayload req, User donor) {
        foodSafetyService.validateDonationSafety(req);

        FoodDonation d = new FoodDonation();
        d.setDonorId(donor.getId());
        d.setDonorName(donor.getOrganizationName() != null && !donor.getOrganizationName().isBlank()
                ? donor.getOrganizationName()
                : donor.getName());
        applyPayload(d, req);
        d.setStatus(DonationStatus.AVAILABLE);

        FoodDonation saved = donationRepository.save(d);
        messagingTemplate.convertAndSend("/topic/donations", saved);
        notificationService.publish(
                "NGO",
                null,
                "NEW_DONATION",
                saved.getRiskLevel() + " Priority Food: " + saved.getFoodTitle(),
                saved.getDonorName() + " posted " + saved.getQuantity() + " " + saved.getUnit() + " at " + saved.getPickupAddress(),
                saved.getId(),
                "CRITICAL".equals(saved.getRiskLevel()) ? "HIGH" : "INFO"
        );
        return saved;
    }

    public FoodDonation updateDonation(String id, DonationPayload req, User actor) {
        FoodDonation existing = getDonation(id);
        if (!existing.getDonorId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You can only edit your own donations");
        }
        if (existing.getStatus() != DonationStatus.AVAILABLE && existing.getStatus() != DonationStatus.REQUESTED) {
            throw new BadRequestException("Cannot edit a donation after it has been accepted");
        }
        foodSafetyService.validateDonationSafety(req);
        applyPayload(existing, req);
        existing.setUpdatedAt(Instant.now());
        return donationRepository.save(existing);
    }

    public void deleteDonation(String id, User actor) {
        FoodDonation existing = getDonation(id);
        if (!existing.getDonorId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You can only delete your own donations");
        }
        if (existing.getStatus() != DonationStatus.AVAILABLE && existing.getStatus() != DonationStatus.EXPIRED) {
            throw new BadRequestException("Only AVAILABLE or EXPIRED donations can be deleted");
        }
        donationRepository.delete(existing);
    }

    public List<FoodDonation> listDonations(DonationStatus status, FoodCategory category) {
        List<FoodDonation> base = status != null
                ? donationRepository.findByStatusOrderByExpiryDateTimeAsc(status)
                : donationRepository.findAllByOrderByExpiryDateTimeAsc();
        if (category != null) {
            return base.stream().filter(d -> d.getFoodCategory() == category).toList();
        }
        return base;
    }

    public List<FoodDonation> listMyDonations(User donor) {
        return donationRepository.findByDonorIdOrderByCreatedAtDesc(donor.getId());
    }

    public FoodDonation getDonation(String id) {
        return donationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + id));
    }

    public SmartMatchResponse getSmartMatches(String donationId) {
        return smartMatchingService.computeMatches(getDonation(donationId));
    }

    public SafetyReport reportUnsafeFood(String donationId, String reason, User reporter) {
        FoodDonation donation = getDonation(donationId);
        donation.setUnsafeReported(true);
        donation.setUpdatedAt(Instant.now());
        donationRepository.save(donation);

        SafetyReport report = new SafetyReport();
        report.setReporterId(reporter.getId());
        report.setReporterName(reporter.getName());
        report.setTargetType("DONATION");
        report.setTargetId(donation.getId());
        report.setTargetTitle(donation.getFoodTitle());
        report.setReason(reason);
        SafetyReport saved = reportRepository.save(report);

        notificationService.publish(
                "ADMIN",
                null,
                "UNSAFE_FOOD_REPORT",
                "Unsafe Food Reported: " + donation.getFoodTitle(),
                reporter.getName() + " reported: " + reason,
                donation.getId(),
                "HIGH"
        );
        return saved;
    }

    private void applyPayload(FoodDonation d, DonationPayload req) {
        d.setFoodTitle(req.foodTitle().trim());
        d.setFoodCategory(req.foodCategory());
        d.setFoodDescription(req.foodDescription());
        d.setQuantity(req.quantity());
        d.setUnit(req.unit());
        d.setEstimatedKg(foodSafetyService.estimateWeightKg(req.quantity(), req.unit()));
        d.setPreparationDateTime(req.preparationDateTime());
        d.setExpiryDateTime(req.expiryDateTime());
        d.setStorageConditions(req.storageConditions());
        d.setDietaryType(req.dietaryType());
        d.setImageUrl(req.imageUrl());
        d.setPickupAddress(req.pickupAddress());
        d.setLatitude(req.latitude());
        d.setLongitude(req.longitude());
        d.setContactName(req.contactName());
        d.setContactPhone(req.contactPhone());
        d.setSafetyConfirmed(req.safetyConfirmed());

        FoodSafetyService.UrgencyResult urgency = foodSafetyService.evaluateUrgency(
                req.foodCategory(), req.storageConditions(), req.expiryDateTime()
        );
        d.setUrgencyScore(urgency.urgencyScore());
        d.setRiskLevel(urgency.riskLevel());
    }
}
