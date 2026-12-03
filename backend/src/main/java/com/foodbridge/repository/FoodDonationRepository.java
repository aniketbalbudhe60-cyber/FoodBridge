package com.foodbridge.repository;

import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodDonation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;
import java.util.List;

public interface FoodDonationRepository extends MongoRepository<FoodDonation, String> {
    List<FoodDonation> findAllByOrderByExpiryDateTimeAsc();
    List<FoodDonation> findByStatusOrderByExpiryDateTimeAsc(DonationStatus status);
    List<FoodDonation> findByDonorIdOrderByCreatedAtDesc(String donorId);
    List<FoodDonation> findByStatusInAndExpiryDateTimeBefore(List<DonationStatus> statuses, Instant cutoff);
}
