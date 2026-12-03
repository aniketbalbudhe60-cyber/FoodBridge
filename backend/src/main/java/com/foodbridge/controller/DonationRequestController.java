package com.foodbridge.controller;

import com.foodbridge.dto.PlatformDtos.CreateRequestPayload;
import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.DonationRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class DonationRequestController {

    private final DonationRequestService requestService;
    private final AuthService authService;

    public DonationRequestController(DonationRequestService requestService, AuthService authService) {
        this.requestService = requestService;
        this.authService = authService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public DonationRequest create(@Valid @RequestBody CreateRequestPayload payload, Authentication authentication) {
        User ngo = authService.getByEmail(authentication.getName());
        return requestService.createRequest(payload, ngo);
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public List<DonationRequest> myRequests(Authentication authentication) {
        User ngo = authService.getByEmail(authentication.getName());
        return requestService.getMyRequests(ngo);
    }

    @GetMapping("/donor")
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public List<DonationRequest> donorIncoming(Authentication authentication) {
        User donor = authService.getByEmail(authentication.getName());
        return requestService.getDonorRequests(donor);
    }

    @PutMapping("/{id}/accept")
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public DonationRequest accept(@PathVariable String id, Authentication authentication) {
        User actor = authService.getByEmail(authentication.getName());
        return requestService.acceptRequest(id, actor);
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public DonationRequest reject(@PathVariable String id, Authentication authentication) {
        User actor = authService.getByEmail(authentication.getName());
        return requestService.rejectRequest(id, actor);
    }

    @PutMapping("/{id}/collect")
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public DonationRequest confirmCollection(@PathVariable String id, Authentication authentication) {
        User actor = authService.getByEmail(authentication.getName());
        return requestService.confirmCollection(id, actor);
    }

    @PutMapping("/{id}/distribute")
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public DonationRequest confirmDistribution(@PathVariable String id, Authentication authentication) {
        User actor = authService.getByEmail(authentication.getName());
        return requestService.confirmDistribution(id, actor);
    }
}
