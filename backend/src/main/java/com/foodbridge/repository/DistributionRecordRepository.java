package com.foodbridge.repository;

import com.foodbridge.model.DistributionRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DistributionRecordRepository extends MongoRepository<DistributionRecord, String> {
    List<DistributionRecord> findAllByOrderByScheduleDateTimeAsc();
}
