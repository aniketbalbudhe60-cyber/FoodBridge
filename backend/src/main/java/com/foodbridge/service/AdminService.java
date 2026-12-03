package com.foodbridge.service;

import com.foodbridge.dto.AuthDtos.UserProfileDto;
import com.foodbridge.dto.PlatformDtos.AdminDashboardDto;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.RequestStatus;
import com.foodbridge.model.Role;
import com.foodbridge.model.SafetyReport;
import com.foodbridge.model.User;
import com.foodbridge.repository.DonationRequestRepository;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.SafetyReportRepository;
import com.foodbridge.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final FoodDonationRepository donationRepository;
    private final DonationRequestRepository requestRepository;
    private final SafetyReportRepository reportRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;

    public AdminService(
            UserRepository userRepository,
            FoodDonationRepository donationRepository,
            DonationRequestRepository requestRepository,
            SafetyReportRepository reportRepository,
            NotificationService notificationService,
            EmailService emailService) {
        this.userRepository = userRepository;
        this.donationRepository = donationRepository;
        this.requestRepository = requestRepository;
        this.reportRepository = reportRepository;
        this.notificationService = notificationService;
        this.emailService = emailService;
    }

    public AdminDashboardDto getDashboardStats() {
        List<FoodDonation> allDonations = donationRepository.findAll();
        long completed = allDonations.stream()
                .filter(d -> d.getStatus() == DonationStatus.DELIVERED || d.getStatus() == DonationStatus.COMPLETED)
                .count();
        long rejected = allDonations.stream()
                .filter(d -> d.getStatus() == DonationStatus.REJECTED)
                .count();
        double rescuedKg = allDonations.stream()
                .filter(d -> d.getStatus() == DonationStatus.DELIVERED || d.getStatus() == DonationStatus.COMPLETED)
                .mapToDouble(d -> d.getEstimatedKg() > 0 ? d.getEstimatedKg() : d.getQuantity())
                .sum();

        return new AdminDashboardDto(
                userRepository.count(),
                userRepository.countByRole(Role.DONOR),
                userRepository.countByRole(Role.NGO),
                userRepository.countByRole(Role.VOLUNTEER),
                allDonations.size(),
                completed,
                requestRepository.countByStatus(RequestStatus.PENDING),
                rejected,
                Math.round(rescuedKg * 10.0) / 10.0
        );
    }

    public List<UserProfileDto> listUsers() {
        return userRepository.findAll().stream().map(AuthService::toProfile).toList();
    }

    public UserProfileDto updateApproval(String userId, ApprovalStatus status) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        user.setApprovalStatus(status);
        user.setUpdatedAt(Instant.now());
        User saved = userRepository.save(user);

        notificationService.publish(
                user.getRole().name(),
                user.getId(),
                "ADMIN_APPROVAL_UPDATE",
                "Account Status: " + status.name(),
                "Your FoodBridge account status is now " + status.name() + ".",
                null,
                status == ApprovalStatus.APPROVED ? "SUCCESS" : "HIGH"
        );
        emailService.sendEmail(
                user.getEmail(),
                "FoodBridge Account Status Updated: " + status.name(),
                "Hello " + user.getName() + ", an administrator updated your account status to: " + status.name()
        );
        return AuthService.toProfile(saved);
    }

    public List<FoodDonation> listAllDonations() {
        return donationRepository.findAllByOrderByExpiryDateTimeAsc();
    }

    public List<DonationRequest> listAllRequests() {
        return requestRepository.findAll();
    }

    public List<SafetyReport> listReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc();
    }

    public SafetyReport resolveReport(String reportId, String resolutionNotes) {
        SafetyReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found: " + reportId));
        report.setStatus("RESOLVED");
        report.setResolutionNotes(resolutionNotes);
        report.setResolvedAt(Instant.now());
        return reportRepository.save(report);
    }
}
