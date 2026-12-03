package com.foodbridge.repository;

import com.foodbridge.model.ReceiverRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ReceiverRequestRepository extends MongoRepository<ReceiverRequest, String> {
    List<ReceiverRequest> findByReceiverIdOrderByCreatedAtDesc(String receiverId);
}
