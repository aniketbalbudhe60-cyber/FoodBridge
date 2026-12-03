package com.foodbridge.controller;

import com.foodbridge.dto.AuthDtos.UserProfileDto;
import com.foodbridge.dto.PlatformDtos.AdminDashboardDto;
import com.foodbridge.dto.PlatformDtos.ResolveReportPayload;
import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.SafetyReport;
import com.foodbridge.service.AdminService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public AdminDashboardDto dashboard() {
        return adminService.getDashboardStats();
    }

    @GetMapping("/users")
    public List<UserProfileDto> users() {
        return adminService.listUsers();
    }

    @PutMapping("/users/{id}/approve")
    public UserProfileDto approve(@PathVariable String id) {
        return adminService.updateApproval(id, ApprovalStatus.APPROVED);
    }

    @PutMapping("/users/{id}/reject")
    public UserProfileDto reject(@PathVariable String id) {
        return adminService.updateApproval(id, ApprovalStatus.REJECTED);
    }

    @PutMapping("/users/{id}/suspend")
    public UserProfileDto suspend(@PathVariable String id) {
        return adminService.updateApproval(id, ApprovalStatus.SUSPENDED);
    }

    @GetMapping("/donations")
    public List<FoodDonation> allDonations() {
        return adminService.listAllDonations();
    }

    @GetMapping("/requests")
    public List<DonationRequest> allRequests() {
        return adminService.listAllRequests();
    }

    @GetMapping("/reports")
    public List<SafetyReport> reports() {
        return adminService.listReports();
    }

    @PutMapping("/reports/{id}/resolve")
    public SafetyReport resolveReport(
            @PathVariable String id,
            @RequestBody(required = false) ResolveReportPayload payload) {
        String notes = payload != null ? payload.resolutionNotes() : "Resolved by Admin";
        return adminService.resolveReport(id, notes);
    }
}
