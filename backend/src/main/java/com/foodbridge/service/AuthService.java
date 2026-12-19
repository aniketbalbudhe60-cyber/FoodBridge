package com.foodbridge.service;

import com.foodbridge.dto.AuthDtos.AuthResponse;
import com.foodbridge.dto.AuthDtos.LoginRequest;
import com.foodbridge.dto.AuthDtos.MessageResponse;
import com.foodbridge.dto.AuthDtos.RegisterRequest;
import com.foodbridge.dto.AuthDtos.ResetPasswordRequest;
import com.foodbridge.dto.AuthDtos.UserProfileDto;
import com.foodbridge.dto.AuthDtos.VerifyEmailRequest;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.exception.ConflictException;
import com.foodbridge.exception.ForbiddenException;
import com.foodbridge.exception.ResourceNotFoundException;
import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.Role;
import com.foodbridge.model.User;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final EmailService emailService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            EmailService emailService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.emailService = emailService;
    }

    public MessageResponse register(RegisterRequest request) {
        if (request.role() == Role.ADMIN) {
            throw new ForbiddenException("Admin accounts cannot be created via public registration");
        }
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists");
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

        boolean needsAdminApproval = request.role() == Role.NGO || request.role() == Role.VOLUNTEER;
        user.setApprovalStatus(needsAdminApproval ? ApprovalStatus.PENDING : ApprovalStatus.APPROVED);
        user.setEmailVerified(false);
        String otp = issueVerificationCode(user);

        String msg = needsAdminApproval
                ? "Registration successful! Verify your email OTP, then await Admin approval for your " + request.role() + " account."
                : "Registration successful! Verify your email using the 6-digit OTP sent to your email.";
        return new MessageResponse(msg, emailService.isPreview() ? otp : null);
    }

    private String issueVerificationCode(User user) {
        String otp = generateOtp();
        emailService.sendOtp(user.getEmail(), "FoodBridge email verification",
                "Your FoodBridge verification code is " + otp + ". It expires in 15 minutes.");
        user.setVerificationOtp(otp);
        user.setOtpExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        userRepository.save(user);
        return otp;
    }

    public MessageResponse resendVerification(String email) {
        User user = userRepository.findByEmail(email.trim().toLowerCase()).orElse(null);
        String message = "If this account needs verification, check your inbox for a new code.";
        if (user == null || user.isEmailVerified()) return new MessageResponse(message, null);
        checkCooldown(user.getOtpExpiresAt());
        String otp = issueVerificationCode(user);
        return new MessageResponse(message, emailService.isPreview() ? otp : null);
    }

    private void checkCooldown(Instant expiresAt) {
        if (expiresAt != null && expiresAt.isAfter(Instant.now().plusSeconds(14 * 60))) {
            throw new BadRequestException("Wait one minute before requesting another code.");
        }
    }

    public MessageResponse verifyEmail(VerifyEmailRequest request) {
        User user = getByEmail(request.email());
        if (user.isEmailVerified()) {
            return new MessageResponse("Email is already verified.", null);
        }
        if (user.getVerificationOtp() == null || !user.getVerificationOtp().equals(request.otp().trim())) {
            throw new BadRequestException("Invalid verification OTP");
        }
        if (user.getOtpExpiresAt() == null || user.getOtpExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Verification OTP has expired");
        }

        user.setEmailVerified(true);
        user.setVerificationOtp(null);
        user.setOtpExpiresAt(null);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);

        String message = user.getApprovalStatus() == ApprovalStatus.PENDING
                ? "Email verified! Your account is pending Admin approval before login."
                : "Email verified successfully! You can now sign in.";
        return new MessageResponse(message, null);
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
        User user = getByEmail(email);

        if (!user.isEmailVerified()) {
            throw new ForbiddenException("Please verify your email OTP before signing in");
        }
        if (user.getApprovalStatus() == ApprovalStatus.PENDING) {
            throw new ForbiddenException("Your " + user.getRole() + " account is awaiting Admin approval");
        }
        if (user.getApprovalStatus() == ApprovalStatus.REJECTED) {
            throw new ForbiddenException("Your account application was rejected by Admin");
        }
        if (user.getApprovalStatus() == ApprovalStatus.SUSPENDED) {
            throw new ForbiddenException("This account has been suspended");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toProfile(user));
    }

    public MessageResponse forgotPassword(String rawEmail) {
        String email = rawEmail.trim().toLowerCase();
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return new MessageResponse("If an account exists for that email, a reset OTP has been sent.", null);
        }
        checkCooldown(user.getResetOtpExpiresAt());
        String otp = generateOtp();
        emailService.sendOtp(email, "FoodBridge password reset",
                "Your FoodBridge password reset code is " + otp + ". It expires in 15 minutes.");
        user.setResetOtp(otp);
        user.setResetOtpExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        userRepository.save(user);
        return new MessageResponse(
                "Password reset OTP sent.",
                emailService.isPreview() ? otp : null
        );
    }

    public MessageResponse resetPassword(ResetPasswordRequest request) {
        User user = getByEmail(request.email());
        if (user.getResetOtp() == null || !user.getResetOtp().equals(request.otp().trim())) {
            throw new BadRequestException("Invalid password reset OTP");
        }
        if (user.getResetOtpExpiresAt() == null || user.getResetOtpExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Reset OTP has expired");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setResetOtp(null);
        user.setResetOtpExpiresAt(null);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        return new MessageResponse("Password has been reset successfully.", null);
    }

    public User getByEmail(String email) {
        return userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private String generateOtp() {
        return String.format("%06d", RANDOM.nextInt(1_000_000));
    }

    public static UserProfileDto toProfile(User user) {
        return new UserProfileDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getApprovalStatus(),
                user.isEmailVerified(),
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
