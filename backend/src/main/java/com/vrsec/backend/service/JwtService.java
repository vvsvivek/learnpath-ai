package com.vrsec.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final int MIN_PRODUCTION_SECRET_LENGTH = 32;

    @Value("${jwt.secret:}")
    private String configuredSecret;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.core.env.Environment environment;

    private String activeSecret;

    private static final long DEFAULT_EXPIRATION_MS = 7 * 24 * 60 * 60 * 1000L; // 7 days
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Returns true when running against a PostgreSQL datasource outside explicit non-prod profiles
     * ({@code staging}, {@code test}, {@code local}), so production deployments fail closed if secrets are missing.
     */
    public static boolean isProductionPostgresRuntime(org.springframework.core.env.Environment env) {
        if (env == null) {
            return false;
        }
        for (String profile : env.getActiveProfiles()) {
            if ("staging".equalsIgnoreCase(profile)
                    || "test".equalsIgnoreCase(profile)
                    || "local".equalsIgnoreCase(profile)) {
                return false;
            }
        }
        String datasourceUrl = env.getProperty("spring.datasource.url", "");
        return datasourceUrl.toLowerCase().contains("postgresql");
    }

    @PostConstruct
    public void init() {
        String trimmed = configuredSecret != null ? configuredSecret.trim() : "";
        boolean prodRuntime = isProductionPostgresRuntime(environment);
        if (!trimmed.isEmpty()) {
            if (prodRuntime && trimmed.length() < MIN_PRODUCTION_SECRET_LENGTH) {
                throw new IllegalStateException(
                        "CRITICAL SECURITY ERROR: JWT_SECRET must be at least 32 characters in production PostgreSQL deployments.");
            }
            if (trimmed.length() < MIN_PRODUCTION_SECRET_LENGTH) {
                log.warn("[SECURITY] JWT_SECRET is shorter than 32 characters in non-production runtime.");
            }
            this.activeSecret = trimmed;
        } else if (prodRuntime) {
            throw new IllegalStateException(
                    "CRITICAL SECURITY ERROR: JWT_SECRET environment variable must be configured in production PostgreSQL deployments.");
        } else {
            // Generate cryptographic 256-bit ephemeral secret in non-production/unit-test runtime
            byte[] randomBytes = new byte[32];
            new SecureRandom().nextBytes(randomBytes);
            this.activeSecret = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
            log.warn("[SECURITY] JWT_SECRET environment variable not set in non-production runtime. Initialized cryptographic ephemeral key.");
        }
    }

    public String generateToken(String email, String role, Long userId) {
        try {
            Map<String, Object> header = new HashMap<>();
            header.put("alg", "HS256");
            header.put("typ", "JWT");

            long now = System.currentTimeMillis();
            Map<String, Object> payload = new HashMap<>();
            payload.put("sub", email);
            payload.put("role", role);
            payload.put("userId", userId);
            payload.put("iat", now / 1000);
            payload.put("exp", (now + DEFAULT_EXPIRATION_MS) / 1000);

            String encodedHeader = Base64.getUrlEncoder().withoutPadding().encodeToString(objectMapper.writeValueAsBytes(header));
            String encodedPayload = Base64.getUrlEncoder().withoutPadding().encodeToString(objectMapper.writeValueAsBytes(payload));
            String data = encodedHeader + "." + encodedPayload;

            String signature = hmacSha256(data, activeSecret);
            return data + "." + signature;
        } catch (Exception e) {
            throw new RuntimeException("Error generating JWT token", e);
        }
    }

    public Map<String, Object> validateAndExtractClaims(String token) {
        try {
            if (token == null || !token.contains(".")) return null;
            String[] parts = token.split("\\.");
            if (parts.length != 3) return null;

            String data = parts[0] + "." + parts[1];
            String expectedSignature = hmacSha256(data, activeSecret);
            if (!MessageDigest.isEqual(
                    expectedSignature.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8))) {
                return null; // Invalid signature
            }

            byte[] decodedHeaderBytes = Base64.getUrlDecoder().decode(parts[0]);
            Map<?, ?> header = objectMapper.readValue(decodedHeaderBytes, Map.class);
            if (header == null || !"HS256".equals(header.get("alg"))) {
                return null;
            }

            byte[] decodedBytes = Base64.getUrlDecoder().decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(decodedBytes, Map.class);
            if (claims == null || claims.get("sub") == null || claims.get("sub").toString().trim().isEmpty()) {
                return null;
            }

            Object expObj = claims.get("exp");
            if (!(expObj instanceof Number)) {
                return null; // Reject tokens missing expiration claim
            }
            long exp = ((Number) expObj).longValue();
            if (System.currentTimeMillis() / 1000 > exp) {
                return null; // Expired
            }
            return claims;
        } catch (Exception e) {
            return null;
        }
    }

    private String hmacSha256(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec secretKeySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(secretKeySpec);
        byte[] hmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(hmac);
    }
}
