package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.DonationPayload;
import com.foodbridge.exception.BadRequestException;
import com.foodbridge.model.DietaryType;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.QuantityUnit;
import com.foodbridge.model.StorageCondition;
import com.foodbridge.repository.FoodDonationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ExtendWith(MockitoExtension.class)
class FoodSafetyServiceTest {

    @Mock
    private FoodDonationRepository donationRepository;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private FoodSafetyService foodSafetyService;

    @Test
    void rejectsExpiredFoodDonation() {
        DonationPayload payload = new DonationPayload(
                "Expired Salad", FoodCategory.COOKED_FOOD, "Old", 5.0, QuantityUnit.KG,
                Instant.now().minus(5, ChronoUnit.HOURS),
                Instant.now().minus(1, ChronoUnit.HOURS),
                StorageCondition.AMBIENT, DietaryType.VEGETARIAN, null,
                "MG Road", 12.97, 77.60, "Host", "9999999999", true
        );
        assertThrows(BadRequestException.class, () -> foodSafetyService.validateDonationSafety(payload));
    }

    @Test
    void evaluatesCriticalUrgencyForNearExpiryCookedFood() {
        FoodSafetyService.UrgencyResult res = foodSafetyService.evaluateUrgency(
                FoodCategory.COOKED_FOOD,
                StorageCondition.AMBIENT,
                Instant.now().plus(90, ChronoUnit.MINUTES)
        );
        assertTrue(res.urgencyScore() >= 80.0);
        assertEquals("CRITICAL", res.riskLevel());
    }
}
