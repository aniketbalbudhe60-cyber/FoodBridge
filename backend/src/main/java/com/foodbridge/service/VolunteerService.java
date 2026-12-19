package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.AssignVolunteerPayload;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ForbiddenException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.AssignmentStatus;
import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.RequestStatus;
import com.foodbridge.model.Role;
import com.foodbridge.model.User;
import com.foodbridge.model.VolunteerAssignment;
import com.foodbridge.repository.DonationRequestRepository;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.repository.VolunteerAssignmentRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class VolunteerService {

    private final VolunteerAssignmentRepository assignmentRepository;
    private final DonationRequestRepository requestRepository;
    private final FoodDonationRepository donationRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public VolunteerService(
            VolunteerAssignmentRepository assignmentRepository,
            DonationRequestRepository requestRepository,
            FoodDonationRepository donationRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.assignmentRepository = assignmentRepository;
        this.requestRepository = requestRepository;
        this.donationRepository = donationRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    public List<VolunteerAssignment> getTasks(User user) {
        if (user.getRole() == Role.ADMIN) {
            return assignmentRepository.findAllByOrderByAssignedAtDesc();
        }
        return assignmentRepository.findByVolunteerIdOrderByAssignedAtDesc(user.getId());
    }

    public VolunteerAssignment assignVolunteer(AssignVolunteerPayload payload, User actor) {
        DonationRequest req = requestRepository.findById(payload.requestId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found"));
        if (actor.getRole() != Role.ADMIN && !req.getNgoId().equals(actor.getId())) {
            throw new ForbiddenException("Only the requesting NGO can assign a volunteer");
        }
        if (req.getStatus() != RequestStatus.ACCEPTED) {
            throw new BadRequestException("Volunteer can only be assigned to an ACCEPTED request");
        }

        FoodDonation donation = donationRepository.findById(req.getDonationId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found"));
        if (donation.getStatus() != DonationStatus.ACCEPTED) {
            throw new BadRequestException("This donation is no longer awaiting assignment");
        }
        User volunteer = userRepository.findById(payload.volunteerId())
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer not found"));
        if (volunteer.getRole() != Role.VOLUNTEER || volunteer.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new BadRequestException("Selected user is not an approved volunteer");
        }
        User ngo = userRepository.findById(req.getNgoId())
                .orElseThrow(() -> new ResourceNotFoundException("NGO not found"));

        VolunteerAssignment task = new VolunteerAssignment();
        task.setDonationId(donation.getId());
        task.setDonationTitle(donation.getFoodTitle());
        task.setRequestId(req.getId());
        task.setVolunteerId(volunteer.getId());
        task.setVolunteerName(volunteer.getName());
        task.setDonorId(donation.getDonorId());
        task.setDonorName(donation.getDonorName());
        task.setDonorPhone(donation.getContactPhone());
        task.setPickupAddress(donation.getPickupAddress());
        task.setPickupLat(donation.getLatitude());
        task.setPickupLng(donation.getLongitude());
        task.setNgoId(ngo.getId());
        task.setNgoName(ngo.getOrganizationName() != null ? ngo.getOrganizationName() : ngo.getName());
        task.setNgoPhone(ngo.getPhone());
        task.setDeliveryAddress(ngo.getAddress());
        task.setDeliveryLat(ngo.getLatitude());
        task.setDeliveryLng(ngo.getLongitude());
        task.setStatus(AssignmentStatus.ASSIGNED);

        donation.setStatus(DonationStatus.ASSIGNED);
        donation.setAssignedVolunteerId(volunteer.getId());
        donation.setAssignedVolunteerName(volunteer.getName());
        donation.setUpdatedAt(Instant.now());
        donationRepository.save(donation);

        req.setStatus(RequestStatus.ASSIGNED);
        req.setUpdatedAt(Instant.now());
        requestRepository.save(req);
        VolunteerAssignment saved = assignmentRepository.save(task);
        notificationService.publish(
                "VOLUNTEER",
                volunteer.getId(),
                "VOLUNTEER_ASSIGNED",
                "New Delivery Assignment: " + donation.getFoodTitle(),
                "Pickup at " + donation.getPickupAddress() + " -> Deliver to " + task.getNgoName(),
                donation.getId(),
                "HIGH"
        );
        return saved;
    }

    public VolunteerAssignment acceptTask(String taskId, User volunteer) {
        VolunteerAssignment task = getOwnTask(taskId, volunteer, AssignmentStatus.ASSIGNED);
        task.setStatus(AssignmentStatus.ACCEPTED);
        return assignmentRepository.save(task);
    }

    public VolunteerAssignment rejectTask(String taskId, User volunteer) {
        VolunteerAssignment task = getOwnTask(taskId, volunteer, AssignmentStatus.ASSIGNED);
        donationRepository.findById(task.getDonationId()).ifPresent(d -> {
            if (d.getStatus() == DonationStatus.ASSIGNED && task.getVolunteerId().equals(d.getAssignedVolunteerId())) {
                d.setStatus(DonationStatus.ACCEPTED);
                d.setAssignedVolunteerId(null);
                d.setAssignedVolunteerName(null);
                d.setUpdatedAt(Instant.now());
                donationRepository.save(d);
                requestRepository.findById(task.getRequestId()).ifPresent(req -> {
                    req.setStatus(RequestStatus.ACCEPTED);
                    req.setUpdatedAt(Instant.now());
                    requestRepository.save(req);
                });
                notificationService.publish("NGO", task.getNgoId(), "PICKUP_DECLINED",
                        "Pickup declined", "Choose another volunteer for " + task.getDonationTitle(),
                        task.getDonationId(), "INFO");
            }
        });
        task.setStatus(AssignmentStatus.REJECTED);
        return assignmentRepository.save(task);
    }

    public VolunteerAssignment confirmPickup(String taskId, User volunteer) {
        VolunteerAssignment task = getOwnTask(taskId, volunteer, AssignmentStatus.ACCEPTED);
        task.setStatus(AssignmentStatus.PICKED_UP);
        task.setPickedUpAt(Instant.now());
        VolunteerAssignment saved = assignmentRepository.save(task);

        donationRepository.findById(task.getDonationId()).ifPresent(d -> {
            d.setStatus(DonationStatus.PICKED_UP);
            d.setUpdatedAt(Instant.now());
            donationRepository.save(d);
        });
        notificationService.publish(
                "ALL",
                null,
                "PICKUP_CONFIRMED",
                "Food Picked Up: " + task.getDonationTitle(),
                volunteer.getName() + " picked up the surplus batch and is heading to " + task.getNgoName(),
                task.getDonationId(),
                "INFO"
        );
        return saved;
    }

    public VolunteerAssignment confirmDelivery(String taskId, User volunteer) {
        VolunteerAssignment task = getOwnTask(taskId, volunteer, AssignmentStatus.PICKED_UP);
        task.setStatus(AssignmentStatus.COMPLETED);
        task.setCompletedAt(Instant.now());
        VolunteerAssignment saved = assignmentRepository.save(task);

        donationRepository.findById(task.getDonationId()).ifPresent(d -> {
            d.setStatus(DonationStatus.DELIVERED);
            d.setCompletedAt(Instant.now());
            d.setUpdatedAt(Instant.now());
            donationRepository.save(d);
        });
        if (task.getRequestId() != null) {
            requestRepository.findById(task.getRequestId()).ifPresent(r -> {
                r.setStatus(RequestStatus.COLLECTED);
                r.setUpdatedAt(Instant.now());
                requestRepository.save(r);
            });
        }
        notificationService.publish(
                "ALL",
                null,
                "DELIVERY_CONFIRMED",
                "Delivery Completed: " + task.getDonationTitle(),
                volunteer.getName() + " delivered the food safely to " + task.getNgoName(),
                task.getDonationId(),
                "SUCCESS"
        );
        return saved;
    }

    private VolunteerAssignment getOwnTask(String taskId, User user, AssignmentStatus expected) {
        VolunteerAssignment task = assignmentRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + taskId));
        if (!task.getVolunteerId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new ForbiddenException("You can only update your own assigned tasks");
        }
        if (task.getStatus() != expected) {
            throw new BadRequestException("Task is already " + task.getStatus());
        }
        return task;
    }
}
