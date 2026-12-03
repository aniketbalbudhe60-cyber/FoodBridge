package com.foodbridge.repository;

import com.foodbridge.model.VolunteerAssignment;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface VolunteerAssignmentRepository extends MongoRepository<VolunteerAssignment, String> {
    List<VolunteerAssignment> findByVolunteerIdOrderByAssignedAtDesc(String volunteerId);
    List<VolunteerAssignment> findAllByOrderByAssignedAtDesc();
}
