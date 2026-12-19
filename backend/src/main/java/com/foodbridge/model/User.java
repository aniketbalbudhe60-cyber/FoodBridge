package com.foodbridge.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "users")
public class User {

    @Id
    private String id;
    private String name;

    @Indexed(unique = true)
    private String email;

    private String passwordHash;

    @Indexed
    private Role role;

    @Indexed
    private ApprovalStatus approvalStatus = ApprovalStatus.APPROVED;

    private boolean emailVerified = false;
    private String verificationOtp;
    private String resetOtp;
    private Instant otpExpiresAt;
    private Instant resetOtpExpiresAt;

    private String phone;
    private String organizationName;
    private String address;
    private double latitude;
    private double longitude;

    // NGO requirements & capacity
    private double capacityKg = 150.0;
    private double currentLoadKg = 0.0;
    private List<FoodCategory> preferredCategories = new ArrayList<>();
    private List<String> dietarySupport = new ArrayList<>();

    // Volunteer attributes
    private String vehicleType = "VAN";
    private boolean available = true;

    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public ApprovalStatus getApprovalStatus() { return approvalStatus; }
    public void setApprovalStatus(ApprovalStatus approvalStatus) { this.approvalStatus = approvalStatus; }
    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }
    public String getVerificationOtp() { return verificationOtp; }
    public void setVerificationOtp(String verificationOtp) { this.verificationOtp = verificationOtp; }
    public String getResetOtp() { return resetOtp; }
    public void setResetOtp(String resetOtp) { this.resetOtp = resetOtp; }
    public Instant getResetOtpExpiresAt() { return resetOtpExpiresAt; }
    public void setResetOtpExpiresAt(Instant expiresAt) { this.resetOtpExpiresAt = expiresAt; }
    public Instant getOtpExpiresAt() { return otpExpiresAt; }
    public void setOtpExpiresAt(Instant otpExpiresAt) { this.otpExpiresAt = otpExpiresAt; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getOrganizationName() { return organizationName; }
    public void setOrganizationName(String organizationName) { this.organizationName = organizationName; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }
    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
    public double getCapacityKg() { return capacityKg; }
    public void setCapacityKg(double capacityKg) { this.capacityKg = capacityKg; }
    public double getCurrentLoadKg() { return currentLoadKg; }
    public void setCurrentLoadKg(double currentLoadKg) { this.currentLoadKg = currentLoadKg; }
    public List<FoodCategory> getPreferredCategories() { return preferredCategories; }
    public void setPreferredCategories(List<FoodCategory> preferredCategories) { this.preferredCategories = preferredCategories; }
    public List<String> getDietarySupport() { return dietarySupport; }
    public void setDietarySupport(List<String> dietarySupport) { this.dietarySupport = dietarySupport; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
