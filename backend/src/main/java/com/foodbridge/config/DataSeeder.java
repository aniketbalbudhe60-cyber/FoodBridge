package com.foodbridge.config;

import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.Role;
import com.foodbridge.model.StorageCondition;
import com.foodbridge.model.User;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final FoodDonationRepository donationRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            FoodDonationRepository donationRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.donationRepository = donationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        try {
            if (userRepository.count() > 0) {
                return;
            }
            seedInitialData();
        } catch (Exception ex) {
            log.warn("Skipping initial MongoDB seeding ({}). Ensure MongoDB is running.", ex.getMessage());
        }
    }

    private void seedInitialData() {
        User donor = createUser(
                "GreenLeaf Catering", "donor@foodbridge.org", Role.DONOR,
                "GreenLeaf Kitchen & Events", "MG Road, Bengaluru", 12.9756, 77.6066,
                0, List.of(), List.of(), null
        );
        User ngo1 = createUser(
                "Hope Kitchen Shelter", "ngo@foodbridge.org", Role.NGO,
                "Hope Kitchen Shelter", "Indiranagar, Bengaluru", 12.9784, 77.6408,
                250, List.of(FoodCategory.COOKED_MEALS, FoodCategory.PRODUCE, FoodCategory.BAKERY),
                List.of("vegetarian", "vegan", "halal"), null
        );
        User ngo2 = createUser(
                "Sunrise Community Trust", "sunrise@foodbridge.org", Role.NGO,
                "Sunrise Community Trust", "Koramangala, Bengaluru", 12.9352, 77.6245,
                180, List.of(FoodCategory.GRAINS, FoodCategory.PACKAGED, FoodCategory.DAIRY),
                List.of("vegetarian"), null
        );
        User volunteer = createUser(
                "Aarav Sharma", "volunteer@foodbridge.org", Role.VOLUNTEER,
                "FoodBridge Fleet", "Ulsoor, Bengaluru", 12.9817, 77.6285,
                0, List.of(), List.of(), "REFRIGERATED_VAN"
        );
        createUser(
                "Platform Coordinator", "admin@foodbridge.org", Role.ADMIN,
                "FoodBridge Ops", "Central Hub, Bengaluru", 12.9716, 77.5946,
                0, List.of(), List.of(), null
        );

        FoodDonation d1 = new FoodDonation();
        d1.setDonorId(donor.getId());
        d1.setDonorName(donor.getOrganizationName());
        d1.setTitle("Hot Veg Pulao & Dal Trays (Corporate Lunch Surplus)");
        d1.setDescription("Freshly prepared, sealed gastronorm trays held at 65C.");
        d1.setCategory(FoodCategory.COOKED_MEALS);
        d1.setStorageCondition(StorageCondition.HEATED_HOLDING);
        d1.setQuantityKg(36.0);
        d1.setServingsEstimate(80);
        d1.setDietaryTags(List.of("vegetarian"));
        d1.setPickupAddress("14 MG Road, Bengaluru");
        d1.setLatitude(12.9756);
        d1.setLongitude(77.6066);
        d1.setExpiresAt(Instant.now().plus(2, ChronoUnit.HOURS));
        d1.setUrgencyScore(89.5);
        d1.setRiskLevel("CRITICAL");
        d1.setPriorityAction("Immediate express dispatch (< 90 mins)");
        d1.setCo2SavedKg(111.6);
        d1.setStatus(DonationStatus.AVAILABLE);

        FoodDonation d2 = new FoodDonation();
        d2.setDonorId(donor.getId());
        d2.setDonorName("FreshMart Supermarket");
        d2.setTitle("Organic Bananas, Tomatoes & Leafy Greens");
        d2.setDescription("Grade-A produce crates surplus from morning stock rotation.");
        d2.setCategory(FoodCategory.PRODUCE);
        d2.setStorageCondition(StorageCondition.REFRIGERATED);
        d2.setQuantityKg(45.0);
        d2.setServingsEstimate(100);
        d2.setDietaryTags(List.of("vegetarian", "vegan"));
        d2.setPickupAddress("80 Feet Rd, Indiranagar, Bengaluru");
        d2.setLatitude(12.9719);
        d2.setLongitude(77.6412);
        d2.setExpiresAt(Instant.now().plus(18, ChronoUnit.HOURS));
        d2.setUrgencyScore(54.0);
        d2.setRiskLevel("MEDIUM");
        d2.setPriorityAction("Schedule same-day redistribution window");
        d2.setCo2SavedKg(81.0);
        d2.setStatus(DonationStatus.CLAIMED);
        d2.setClaimedByNgoId(ngo1.getId());
        d2.setClaimedByNgoName(ngo1.getOrganizationName());

        FoodDonation d3 = new FoodDonation();
        d3.setDonorId(donor.getId());
        d3.setDonorName("Artisan Bakehouse");
        d3.setTitle("Whole Wheat Loaves & Multigrain Rolls");
        d3.setDescription("Unsold end-of-day bakery batch packed in food-grade crates.");
        d3.setCategory(FoodCategory.BAKERY);
        d3.setStorageCondition(StorageCondition.AMBIENT);
        d3.setQuantityKg(22.5);
        d3.setServingsEstimate(50);
        d3.setDietaryTags(List.of("vegetarian"));
        d3.setPickupAddress("Church Street, Bengaluru");
        d3.setLatitude(12.9749);
        d3.setLongitude(77.6039);
        d3.setExpiresAt(Instant.now().minus(1, ChronoUnit.HOURS));
        d3.setUrgencyScore(68.0);
        d3.setRiskLevel("HIGH");
        d3.setPriorityAction("Prioritize nearby NGO & volunteer assignment");
        d3.setCo2SavedKg(36.0);
        d3.setStatus(DonationStatus.DELIVERED);
        d3.setClaimedByNgoId(ngo1.getId());
        d3.setClaimedByNgoName(ngo1.getOrganizationName());
        d3.setAssignedVolunteerId(volunteer.getId());
        d3.setAssignedVolunteerName(volunteer.getName());
        d3.setDeliveredAt(Instant.now().minus(3, ChronoUnit.HOURS));

        donationRepository.saveAll(List.of(d1, d2, d3));
        log.info("Seeded FoodBridge demo accounts (password: FoodBridge@123) and sample donations.");
    }

    private User createUser(
            String name, String email, Role role, String org, String address,
            double lat, double lng, double capacityKg, List<FoodCategory> categories,
            List<String> dietary, String vehicleType) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("FoodBridge@123"));
        u.setRole(role);
        u.setOrganizationName(org);
        u.setAddress(address);
        u.setLatitude(lat);
        u.setLongitude(lng);
        u.setCapacityKg(capacityKg);
        u.setPreferredCategories(categories);
        u.setDietarySupport(dietary);
        if (vehicleType != null) {
            u.setVehicleType(vehicleType);
        }
        return userRepository.save(u);
    }
}
