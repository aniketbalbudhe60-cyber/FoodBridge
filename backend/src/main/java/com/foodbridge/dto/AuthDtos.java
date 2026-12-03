package com.foodbridge.dto;

import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank String name,
            @Email @NotBlank String email,
            @NotBlank String password,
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

    public record UserProfileDto(
            String id,
            String name,
            String email,
            Role role,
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
}
