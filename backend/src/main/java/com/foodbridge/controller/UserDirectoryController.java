package com.foodbridge.controller;

import com.foodbridge.dto.AuthDtos.UserProfileDto;
import com.foodbridge.dto.DonationDtos.LocationUpdateRequest;
import com.foodbridge.model.Role;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.service.AuthService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserDirectoryController {

    private final UserRepository userRepository;
    private final AuthService authService;

    public UserDirectoryController(UserRepository userRepository, AuthService authService) {
        this.userRepository = userRepository;
        this.authService = authService;
    }

    @GetMapping("/ngos")
    public List<UserProfileDto> listNgos() {
        return userRepository.findByRole(Role.NGO).stream().map(AuthService::toProfile).toList();
    }

    @GetMapping("/volunteers")
    public List<UserProfileDto> listVolunteers() {
        return userRepository.findByRole(Role.VOLUNTEER).stream().map(AuthService::toProfile).toList();
    }

    @PatchMapping("/me/location")
    public UserProfileDto updateLocation(
            @RequestBody LocationUpdateRequest request,
            Authentication authentication) {
        return authService.updateLocationAndAvailability(
                authentication.getName(),
                request.latitude(),
                request.longitude(),
                request.available()
        );
    }
}
