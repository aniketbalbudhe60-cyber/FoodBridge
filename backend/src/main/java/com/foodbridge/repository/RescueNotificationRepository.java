package com.foodbridge.repository;

import com.foodbridge.model.RescueNotification;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface RescueNotificationRepository extends MongoRepository<RescueNotification, String> {
    List<RescueNotification> findTop30ByOrderByCreatedAtDesc();
    List<RescueNotification> findTop30ByRecipientRoleOrRecipientRoleOrderByCreatedAtDesc(String role, String allRole);
}
