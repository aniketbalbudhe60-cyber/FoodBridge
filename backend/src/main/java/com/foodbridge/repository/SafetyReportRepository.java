package com.foodbridge.repository;

import com.foodbridge.model.SafetyReport;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SafetyReportRepository extends MongoRepository<SafetyReport, String> {
    List<SafetyReport> findAllByOrderByCreatedAtDesc();
}
