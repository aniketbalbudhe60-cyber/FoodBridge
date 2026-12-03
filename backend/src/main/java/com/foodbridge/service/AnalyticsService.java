package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.AnalyticsOverviewDto;
import com.foodbridge.dto.PlatformDtos.ImpactDetailsDto;
import com.foodbridge.dto.PlatformDtos.MonthlyStatDto;
import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.Role;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
public class AnalyticsService {

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM").withZone(ZoneOffset.UTC);

    private final FoodDonationRepository donationRepository;
    private final UserRepository userRepository;

    public AnalyticsService(FoodDonationRepository donationRepository, UserRepository userRepository) {
        this.donationRepository = donationRepository;
        this.userRepository = userRepository;
    }

    public AnalyticsOverviewDto getOverview() {
        List<FoodDonation> all = donationRepository.findAll();
        List<FoodDonation> rescued = all.stream().filter(this::isCountedAsRescued).toList();

        double totalKg = rescued.stream()
                .mapToDouble(d -> d.getEstimatedKg() > 0 ? d.getEstimatedKg() : d.getQuantity())
                .sum();
        long meals = Math.round(totalKg / 0.45);
        double co2 = Math.round(totalKg * 2.5 * 10.0) / 10.0;

        long activeNgos = userRepository.findByRoleAndApprovalStatus(Role.NGO, ApprovalStatus.APPROVED).size();
        long activeVolunteers = userRepository.findByRoleAndApprovalStatus(Role.VOLUNTEER, ApprovalStatus.APPROVED).size();

        return new AnalyticsOverviewDto(
                Math.round(totalKg * 10.0) / 10.0,
                meals,
                rescued.size(),
                activeNgos,
                activeVolunteers,
                co2
        );
    }

    public List<MonthlyStatDto> getMonthlyStats() {
        Map<String, double[]> grouped = new TreeMap<>();
        for (FoodDonation d : donationRepository.findAll()) {
            if (!isCountedAsRescued(d) || d.getCreatedAt() == null) continue;
            String key = MONTH_FMT.format(d.getCreatedAt());
            double kg = d.getEstimatedKg() > 0 ? d.getEstimatedKg() : d.getQuantity();
            grouped.computeIfAbsent(key, k -> new double[2]);
            grouped.get(key)[0] += kg;
            grouped.get(key)[1] += 1;
        }
        return grouped.entrySet().stream()
                .map(e -> new MonthlyStatDto(
                        e.getKey(),
                        Math.round(e.getValue()[0] * 10.0) / 10.0,
                        Math.round(e.getValue()[1])
                ))
                .toList();
    }

    public ImpactDetailsDto getImpactDetails() {
        Map<String, Double> categoryBreakdown = new LinkedHashMap<>();
        Map<String, Long> locationBreakdown = new LinkedHashMap<>();

        for (FoodDonation d : donationRepository.findAll()) {
            double kg = d.getEstimatedKg() > 0 ? d.getEstimatedKg() : d.getQuantity();
            String cat = d.getFoodCategory() != null ? d.getFoodCategory().name() : "OTHER";
            categoryBreakdown.merge(cat, kg, Double::sum);

            String loc = d.getPickupAddress() != null && !d.getPickupAddress().isBlank()
                    ? extractArea(d.getPickupAddress())
                    : "Unspecified";
            locationBreakdown.merge(loc, 1L, Long::sum);
        }

        String assumptions = "Estimated metrics convert packets and meal units (~0.45 kg/unit) to kilogram equivalents, "
                + "divide total rescued kg by 0.45 kg per meal to estimate meals redistributed, and apply an average "
                + "2.5 kg CO2e per kg avoided food-waste factor.";
        return new ImpactDetailsDto(categoryBreakdown, locationBreakdown, assumptions);
    }

    private boolean isCountedAsRescued(FoodDonation d) {
        return d.getStatus() == DonationStatus.ACCEPTED
                || d.getStatus() == DonationStatus.ASSIGNED
                || d.getStatus() == DonationStatus.PICKED_UP
                || d.getStatus() == DonationStatus.DELIVERED
                || d.getStatus() == DonationStatus.COMPLETED;
    }

    private String extractArea(String address) {
        String[] parts = address.split(",");
        return parts.length > 1 ? parts[parts.length - 1].trim() : address.trim();
    }
}
