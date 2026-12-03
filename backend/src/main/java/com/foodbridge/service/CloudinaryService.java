package com.foodbridge.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;
import java.util.Map;

@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private final Cloudinary cloudinary;
    private final boolean configured;

    public CloudinaryService(
            @Value("${foodbridge.cloudinary.cloud-name:}") String cloudName,
            @Value("${foodbridge.cloudinary.api-key:}") String apiKey,
            @Value("${foodbridge.cloudinary.api-secret:}") String apiSecret) {
        this.configured = !cloudName.isBlank() && !apiKey.isBlank() && !apiSecret.isBlank();
        if (this.configured) {
            this.cloudinary = new Cloudinary(ObjectUtils.asMap(
                    "cloud_name", cloudName,
                    "api_key", apiKey,
                    "api_secret", apiSecret,
                    "secure", true
            ));
        } else {
            this.cloudinary = null;
        }
    }

    public String uploadImage(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Image file must not be empty");
        }
        if (configured && cloudinary != null) {
            Map<?, ?> result = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap("folder", "foodbridge/donations")
            );
            return String.valueOf(result.get("secure_url"));
        }

        // Local development fallback when Cloudinary credentials are not set
        log.info("Cloudinary credentials not configured; returning inline preview URI for {}", file.getOriginalFilename());
        String contentType = file.getContentType() != null ? file.getContentType() : "image/jpeg";
        String encoded = Base64.getEncoder().encodeToString(file.getBytes());
        return "data:" + contentType + ";base64," + encoded;
    }

    public boolean isConfigured() {
        return configured;
    }
}
