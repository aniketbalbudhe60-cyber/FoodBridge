package com.foodbridge.service;

import com.cloudinary.Cloudinary;
import com.foodbridge.exception.DeliveryException;
import com.cloudinary.utils.ObjectUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URLConnection;
import java.util.Set;
import java.util.Base64;
import java.util.Map;

@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private static final Set<String> TYPES = Set.of("image/jpeg", "image/png", "image/gif", "image/webp");
    private final Cloudinary cloudinary;
    private final boolean configured;

    public CloudinaryService(
            @Value("${foodbridge.cloudinary.cloud-name:}") String cloudName,
            @Value("${foodbridge.cloudinary.api-key:}") String apiKey,
            @Value("${foodbridge.cloudinary.api-secret:}") String apiSecret) {
        this.configured = !cloudName.isBlank() && !apiKey.isBlank() && !apiSecret.isBlank();
        if (!configured && !(cloudName.isBlank() && apiKey.isBlank() && apiSecret.isBlank())) {
            throw new IllegalStateException("Cloudinary requires a cloud name, API key and API secret");
        }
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
        byte[] bytes = file.getBytes();
        String contentType = URLConnection.guessContentTypeFromStream(new ByteArrayInputStream(bytes));
        if (bytes.length >= 12 && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            contentType = "image/webp";
        }
        if (contentType == null || !TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Choose a JPEG, PNG, GIF or WebP image.");
        }
        if (configured) {
            try {
                Map<?, ?> result = cloudinary.uploader().upload(bytes, ObjectUtils.asMap(
                        "folder", "foodbridge/donations", "resource_type", "image"));
                if (result.get("secure_url") instanceof String url && url.startsWith("https://")) {
                    return url;
                }
            } catch (IOException | RuntimeException ex) {
                log.warn("Cloudinary upload failed ({})", ex.getClass().getSimpleName());
            }
            throw new DeliveryException("Photo upload failed. Please try again.");
        }
        String encoded = Base64.getEncoder().encodeToString(bytes);
        return "data:" + contentType + ";base64," + encoded;
    }

    public boolean isConfigured() {
        return configured;
    }
}
