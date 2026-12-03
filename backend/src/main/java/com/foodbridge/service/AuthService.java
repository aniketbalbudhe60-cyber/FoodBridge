package com.foodbridge.service;

import com.foodbridge.dto.AuthDtos.AuthResponse;
import com.foodbridge.dto.AuthDtos.LoginRequest;
import com.foodbridge.dto.AuthDtos.RegisterRequest;
import com.foodbridge.dto.AuthDtos.UserProfileDto;
import com.foodbridge.model.User;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("An account with this email already exists");
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setPhone(request.phone());
        user.setOrganizationName(request.organizationName());
        user.setAddress(request.address());
        user.setLatitude(request.latitude() != null ? request.latitude() : 12.9716);
        user.setLongitude(request.longitude() != null ? request.longitude() : 77.5946);
        if (request.capacityKg() != null && request.capacityKg() > 0) {
            user.setCapacityKg(request.capacityKg());
        }
        if (request.preferredCategories() != null) {
            user.setPreferredCategories(request.preferredCategories());
        }
        if (request.dietarySupport() != null) {
            user.setDietarySupport(request.dietarySupport());
        }
        if (request.vehicleType() != null && !request.vehicleType().isBlank()) {
            user.setVehicleType(request.vehicleType());
        }

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, toProfile(saved));
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
        User user = getByEmail(email);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toProfile(user));
    }

    public User getByEmail(String email) {
        return userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    public UserProfileDto updateLocationAndAvailability(String email, double lat, double lng, Boolean available) {
        User user = getByEmail(email);
        user.setLatitude(lat);
        user.setLongitude(lng);
        if (available != null) {
            user.setAvailable(available);
        }
        return toProfile(userRepository.save(user));
    }

    public static UserProfileDto toProfile(User user) {
        return new UserProfileDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getPhone(),
                user.getOrganizationName(),
                user.getAddress(),
                user.getLatitude(),
                user.getLongitude(),
                user.getCapacityKg(),
                user.getCurrentLoadKg(),
                user.getPreferredCategories() != null ? user.getPreferredCategories() : List.of(),
                user.getDietarySupport() != null ? user.getDietarySupport() : List.of(),
                user.getVehicleType(),
                user.isAvailable()
        );
    }
}
