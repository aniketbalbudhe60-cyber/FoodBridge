package com.foodbridge.repository;

import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.Role;
import com.foodbridge.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    List<User> findByRole(Role role);
    List<User> findByRoleAndApprovalStatus(Role role, ApprovalStatus status);
    List<User> findByRoleAndApprovalStatusAndAvailableTrue(Role role, ApprovalStatus status);
    long countByRole(Role role);
}
