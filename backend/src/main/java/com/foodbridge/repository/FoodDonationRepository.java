package com.foodbridge.repository;

import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface FoodDonationRepository extends MongoRepository<FoodDonation, String> {
    List<FoodDonation> findAllByOrderByUrgencyScoreDesc();
    List<FoodDonation> findByStatusOrderByUrgencyScoreDesc(DonationStatus status);
    List<FoodDonation> findByDonorIdOrderByCreatedAtDesc(String donorId);
    List<FoodDonation> findByClaimedByNgoIdOrderByUpdatedAtDesc(String ngoId);
    List<FoodDonation> findByAssignedVolunteerIdOrderByUpdatedAtDesc(String volunteerId);
}
