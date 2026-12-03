package com.foodbridge.service;

import com.foodbridge.dto.DonationDtos.ImpactSummaryDto;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.repository.FoodDonationRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ImpactService {

    private final FoodDonationRepository donationRepository;

    public ImpactService(FoodDonationRepository donationRepository) {
        this.donationRepository = donationRepository;
    }

    public ImpactSummaryDto getImpactSummary() {
        List<FoodDonation> all = donationRepository.findAll();

        double totalKgRescued = 0.0;
        double co2Prevented = 0.0;
        long mealsSaved = 0L;
        long activeCount = 0L;
        long deliveredCount = 0L;
        long criticalCount = 0L;
        Map<String, Double> byCategory = new LinkedHashMap<>();

        for (FoodDonation d : all) {
            boolean rescued = d.getStatus() == DonationStatus.DELIVERED
                    || d.getStatus() == DonationStatus.PICKED_UP
                    || d.getStatus() == DonationStatus.DISPATCHED
                    || d.getStatus() == DonationStatus.CLAIMED;

            if (rescued) {
                totalKgRescued += d.getQuantityKg();
                co2Prevented += d.getCo2SavedKg();
                mealsSaved += d.getServingsEstimate();
            }

            if (d.getStatus() == DonationStatus.DELIVERED) {
                deliveredCount++;
            } else if (d.getStatus() != DonationStatus.EXPIRED) {
                activeCount++;
                if ("CRITICAL".equalsIgnoreCase(d.getRiskLevel()) || "HIGH".equalsIgnoreCase(d.getRiskLevel())) {
                    criticalCount++;
                }
            }

            String cat = d.getCategory() != null ? d.getCategory().name() : "OTHER";
            byCategory.merge(cat, d.getQuantityKg(), Double::sum);
        }

        long waterSavedLiters = Math.round(totalKgRescued * 1050.0);
        double economicValueUsd = Math.round(totalKgRescued * 3.85 * 100.0) / 100.0;

        return new ImpactSummaryDto(
                Math.round(totalKgRescued * 10.0) / 10.0,
                mealsSaved,
                Math.round(co2Prevented * 10.0) / 10.0,
                waterSavedLiters,
                economicValueUsd,
                all.size(),
                activeCount,
                deliveredCount,
                criticalCount,
                byCategory
        );
    }
}
