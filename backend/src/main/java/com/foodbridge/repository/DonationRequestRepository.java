package com.foodbridge.repository;

import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.RequestStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DonationRequestRepository extends MongoRepository<DonationRequest, String> {
    List<DonationRequest> findByNgoIdOrderByCreatedAtDesc(String ngoId);
    List<DonationRequest> findByDonorIdOrderByCreatedAtDesc(String donorId);
    List<DonationRequest> findByDonationId(String donationId);
    boolean existsByDonationIdAndNgoIdAndStatus(String donationId, String ngoId, RequestStatus status);
    long countByStatus(RequestStatus status);
}
