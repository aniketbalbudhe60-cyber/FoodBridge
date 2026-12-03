package com.foodbridge.service;

import com.foodbridge.model.Role;
import com.foodbridge.model.User;
import com.foodbridge.security.JwtService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    @Test
    void generatesAndValidatesJwtToken() {
        JwtService jwtService = new JwtService("test-secret-key-for-foodbridge-jwt-validation-256bits", 3600000L);
        User user = new User();
        user.setId("u-101");
        user.setEmail("donor@foodbridge.org");
        user.setName("GreenLeaf");
        user.setRole(Role.DONOR);

        String token = jwtService.generateToken(user);
        assertEquals("donor@foodbridge.org", jwtService.extractEmail(token));
        assertTrue(jwtService.isTokenValid(token, "donor@foodbridge.org"));
    }
}
