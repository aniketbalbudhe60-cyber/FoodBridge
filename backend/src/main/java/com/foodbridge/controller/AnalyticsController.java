package com.foodbridge.controller;

import com.foodbridge.dto.PlatformDtos.AnalyticsOverviewDto;
import com.foodbridge.dto.PlatformDtos.ImpactDetailsDto;
import com.foodbridge.dto.PlatformDtos.MonthlyStatDto;
import com.foodbridge.service.AnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public AnalyticsOverviewDto overview() {
        return analyticsService.getOverview();
    }

    @GetMapping("/monthly")
    public List<MonthlyStatDto> monthly() {
        return analyticsService.getMonthlyStats();
    }

    @GetMapping("/impact")
    public ImpactDetailsDto impact() {
        return analyticsService.getImpactDetails();
    }
}
