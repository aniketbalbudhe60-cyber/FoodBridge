package com.foodbridge.controller;

import com.foodbridge.dto.AuthDtos.AuthResponse;
import com.foodbridge.dto.AuthDtos.ForgotPasswordRequest;
import com.foodbridge.dto.AuthDtos.LoginRequest;
import com.foodbridge.dto.AuthDtos.MessageResponse;
import com.foodbridge.dto.AuthDtos.RegisterRequest;
import com.foodbridge.dto.AuthDtos.ResetPasswordRequest;
import com.foodbridge.dto.AuthDtos.UserProfileDto;
import com.foodbridge.dto.AuthDtos.VerifyEmailRequest;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/resend-verification")
    public MessageResponse resendVerification(@Valid @RequestBody ForgotPasswordRequest request) {
        return authService.resendVerification(request.email());
    }

    @PostMapping("/verify-email")
    public MessageResponse verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        return authService.verifyEmail(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/forgot-password")
    public MessageResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return authService.forgotPassword(request.email());
    }

    @PostMapping("/reset-password")
    public MessageResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return authService.resetPassword(request);
    }

    @GetMapping("/me")
    public UserProfileDto me(Authentication authentication) {
        User user = authService.getByEmail(authentication.getName());
        return AuthService.toProfile(user);
    }
}
