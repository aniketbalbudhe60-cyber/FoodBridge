package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.CreateRequestPayload;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ConflictException;
import com.foodbridge.exception.ForbiddenException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.RequestStatus;
import com.foodbridge.model.Role;
import com.foodbridge.model.User;
import com.foodbridge.repository.DonationRequestRepository;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class DonationRequestService {

    private final DonationRequestRepository requestRepository;
    private final FoodDonationRepository donationRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public DonationRequestService(
            DonationRequestRepository requestRepository,
            FoodDonationRepository donationRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.requestRepository = requestRepository;
        this.donationRepository = donationRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    public DonationRequest createRequest(CreateRequestPayload payload, User ngo) {
        FoodDonation donation = donationRepository.findById(payload.donationId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found"));

        if (donation.getStatus() != DonationStatus.AVAILABLE && donation.getStatus() != DonationStatus.REQUESTED) {
            throw new ConflictException("Donation is no longer available for requests");
        }
        if (donation.getExpiryDateTime().isBefore(Instant.now())) {
            throw new BadRequestException("Cannot request expired food");
        }
        if (requestRepository.existsByDonationIdAndNgoIdAndStatus(donation.getId(), ngo.getId(), RequestStatus.PENDING)) {
            throw new ConflictException("You already have a pending request for this donation");
        }

        String ngoName = ngo.getOrganizationName() != null && !ngo.getOrganizationName().isBlank()
                ? ngo.getOrganizationName()
                : ngo.getName();

        DonationRequest req = new DonationRequest();
        req.setDonationId(donation.getId());
        req.setDonationTitle(donation.getFoodTitle());
        req.setDonorId(donation.getDonorId());
        req.setNgoId(ngo.getId());
        req.setNgoName(ngoName);
        req.setRequestedQuantity(Math.min(payload.requestedQuantity(), donation.getQuantity()));
        req.setUnit(donation.getUnit());
        req.setMessage(payload.message());
        req.setStatus(RequestStatus.PENDING);

        if (donation.getStatus() == DonationStatus.AVAILABLE) {
            donation.setStatus(DonationStatus.REQUESTED);
            donation.setUpdatedAt(Instant.now());
            donationRepository.save(donation);
        }

        DonationRequest saved = requestRepository.save(req);
        notificationService.publish(
                "DONOR",
                donation.getDonorId(),
                "NEW_REQUEST",
                "New NGO Request from " + ngoName,
                ngoName + " requested " + donation.getFoodTitle(),
                donation.getId(),
                "INFO"
        );
        return saved;
    }

    public List<DonationRequest> getMyRequests(User ngo) {
        return requestRepository.findByNgoIdOrderByCreatedAtDesc(ngo.getId());
    }

    public List<DonationRequest> getDonorRequests(User donor) {
        return requestRepository.findByDonorIdOrderByCreatedAtDesc(donor.getId());
    }

    public DonationRequest acceptRequest(String requestId, User actor) {
        DonationRequest req = getById(requestId);
        if (!req.getDonorId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Only the donor can accept this request");
        }
        if (req.getStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Request is already " + req.getStatus());
        }

        FoodDonation donation = donationRepository.findById(req.getDonationId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found"));

        if (donation.getStatus() != DonationStatus.REQUESTED || !donation.getExpiryDateTime().isAfter(Instant.now())) {
            throw new BadRequestException("Donation is no longer available");
        }
        req.setStatus(RequestStatus.ACCEPTED);
        req.setUpdatedAt(Instant.now());
        DonationRequest saved = requestRepository.save(req);

        // Reject any other competing pending requests for this donation
        for (DonationRequest other : requestRepository.findByDonationId(donation.getId())) {
            if (!other.getId().equals(req.getId()) && other.getStatus() == RequestStatus.PENDING) {
                other.setStatus(RequestStatus.REJECTED);
                other.setUpdatedAt(Instant.now());
                requestRepository.save(other);
            }
        }

        donation.setStatus(DonationStatus.ACCEPTED);
        donation.setAcceptedNgoId(req.getNgoId());
        donation.setAcceptedNgoName(req.getNgoName());
        donation.setUpdatedAt(Instant.now());
        donationRepository.save(donation);

        userRepository.findById(req.getNgoId()).ifPresent(ngo -> {
            ngo.setCurrentLoadKg(ngo.getCurrentLoadKg() + donation.getEstimatedKg());
            userRepository.save(ngo);
        });

        notificationService.publish(
                "NGO",
                req.getNgoId(),
                "REQUEST_ACCEPTED",
                "Request Accepted: " + donation.getFoodTitle(),
                "Your request was accepted by " + donation.getDonorName() + ". You can now assign a volunteer or collect.",
                donation.getId(),
                "SUCCESS"
        );
        return saved;
    }

    public DonationRequest rejectRequest(String requestId, User actor) {
        DonationRequest req = getById(requestId);
        if (!req.getDonorId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Only the donor can reject this request");
        }
        if (req.getStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Only pending requests can be declined");
        }
        req.setStatus(RequestStatus.REJECTED);
        req.setUpdatedAt(Instant.now());
        DonationRequest saved = requestRepository.save(req);

        boolean pending = requestRepository.findByDonationId(req.getDonationId()).stream()
                .anyMatch(other -> other.getStatus() == RequestStatus.PENDING);
        if (!pending) {
            donationRepository.findById(req.getDonationId()).ifPresent(d -> {
                if (d.getStatus() == DonationStatus.REQUESTED) {
                    d.setStatus(d.getExpiryDateTime().isAfter(Instant.now())
                            ? DonationStatus.AVAILABLE : DonationStatus.EXPIRED);
                    d.setUpdatedAt(Instant.now());
                    donationRepository.save(d);
                }
            });
        }
        notificationService.publish(
                "NGO",
                req.getNgoId(),
                "REQUEST_REJECTED",
                "Request Declined: " + req.getDonationTitle(),
                "Your request was declined by the donor.",
                req.getDonationId(),
                "INFO"
        );
        return saved;
    }

    public DonationRequest confirmCollection(String requestId, User actor) {
        DonationRequest req = getById(requestId);
        if (!req.getNgoId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Only the requesting NGO can confirm collection");
        }
        if (req.getStatus() != RequestStatus.ACCEPTED) {
            throw new BadRequestException("This request is not awaiting direct collection");
        }
        req.setStatus(RequestStatus.COLLECTED);
        req.setUpdatedAt(Instant.now());
        DonationRequest saved = requestRepository.save(req);

        donationRepository.findById(req.getDonationId()).ifPresent(d -> {
            d.setStatus(DonationStatus.PICKED_UP);
            d.setUpdatedAt(Instant.now());
            donationRepository.save(d);
        });
        return saved;
    }

    public DonationRequest confirmDistribution(String requestId, User actor) {
        DonationRequest req = getById(requestId);
        if (!req.getNgoId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Only the NGO can confirm distribution");
        }
        if (req.getStatus() != RequestStatus.COLLECTED) {
            throw new BadRequestException("Confirm collection before distribution");
        }
        req.setStatus(RequestStatus.DISTRIBUTED);
        req.setUpdatedAt(Instant.now());
        DonationRequest saved = requestRepository.save(req);

        donationRepository.findById(req.getDonationId()).ifPresent(d -> {
            d.setStatus(DonationStatus.COMPLETED);
            d.setCompletedAt(Instant.now());
            d.setUpdatedAt(Instant.now());
            donationRepository.save(d);
            userRepository.findById(req.getNgoId()).ifPresent(ngo -> {
                ngo.setCurrentLoadKg(Math.max(0.0, ngo.getCurrentLoadKg() - d.getEstimatedKg()));
                userRepository.save(ngo);
            });
        });

        notificationService.publish(
                "ALL",
                null,
                "DISTRIBUTION_COMPLETED",
                "Food Distributed: " + req.getDonationTitle(),
                req.getNgoName() + " confirmed community distribution.",
                req.getDonationId(),
                "SUCCESS"
        );
        return saved;
    }

    private DonationRequest getById(String id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + id));
    }
}
