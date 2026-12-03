package com.foodbridge.controller;

import com.foodbridge.dto.PlatformDtos.CreateDistributionPayload;
import com.foodbridge.dto.PlatformDtos.ReceiverInterestPayload;
import com.foodbridge.model.DistributionRecord;
import com.foodbridge.model.ReceiverRequest;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.ReceiverDistributionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class ReceiverDistributionController {

    private final ReceiverDistributionService service;
    private final AuthService authService;

    public ReceiverDistributionController(ReceiverDistributionService service, AuthService authService) {
        this.service = service;
        this.authService = authService;
    }

    @GetMapping("/api/distributions")
    public List<DistributionRecord> listDistributions() {
        return service.listDistributions();
    }

    @PostMapping("/api/distributions")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public DistributionRecord createDistribution(
            @Valid @RequestBody CreateDistributionPayload payload,
            Authentication authentication) {
        User ngo = authService.getByEmail(authentication.getName());
        return service.createDistribution(payload, ngo);
    }

    @PostMapping("/api/receivers/requests")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('RECEIVER', 'ADMIN')")
    public ReceiverRequest registerInterest(
            @Valid @RequestBody ReceiverInterestPayload payload,
            Authentication authentication) {
        User receiver = authService.getByEmail(authentication.getName());
        return service.registerInterest(payload, receiver);
    }

    @GetMapping("/api/receivers/requests/my")
    @PreAuthorize("hasAnyRole('RECEIVER', 'ADMIN')")
    public List<ReceiverRequest> myRequests(Authentication authentication) {
        User receiver = authService.getByEmail(authentication.getName());
        return service.getMyReceiverRequests(receiver);
    }
}
