package com.foodbridge.controller;

import com.foodbridge.dto.AuthDtos.UserProfileDto;
import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.Role;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.service.AuthService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserDirectoryController {

    private final UserRepository userRepository;

    public UserDirectoryController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/ngos")
    public List<UserProfileDto> listNgos() {
        return userRepository.findByRoleAndApprovalStatus(Role.NGO, ApprovalStatus.APPROVED)
                .stream()
                .map(AuthService::toProfile)
                .toList();
    }

    @GetMapping("/volunteers")
    public List<UserProfileDto> listVolunteers() {
        return userRepository.findByRoleAndApprovalStatus(Role.VOLUNTEER, ApprovalStatus.APPROVED)
                .stream()
                .map(AuthService::toProfile)
                .toList();
    }
}
