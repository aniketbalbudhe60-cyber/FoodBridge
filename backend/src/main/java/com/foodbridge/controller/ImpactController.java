package com.foodbridge.controller;

import com.foodbridge.dto.DonationDtos.ImpactSummaryDto;
import com.foodbridge.service.ImpactService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/impact")
public class ImpactController {

    private final ImpactService impactService;

    public ImpactController(ImpactService impactService) {
        this.impactService = impactService;
    }

    @GetMapping("/summary")
    public ImpactSummaryDto summary() {
        return impactService.getImpactSummary();
    }
}
