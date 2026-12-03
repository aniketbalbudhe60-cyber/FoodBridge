package com.foodbridge.config;

import com.foodbridge.model.ApprovalStatus;
import com.foodbridge.model.DietaryType;
import com.foodbridge.model.DistributionRecord;
import com.foodbridge.model.DonationStatus;
import com.foodbridge.model.FoodCategory;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.QuantityUnit;
import com.foodbridge.model.Role;
import com.foodbridge.model.StorageCondition;
import com.foodbridge.model.User;
import com.foodbridge.repository.DistributionRecordRepository;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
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
    private final DistributionRecordRepository distributionRepository;
    private final MongoTemplate mongoTemplate;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            FoodDonationRepository donationRepository,
            DistributionRecordRepository distributionRepository,
            MongoTemplate mongoTemplate,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.donationRepository = donationRepository;
        this.distributionRepository = distributionRepository;
        this.mongoTemplate = mongoTemplate;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        try {
            seedDemoUsersAndData();
        } catch (IllegalArgumentException ex) {
            log.warn("Detected legacy prototype schema ({}); resetting demo collections and reseeding.", ex.getMessage());
            try {
                mongoTemplate.remove(new Query(), "users");
                mongoTemplate.remove(new Query(), "donations");
                seedDemoUsersAndData();
            } catch (Exception retryEx) {
                log.warn("Reseeding failed ({}).", retryEx.getMessage());
            }
        } catch (Exception ex) {
            log.warn("Skipping MongoDB seeding ({}). Ensure MongoDB is reachable.", ex.getMessage());
        }
    }

    private void seedDemoUsersAndData() {
        User donor = ensureDemoUser(
                "GreenLeaf Catering", "donor@foodbridge.org", Role.DONOR,
                "GreenLeaf Kitchen & Events", "14 MG Road, Bengaluru", 12.9756, 77.6066,
                0, List.of(), null, "+91 98450 11223"
        );
        User ngo1 = ensureDemoUser(
                "Hope Kitchen NGO", "ngo@foodbridge.org", Role.NGO,
                "Hope Kitchen Shelter", "Indiranagar, Bengaluru", 12.9784, 77.6408,
                250, List.of(FoodCategory.COOKED_FOOD, FoodCategory.VEGETABLES, FoodCategory.BAKERY),
                null, "+91 98450 22334"
        );
        ensureDemoUser(
                "Sunrise Community Trust", "sunrise@foodbridge.org", Role.NGO,
                "Sunrise Community Trust", "Koramangala, Bengaluru", 12.9352, 77.6245,
                180, List.of(FoodCategory.PACKAGED_FOOD, FoodCategory.RAW_FOOD, FoodCategory.FRUITS),
                null, "+91 98450 33445"
        );
        User volunteer = ensureDemoUser(
                "Aarav Sharma", "volunteer@foodbridge.org", Role.VOLUNTEER,
                "FoodBridge Fleet", "Ulsoor, Bengaluru", 12.9817, 77.6285,
                0, List.of(), "REFRIGERATED_VAN", "+91 98450 44556"
        );
        ensureDemoUser(
                "Community Receiver", "receiver@foodbridge.org", Role.RECEIVER,
                null, "Shivajinagar, Bengaluru", 12.9857, 77.6057,
                0, List.of(), null, "+91 98450 55667"
        );
        ensureDemoUser(
                "Platform Admin", "admin@foodbridge.org", Role.ADMIN,
                "FoodBridge Operations", "Central Hub, Bengaluru", 12.9716, 77.5946,
                0, List.of(), null, "+91 98450 66778"
        );

        // Clean any legacy-schema documents from earlier prototype if present
        List<FoodDonation> existing = donationRepository.findAll();
        boolean hasLegacy = existing.stream().anyMatch(d -> d.getFoodTitle() == null || d.getExpiryDateTime() == null);
        if (hasLegacy) {
            donationRepository.deleteAll();
            existing = List.of();
        }

        if (existing.isEmpty()) {
            Instant now = Instant.now();

            FoodDonation d1 = new FoodDonation();
            d1.setDonorId(donor.getId());
            d1.setDonorName(donor.getOrganizationName());
            d1.setFoodTitle("Hot Veg Pulao & Dal Trays (Corporate Lunch Surplus)");
            d1.setFoodCategory(FoodCategory.COOKED_FOOD);
            d1.setFoodDescription("Freshly prepared, sealed gastronorm trays held above 60C.");
            d1.setQuantity(36.0);
            d1.setUnit(QuantityUnit.KG);
            d1.setEstimatedKg(36.0);
            d1.setPreparationDateTime(now.minus(1, ChronoUnit.HOURS));
            d1.setExpiryDateTime(now.plus(3, ChronoUnit.HOURS));
            d1.setStorageConditions(StorageCondition.HEATED_HOLDING);
            d1.setDietaryType(DietaryType.VEGETARIAN);
            d1.setPickupAddress("14 MG Road, Bengaluru");
            d1.setLatitude(12.9756);
            d1.setLongitude(77.6066);
            d1.setContactName(donor.getName());
            d1.setContactPhone(donor.getPhone());
            d1.setUrgencyScore(88.5);
            d1.setRiskLevel("CRITICAL");
            d1.setStatus(DonationStatus.AVAILABLE);

            FoodDonation d2 = new FoodDonation();
            d2.setDonorId(donor.getId());
            d2.setDonorName("FreshMart Supermarket");
            d2.setFoodTitle("Organic Bananas, Tomatoes & Leafy Greens");
            d2.setFoodCategory(FoodCategory.FRUITS);
            d2.setFoodDescription("Surplus morning produce crates in cold storage.");
            d2.setQuantity(45.0);
            d2.setUnit(QuantityUnit.KG);
            d2.setEstimatedKg(45.0);
            d2.setPreparationDateTime(now.minus(3, ChronoUnit.HOURS));
            d2.setExpiryDateTime(now.plus(18, ChronoUnit.HOURS));
            d2.setStorageConditions(StorageCondition.REFRIGERATED);
            d2.setDietaryType(DietaryType.VEGAN);
            d2.setPickupAddress("80 Feet Rd, Indiranagar, Bengaluru");
            d2.setLatitude(12.9719);
            d2.setLongitude(77.6412);
            d2.setContactName("FreshMart Manager");
            d2.setContactPhone("+91 98450 99887");
            d2.setUrgencyScore(52.0);
            d2.setRiskLevel("MEDIUM");
            d2.setStatus(DonationStatus.AVAILABLE);

            FoodDonation d3 = new FoodDonation();
            d3.setDonorId(donor.getId());
            d3.setDonorName("Artisan Bakehouse");
            d3.setFoodTitle("Whole Wheat Loaves & Multigrain Rolls");
            d3.setFoodCategory(FoodCategory.BAKERY);
            d3.setFoodDescription("Unsold end-of-day bakery batch in food-grade crates.");
            d3.setQuantity(50.0);
            d3.setUnit(QuantityUnit.PACKETS);
            d3.setEstimatedKg(22.5);
            d3.setPreparationDateTime(now.minus(6, ChronoUnit.HOURS));
            d3.setExpiryDateTime(now.plus(8, ChronoUnit.HOURS));
            d3.setStorageConditions(StorageCondition.AMBIENT);
            d3.setDietaryType(DietaryType.VEGETARIAN);
            d3.setPickupAddress("Church Street, Bengaluru");
            d3.setLatitude(12.9749);
            d3.setLongitude(77.6039);
            d3.setContactName("Bakehouse Lead");
            d3.setContactPhone("+91 98450 77665");
            d3.setUrgencyScore(66.0);
            d3.setRiskLevel("HIGH");
            d3.setStatus(DonationStatus.COMPLETED);
            d3.setAcceptedNgoId(ngo1.getId());
            d3.setAcceptedNgoName(ngo1.getOrganizationName());
            d3.setAssignedVolunteerId(volunteer.getId());
            d3.setAssignedVolunteerName(volunteer.getName());
            d3.setCompletedAt(now.minus(1, ChronoUnit.HOURS));

            donationRepository.saveAll(List.of(d1, d2, d3));
        }

        if (distributionRepository.count() == 0) {
            DistributionRecord dist = new DistributionRecord();
            dist.setNgoId(ngo1.getId());
            dist.setNgoName(ngo1.getOrganizationName());
            dist.setTitle("Evening Community Dinner Drive");
            dist.setLocation("Hope Kitchen Community Hall, Indiranagar, Bengaluru");
            dist.setScheduleDateTime(Instant.now().plus(5, ChronoUnit.HOURS));
            dist.setPortionsAvailable(120);
            dist.setNotes("Hot vegetarian meals served cleanly; bring reusable containers if possible.");
            distributionRepository.save(dist);
        }

        log.info("FoodBridge demo accounts (password: FoodBridge@123) and sample data ready.");
    }

    private User ensureDemoUser(
            String name, String email, Role role, String org, String address,
            double lat, double lng, double capacityKg, List<FoodCategory> categories,
            String vehicleType, String phone) {
        User u = userRepository.findByEmail(email).orElseGet(User::new);
        u.setName(name);
        u.setEmail(email);
        if (u.getPasswordHash() == null || u.getPasswordHash().isBlank()) {
            u.setPasswordHash(passwordEncoder.encode("FoodBridge@123"));
        }
        u.setRole(role);
        u.setEmailVerified(true);
        u.setApprovalStatus(ApprovalStatus.APPROVED);
        u.setPhone(phone);
        u.setOrganizationName(org);
        u.setAddress(address);
        u.setLatitude(lat);
        u.setLongitude(lng);
        if (capacityKg > 0) u.setCapacityKg(capacityKg);
        if (categories != null) u.setPreferredCategories(categories);
        if (vehicleType != null) u.setVehicleType(vehicleType);
        return userRepository.save(u);
    }
}
