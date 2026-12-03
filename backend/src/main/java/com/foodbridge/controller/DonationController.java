package com.foodbridge.controller;

import com.foodbridge.dto.DonationDtos.CreateDonationRequest;
import com.foodbridge.dto.DonationDtos.DispatchRequest;
import com.foodbridge.dto.DonationDtos.SmartMatchResponse;
import com.foodbridge.dto.DonationDtos.StatusUpdateRequest;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.DonationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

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
    public List<FoodDonation> list(@RequestParam(required = false) DonationStatus status) {
        return donationService.listDonations(status);
    }

    @GetMapping("/{id}")
    public FoodDonation getOne(@PathVariable String id) {
        return donationService.getDonation(id);
    }

    @GetMapping("/{id}/matches")
    public SmartMatchResponse getSmartMatches(@PathVariable String id) {
        return donationService.getMatchesForDonation(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public FoodDonation create(
            @Valid @RequestBody CreateDonationRequest request,
            Authentication authentication) {
        User donor = authService.getByEmail(authentication.getName());
        return donationService.createDonation(request, donor);
    }

    @PostMapping("/{id}/claim")
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public FoodDonation claim(@PathVariable String id, Authentication authentication) {
        User ngo = authService.getByEmail(authentication.getName());
        return donationService.claimDonation(id, ngo);
    }

    @PostMapping("/{id}/dispatch")
    @PreAuthorize("hasAnyRole('VOLUNTEER', 'NGO', 'ADMIN')")
    public FoodDonation dispatch(
            @PathVariable String id,
            @RequestBody(required = false) DispatchRequest request,
            Authentication authentication) {
        User actor = authService.getByEmail(authentication.getName());
        String volunteerId = request != null ? request.volunteerId() : null;
        return donationService.dispatchVolunteer(id, volunteerId, actor);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('VOLUNTEER', 'NGO', 'DONOR', 'ADMIN')")
    public FoodDonation updateStatus(
            @PathVariable String id,
            @Valid @RequestBody StatusUpdateRequest request) {
        return donationService.updateStatus(id, request.status());
    }
}
