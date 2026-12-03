package com.foodbridge.controller;

import com.foodbridge.model.RescueNotification;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.NotificationService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final AuthService authService;

    public NotificationController(NotificationService notificationService, AuthService authService) {
        this.notificationService = notificationService;
        this.authService = authService;
    }

    @GetMapping
    public List<RescueNotification> list(Authentication authentication) {
        User user = authService.getByEmail(authentication.getName());
        return notificationService.getRecentForRole(user.getRole().name());
    }

    @PatchMapping("/{id}/read")
    public RescueNotification markRead(@PathVariable String id) {
        return notificationService.markRead(id);
    }
}
