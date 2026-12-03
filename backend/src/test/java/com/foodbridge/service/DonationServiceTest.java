package com.foodbridge.service;

import com.foodbridge.dto.PlatformDtos.DonationPayload;
import com.foodbridge.model.DietaryType;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.QuantityUnit;
import com.foodbridge.model.Role;
import com.foodbridge.model.StorageCondition;
import com.foodbridge.model.User;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.SafetyReportRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DonationServiceTest {

    @Mock
    private FoodDonationRepository donationRepository;
    @Mock
    private SafetyReportRepository reportRepository;
    @Mock
    private FoodSafetyService foodSafetyService;
    @Mock
    private SmartMatchingService smartMatchingService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private DonationService donationService;

    @Test
    void createDonationAppliesSafetyAndPublishesNotification() {
        User donor = new User();
        donor.setId("donor-1");
        donor.setName("GreenLeaf");
        donor.setRole(Role.DONOR);

        when(foodSafetyService.estimateWeightKg(20.0, QuantityUnit.KG)).thenReturn(20.0);
        when(foodSafetyService.evaluateUrgency(any(), any(), any()))
                .thenReturn(new FoodSafetyService.UrgencyResult(88.0, "CRITICAL"));
        when(donationRepository.save(any(FoodDonation.class))).thenAnswer(inv -> {
            FoodDonation d = inv.getArgument(0);
            d.setId("don-1");
            return d;
        });

        DonationPayload payload = new DonationPayload(
                "Hot Meals", FoodCategory.COOKED_FOOD, "Freshly packed", 20.0, QuantityUnit.KG,
                Instant.now().minus(30, ChronoUnit.MINUTES),
                Instant.now().plus(2, ChronoUnit.HOURS),
                StorageCondition.HEATED_HOLDING, DietaryType.VEGETARIAN, null,
                "MG Road", 12.97, 77.60, "Host", "9999999999", true
        );

        FoodDonation saved = donationService.createDonation(payload, donor);
        assertEquals(88.0, saved.getUrgencyScore());
        assertEquals("CRITICAL", saved.getRiskLevel());
        assertEquals(DonationStatus.AVAILABLE, saved.getStatus());
        verify(notificationService).publish(any(), any(), any(), any(), any(), any(), any());
    }
}
