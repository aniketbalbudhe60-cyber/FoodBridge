package com.foodbridge.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "donations")
public class FoodDonation {

    @Id
    private String id;

    @Indexed
    private String donorId;
    private String donorName;

    private String foodTitle;

    @Indexed
    private FoodCategory foodCategory;
    private String foodDescription;
    private double quantity;
    private QuantityUnit unit = QuantityUnit.KG;
    private double estimatedKg;

    private Instant preparationDateTime;

    @Indexed
    private Instant expiryDateTime;

    private StorageCondition storageConditions;
    private DietaryType dietaryType = DietaryType.VEGETARIAN;
    private String imageUrl;

    private String pickupAddress;
    private double latitude;
    private double longitude;
    private String contactName;
    private String contactPhone;

    private boolean safetyConfirmed = true;
    private boolean unsafeReported = false;

    private double urgencyScore;
    private String riskLevel;

    @Indexed
    private DonationStatus status = DonationStatus.AVAILABLE;

    private String acceptedNgoId;
    private String acceptedNgoName;
    private String assignedVolunteerId;
    private String assignedVolunteerName;

    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();
    private Instant completedAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDonorId() { return donorId; }
    public void setDonorId(String donorId) { this.donorId = donorId; }
    public String getDonorName() { return donorName; }
    public void setDonorName(String donorName) { this.donorName = donorName; }
    public String getFoodTitle() { return foodTitle; }
    public void setFoodTitle(String foodTitle) { this.foodTitle = foodTitle; }
    public FoodCategory getFoodCategory() { return foodCategory; }
    public void setFoodCategory(FoodCategory foodCategory) { this.foodCategory = foodCategory; }
    public String getFoodDescription() { return foodDescription; }
    public void setFoodDescription(String foodDescription) { this.foodDescription = foodDescription; }
    public double getQuantity() { return quantity; }
    public void setQuantity(double quantity) { this.quantity = quantity; }
    public QuantityUnit getUnit() { return unit; }
    public void setUnit(QuantityUnit unit) { this.unit = unit; }
    public double getEstimatedKg() { return estimatedKg; }
    public void setEstimatedKg(double estimatedKg) { this.estimatedKg = estimatedKg; }
    public Instant getPreparationDateTime() { return preparationDateTime; }
    public void setPreparationDateTime(Instant preparationDateTime) { this.preparationDateTime = preparationDateTime; }
    public Instant getExpiryDateTime() { return expiryDateTime; }
    public void setExpiryDateTime(Instant expiryDateTime) { this.expiryDateTime = expiryDateTime; }
    public StorageCondition getStorageConditions() { return storageConditions; }
    public void setStorageConditions(StorageCondition storageConditions) { this.storageConditions = storageConditions; }
    public DietaryType getDietaryType() { return dietaryType; }
    public void setDietaryType(DietaryType dietaryType) { this.dietaryType = dietaryType; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getPickupAddress() { return pickupAddress; }
    public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }
    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }
    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
    public String getContactName() { return contactName; }
    public void setContactName(String contactName) { this.contactName = contactName; }
    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }
    public boolean isSafetyConfirmed() { return safetyConfirmed; }
    public void setSafetyConfirmed(boolean safetyConfirmed) { this.safetyConfirmed = safetyConfirmed; }
    public boolean isUnsafeReported() { return unsafeReported; }
    public void setUnsafeReported(boolean unsafeReported) { this.unsafeReported = unsafeReported; }
    public double getUrgencyScore() { return urgencyScore; }
    public void setUrgencyScore(double urgencyScore) { this.urgencyScore = urgencyScore; }
    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
    public DonationStatus getStatus() { return status; }
    public void setStatus(DonationStatus status) { this.status = status; }
    public String getAcceptedNgoId() { return acceptedNgoId; }
    public void setAcceptedNgoId(String acceptedNgoId) { this.acceptedNgoId = acceptedNgoId; }
    public String getAcceptedNgoName() { return acceptedNgoName; }
    public void setAcceptedNgoName(String acceptedNgoName) { this.acceptedNgoName = acceptedNgoName; }
    public String getAssignedVolunteerId() { return assignedVolunteerId; }
    public void setAssignedVolunteerId(String assignedVolunteerId) { this.assignedVolunteerId = assignedVolunteerId; }
    public String getAssignedVolunteerName() { return assignedVolunteerName; }
    public void setAssignedVolunteerName(String assignedVolunteerName) { this.assignedVolunteerName = assignedVolunteerName; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
