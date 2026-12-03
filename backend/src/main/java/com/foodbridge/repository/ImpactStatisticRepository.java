package com.foodbridge.repository;

import com.foodbridge.model.ImpactStatistic;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface ImpactStatisticRepository extends MongoRepository<ImpactStatistic, String> {
    Optional<ImpactStatistic> findByPeriodKey(String periodKey);
}
