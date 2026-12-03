package com.foodbridge.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "impactStatistics")
public class ImpactStatistic {

    @Id
    private String id;
    private String periodKey; // e.g., "2026-12" or "ALL_TIME"
    private double totalFoodRescuedKg;
    private long estimatedMealsRedistributed;
    private long totalSuccessfulDonations;
    private double estimatedCo2PreventedKg;
    private Instant recordedAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getPeriodKey() { return periodKey; }
    public void setPeriodKey(String periodKey) { this.periodKey = periodKey; }
    public double getTotalFoodRescuedKg() { return totalFoodRescuedKg; }
    public void setTotalFoodRescuedKg(double totalFoodRescuedKg) { this.totalFoodRescuedKg = totalFoodRescuedKg; }
    public long getEstimatedMealsRedistributed() { return estimatedMealsRedistributed; }
    public void setEstimatedMealsRedistributed(long estimatedMealsRedistributed) { this.estimatedMealsRedistributed = estimatedMealsRedistributed; }
    public long getTotalSuccessfulDonations() { return totalSuccessfulDonations; }
    public void setTotalSuccessfulDonations(long totalSuccessfulDonations) { this.totalSuccessfulDonations = totalSuccessfulDonations; }
    public double getEstimatedCo2PreventedKg() { return estimatedCo2PreventedKg; }
    public void setEstimatedCo2PreventedKg(double estimatedCo2PreventedKg) { this.estimatedCo2PreventedKg = estimatedCo2PreventedKg; }
    public Instant getRecordedAt() { return recordedAt; }
    public void setRecordedAt(Instant recordedAt) { this.recordedAt = recordedAt; }
}
