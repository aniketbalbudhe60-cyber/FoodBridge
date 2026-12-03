package com.foodbridge.dto;

import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank String name,
            @Email @NotBlank String email,
            @NotBlank @Size(min = 6) String password,
            @NotNull Role role,
            String phone,
            String organizationName,
            String address,
            Double latitude,
            Double longitude,
            Double capacityKg,
            List<FoodCategory> preferredCategories,
            List<String> dietarySupport,
            String vehicleType
    ) {}

    public record LoginRequest(
            @Email @NotBlank String email,
            @NotBlank String password
    ) {}

    public record VerifyEmailRequest(
            @Email @NotBlank String email,
            @NotBlank String otp
    ) {}

    public record ForgotPasswordRequest(
            @Email @NotBlank String email
    ) {}

    public record ResetPasswordRequest(
            @Email @NotBlank String email,
            @NotBlank String otp,
            @NotBlank @Size(min = 6) String newPassword
    ) {}

    public record UserProfileDto(
            String id,
            String name,
            String email,
            Role role,
            ApprovalStatus approvalStatus,
            boolean emailVerified,
            String phone,
            String organizationName,
            String address,
            double latitude,
            double longitude,
            double capacityKg,
            double currentLoadKg,
            List<FoodCategory> preferredCategories,
            List<String> dietarySupport,
            String vehicleType,
            boolean available
    ) {}

    public record AuthResponse(
            String token,
            UserProfileDto user
    ) {}

    public record MessageResponse(
            String message,
            String devOtp
    ) {}
}
