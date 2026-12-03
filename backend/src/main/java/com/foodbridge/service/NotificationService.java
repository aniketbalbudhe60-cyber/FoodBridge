package com.foodbridge.service;

import com.foodbridge.model.RescueNotification;
import com.foodbridge.repository.RescueNotificationRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    private final RescueNotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(
            RescueNotificationRepository notificationRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public RescueNotification publish(
            String recipientRole,
            String recipientUserId,
            String type,
            String title,
            String message,
            String donationId,
            String severity) {
        RescueNotification notification = new RescueNotification();
        notification.setRecipientRole(recipientRole);
        notification.setRecipientUserId(recipientUserId);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setDonationId(donationId);
        notification.setSeverity(severity);

        RescueNotification saved = notificationRepository.save(notification);
        messagingTemplate.convertAndSend("/topic/alerts", saved);
        if (recipientRole != null && !recipientRole.isBlank()) {
            messagingTemplate.convertAndSend("/topic/role/" + recipientRole.toLowerCase(), saved);
        }
        return saved;
    }

    public List<RescueNotification> getRecentForRole(String role) {
        if (role == null || role.isBlank() || role.equalsIgnoreCase("ADMIN")) {
            return notificationRepository.findTop30ByOrderByCreatedAtDesc();
        }
        return notificationRepository.findTop30ByRecipientRoleOrRecipientRoleOrderByCreatedAtDesc(role.toUpperCase(), "ALL");
    }

    public RescueNotification markRead(String id) {
        RescueNotification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found: " + id));
        notification.setRead(true);
        return notificationRepository.save(notification);
    }
}
