package com.foodbridge.controller;

import com.foodbridge.dto.PlatformDtos.DonationPayload;
import com.foodbridge.dto.PlatformDtos.ReportPayload;
import com.foodbridge.dto.PlatformDtos.SmartMatchResponse;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.SafetyReport;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.DonationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/donations")
public class DonationController {

    private final DonationService donationService;
    private final AuthService authService;

    public DonationController(DonationService donationService, AuthService authService) {
        this.donationService = donationService;
        this.authService = authService;
    }

    @GetMapping
    public List<FoodDonation> list(
            @RequestParam(required = false) DonationStatus status,
            @RequestParam(required = false) FoodCategory category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        List<FoodDonation> all = donationService.listDonations(status, category);
        int from = Math.min(all.size(), Math.max(0, page * size));
        int to = Math.min(all.size(), from + Math.max(1, size));
        return all.subList(from, to);
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public List<FoodDonation> myDonations(Authentication authentication) {
        User donor = authService.getByEmail(authentication.getName());
        return donationService.listMyDonations(donor);
    }

    @GetMapping("/{id}")
    public FoodDonation getOne(@PathVariable String id) {
        return donationService.getDonation(id);
    }

    @GetMapping("/{id}/matches")
    public SmartMatchResponse matches(@PathVariable String id) {
        return donationService.getSmartMatches(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public FoodDonation create(@Valid @RequestBody DonationPayload payload, Authentication authentication) {
        User donor = authService.getByEmail(authentication.getName());
        return donationService.createDonation(payload, donor);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public FoodDonation update(
            @PathVariable String id,
            @Valid @RequestBody DonationPayload payload,
            Authentication authentication) {
        User actor = authService.getByEmail(authentication.getName());
        return donationService.updateDonation(id, payload, actor);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public void delete(@PathVariable String id, Authentication authentication) {
        User actor = authService.getByEmail(authentication.getName());
        donationService.deleteDonation(id, actor);
    }

    @PostMapping("/{id}/report")
    @ResponseStatus(HttpStatus.CREATED)
    public SafetyReport reportUnsafe(
            @PathVariable String id,
            @Valid @RequestBody ReportPayload payload,
            Authentication authentication) {
        User reporter = authService.getByEmail(authentication.getName());
        return donationService.reportUnsafeFood(id, payload.reason(), reporter);
    }
}
