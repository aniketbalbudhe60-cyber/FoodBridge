package com.foodbridge.service;

import com.foodbridge.dto.DonationDtos.CreateDonationRequest;
import com.foodbridge.dto.DonationDtos.SmartMatchResponse;
import com.foodbridge.dto.DonationDtos.SpoilageAssessmentDto;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.Role;
import com.foodbridge.model.User;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class DonationService {

    private final FoodDonationRepository donationRepository;
    private final UserRepository userRepository;
    private final AiClientService aiClientService;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    public DonationService(
            FoodDonationRepository donationRepository,
            UserRepository userRepository,
            AiClientService aiClientService,
            NotificationService notificationService,
            SimpMessagingTemplate messagingTemplate) {
        this.donationRepository = donationRepository;
        this.userRepository = userRepository;
        this.aiClientService = aiClientService;
        this.notificationService = notificationService;
        this.messagingTemplate = messagingTemplate;
    }

    public FoodDonation createDonation(CreateDonationRequest req, User donor) {
        SpoilageAssessmentDto assessment = aiClientService.assessSpoilageRisk(
                req.category(),
                req.storageCondition(),
                req.hoursUntilExpiry(),
                req.quantityKg(),
                req.preparedHoursAgo()
        );

        FoodDonation donation = new FoodDonation();
        donation.setDonorId(donor.getId());
        donation.setDonorName(donor.getOrganizationName() != null && !donor.getOrganizationName().isBlank()
                ? donor.getOrganizationName()
                : donor.getName());
        donation.setTitle(req.title().trim());
        donation.setDescription(req.description());
        donation.setCategory(req.category());
        donation.setStorageCondition(req.storageCondition());
        donation.setQuantityKg(req.quantityKg());
        donation.setServingsEstimate(assessment.mealsEquivalent());
        donation.setDietaryTags(req.dietaryTags() != null ? req.dietaryTags() : List.of());
        donation.setPickupAddress(req.pickupAddress());
        donation.setLatitude(req.latitude() != 0 ? req.latitude() : donor.getLatitude());
        donation.setLongitude(req.longitude() != 0 ? req.longitude() : donor.getLongitude());
        donation.setImageUrl(req.imageUrl());
        donation.setExpiresAt(Instant.now().plus(Math.max(30L, Math.round(req.hoursUntilExpiry() * 60)), ChronoUnit.MINUTES));
        donation.setUrgencyScore(assessment.urgencyScore());
        donation.setRiskLevel(assessment.riskLevel());
        donation.setPriorityAction(assessment.priorityAction());
        donation.setCo2SavedKg(assessment.co2SavedKg());
        donation.setStatus(DonationStatus.AVAILABLE);

        FoodDonation saved = donationRepository.save(donation);
        messagingTemplate.convertAndSend("/topic/donations", saved);

        String severity = ("CRITICAL".equals(saved.getRiskLevel()) || "HIGH".equals(saved.getRiskLevel())) ? "HIGH" : "INFO";
        notificationService.publish(
                "NGO",
                null,
                "NEW_DONATION",
                saved.getRiskLevel() + " Urgency Food Surplus: " + saved.getTitle(),
                saved.getDonorName() + " posted " + saved.getQuantityKg() + " kg (" + saved.getServingsEstimate() + " meals). " + saved.getPriorityAction(),
                saved.getId(),
                severity
        );

        return saved;
    }

    public List<FoodDonation> listDonations(DonationStatus status) {
        if (status != null) {
            return donationRepository.findByStatusOrderByUrgencyScoreDesc(status);
        }
        return donationRepository.findAllByOrderByUrgencyScoreDesc();
    }

    public FoodDonation getDonation(String id) {
        return donationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Donation not found: " + id));
    }

    public SmartMatchResponse getMatchesForDonation(String donationId) {
        FoodDonation donation = getDonation(donationId);
        List<User> ngos = userRepository.findByRole(Role.NGO);
        List<User> volunteers = userRepository.findByRoleAndAvailableTrue(Role.VOLUNTEER);
        return aiClientService.computeSmartMatches(donation, ngos, volunteers);
    }

    public FoodDonation claimDonation(String donationId, User ngo) {
        FoodDonation donation = getDonation(donationId);
        if (donation.getStatus() != DonationStatus.AVAILABLE) {
            throw new IllegalStateException("Donation is already " + donation.getStatus());
        }
        String ngoDisplay = ngo.getOrganizationName() != null && !ngo.getOrganizationName().isBlank()
                ? ngo.getOrganizationName()
                : ngo.getName();

        donation.setStatus(DonationStatus.CLAIMED);
        donation.setClaimedByNgoId(ngo.getId());
        donation.setClaimedByNgoName(ngoDisplay);
        donation.setUpdatedAt(Instant.now());

        ngo.setCurrentLoadKg(ngo.getCurrentLoadKg() + donation.getQuantityKg());
        userRepository.save(ngo);

        FoodDonation saved = donationRepository.save(donation);
        messagingTemplate.convertAndSend("/topic/donations", saved);

        notificationService.publish(
                "VOLUNTEER",
                null,
                "PICKUP_NEEDED",
                "Pickup Ready: " + saved.getTitle(),
                ngoDisplay + " claimed " + saved.getQuantityKg() + " kg from " + saved.getDonorName() + ". Volunteer courier needed.",
                saved.getId(),
                "HIGH"
        );
        return saved;
    }

    public FoodDonation dispatchVolunteer(String donationId, String volunteerId, User actor) {
        FoodDonation donation = getDonation(donationId);
        User volunteer = volunteerId != null && !volunteerId.isBlank()
                ? userRepository.findById(volunteerId).orElseThrow(() -> new IllegalArgumentException("Volunteer not found"))
                : actor;

        if (volunteer.getRole() != Role.VOLUNTEER && actor.getRole() != Role.ADMIN && actor.getRole() != Role.NGO) {
            throw new IllegalStateException("Only volunteers, NGOs, or admins can dispatch pickups");
        }

        donation.setAssignedVolunteerId(volunteer.getId());
        donation.setAssignedVolunteerName(volunteer.getName());
        donation.setStatus(DonationStatus.DISPATCHED);
        donation.setUpdatedAt(Instant.now());

        FoodDonation saved = donationRepository.save(donation);
        messagingTemplate.convertAndSend("/topic/donations", saved);

        notificationService.publish(
                "ALL",
                null,
                "DISPATCHED",
                "Courier Dispatched: " + volunteer.getName(),
                volunteer.getName() + " is en route to pick up " + saved.getTitle() + ".",
                saved.getId(),
                "INFO"
        );
        return saved;
    }

    public FoodDonation updateStatus(String donationId, DonationStatus newStatus) {
        FoodDonation donation = getDonation(donationId);
        donation.setStatus(newStatus);
        donation.setUpdatedAt(Instant.now());
        if (newStatus == DonationStatus.DELIVERED) {
            donation.setDeliveredAt(Instant.now());
            if (donation.getClaimedByNgoId() != null) {
                userRepository.findById(donation.getClaimedByNgoId()).ifPresent(ngo -> {
                    ngo.setCurrentLoadKg(Math.max(0.0, ngo.getCurrentLoadKg() - donation.getQuantityKg()));
                    userRepository.save(ngo);
                });
            }
        }
        FoodDonation saved = donationRepository.save(donation);
        messagingTemplate.convertAndSend("/topic/donations", saved);

        notificationService.publish(
                "ALL",
                null,
                "STATUS_CHANGE",
                saved.getTitle() + " -> " + newStatus.name(),
                "Donation status updated to " + newStatus.name().replace('_', ' ').toLowerCase() + ".",
                saved.getId(),
                newStatus == DonationStatus.DELIVERED ? "SUCCESS" : "INFO"
        );
        return saved;
    }
}
