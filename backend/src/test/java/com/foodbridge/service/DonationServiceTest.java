package com.foodbridge.service;

import com.foodbridge.dto.DonationDtos.CreateDonationRequest;
import com.foodbridge.dto.DonationDtos.SpoilageAssessmentDto;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.Role;
import com.foodbridge.model.StorageCondition;
import com.foodbridge.model.User;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DonationServiceTest {

    @Mock
    private FoodDonationRepository donationRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AiClientService aiClientService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private DonationService donationService;

    @Test
    void createDonationAppliesAiUrgencyAndPublishesAlert() {
        User donor = new User();
        donor.setId("donor-1");
        donor.setName("GreenLeaf");
        donor.setRole(Role.DONOR);
        donor.setLatitude(12.97);
        donor.setLongitude(77.60);

        when(aiClientService.assessSpoilageRisk(any(), any(), anyDouble(), anyDouble(), anyDouble()))
                .thenReturn(new SpoilageAssessmentDto(91.0, "CRITICAL", "Immediate express dispatch", 1.2, 44, 62.0));
        when(donationRepository.save(any(FoodDonation.class))).thenAnswer(inv -> {
            FoodDonation d = inv.getArgument(0);
            d.setId("don-1");
            return d;
        });

        CreateDonationRequest req = new CreateDonationRequest(
                "Hot Meals", "Freshly packed", FoodCategory.COOKED_MEALS,
                StorageCondition.AMBIENT, 20.0, 1.5, 1.0,
                List.of("vegetarian"), "MG Road", 12.97, 77.60, null
        );

        FoodDonation saved = donationService.createDonation(req, donor);
        assertEquals(91.0, saved.getUrgencyScore());
        assertEquals("CRITICAL", saved.getRiskLevel());
        assertEquals(DonationStatus.AVAILABLE, saved.getStatus());
        verify(notificationService).publish(any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void claimDonationUpdatesStatusAndNgoLoad() {
        User ngo = new User();
        ngo.setId("ngo-1");
        ngo.setOrganizationName("Hope Kitchen");
        ngo.setRole(Role.NGO);
        ngo.setCurrentLoadKg(10.0);

        FoodDonation existing = new FoodDonation();
        existing.setId("don-2");
        existing.setTitle("Fresh Produce");
        existing.setDonorName("FreshMart");
        existing.setQuantityKg(25.0);
        existing.setStatus(DonationStatus.AVAILABLE);

        when(donationRepository.findById("don-2")).thenReturn(Optional.of(existing));
        when(donationRepository.save(any(FoodDonation.class))).thenAnswer(inv -> inv.getArgument(0));

        FoodDonation claimed = donationService.claimDonation("don-2", ngo);
        assertEquals(DonationStatus.CLAIMED, claimed.getStatus());
        assertEquals("ngo-1", claimed.getClaimedByNgoId());
        assertEquals(35.0, ngo.getCurrentLoadKg());
    }
}
