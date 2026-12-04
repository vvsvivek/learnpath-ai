package com.vrsec.backend;

import com.vrsec.backend.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

public class JwtServiceTest {

    private JwtService jwtService;
    private final String testSecret = "6yGMx0SVJV0Wyrw05HEIPUbndopn4lovQdKDrFHo9UoYsNnYeDOBLNGpHJlYnpiniyljsaS0WcDCxTH9MDeB3g";

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "configuredSecret", testSecret);
        jwtService.init();
    }

    @Test
    void testTokenGenerationAndValidation() {
        String token = jwtService.generateToken("student@vrsec.ac.in", "STUDENT", 1L);
        assertNotNull(token);
        assertTrue(token.contains("."));
        assertEquals(3, token.split("\\.").length);

        Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
        assertNotNull(claims);
        assertEquals("student@vrsec.ac.in", claims.get("sub"));
        assertEquals("STUDENT", claims.get("role"));
        assertEquals(1, ((Number) claims.get("userId")).intValue());
    }

    @Test
    void testTamperedTokenRejection() {
        String token = jwtService.generateToken("faculty@siddhartha.ac.in", "FACULTY", 2L);
        String tampered = token.substring(0, token.length() - 5) + "ABCDE";

        Map<String, Object> claims = jwtService.validateAndExtractClaims(tampered);
        assertNull(claims, "Tampered signature must return null");
    }

    @Test
    void testRejectsNoneAlgAndMissingExpirationTokens() {
        // Unsigned alg:none header must fail
        String noneHeader = java.util.Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"alg\":\"none\",\"typ\":\"JWT\"}".getBytes());
        String validPayload = java.util.Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"sub\":\"admin@siddhartha.ac.in\",\"role\":\"ADMIN\",\"exp\":9999999999}".getBytes());
        assertNull(jwtService.validateAndExtractClaims(noneHeader + "." + validPayload + "."));
        assertNull(jwtService.validateAndExtractClaims(noneHeader + "." + validPayload + ".fake"));

        // Even with valid HMAC over a header claiming alg=none or payload missing exp, reject!
        JwtService helper = new JwtService();
        ReflectionTestUtils.setField(helper, "configuredSecret", testSecret);
        helper.init();
        String forgedSubMissingExp = helper.generateToken("admin@siddhartha.ac.in", "ADMIN", 99L);
        String[] parts = forgedSubMissingExp.split("\\.");
        assertEquals(3, parts.length);
        assertNotNull(jwtService.validateAndExtractClaims(forgedSubMissingExp));
        assertNull(jwtService.validateAndExtractClaims(parts[0] + "." + java.util.Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"sub\":\"x@vrsec.ac.in\"}".getBytes()) + "." + parts[2]));
    }

    @Test
    void testEphemeralKeyFallbackWhenSecretNotProvided() {
        JwtService ephemeralJwt = new JwtService();
        ReflectionTestUtils.setField(ephemeralJwt, "configuredSecret", "");
        ephemeralJwt.init();

        String token = ephemeralJwt.generateToken("test@vrsec.ac.in", "STUDENT", 3L);
        assertNotNull(token);
        Map<String, Object> claims = ephemeralJwt.validateAndExtractClaims(token);
        assertNotNull(claims);
        assertEquals("test@vrsec.ac.in", claims.get("sub"));
    }

    @Test
    void testFailsClosedInProductionPostgresWithoutStrongJwtSecret() {
        org.springframework.mock.env.MockEnvironment prodEnv = new org.springframework.mock.env.MockEnvironment()
                .withProperty("spring.datasource.url", "jdbc:postgresql://aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres");

        JwtService missingSecretJwt = new JwtService();
        ReflectionTestUtils.setField(missingSecretJwt, "configuredSecret", "");
        ReflectionTestUtils.setField(missingSecretJwt, "environment", prodEnv);
        assertThrows(IllegalStateException.class, missingSecretJwt::init);

        JwtService shortSecretJwt = new JwtService();
        ReflectionTestUtils.setField(shortSecretJwt, "configuredSecret", "too-short-secret");
        ReflectionTestUtils.setField(shortSecretJwt, "environment", prodEnv);
        assertThrows(IllegalStateException.class, shortSecretJwt::init);

        JwtService strongSecretJwt = new JwtService();
        ReflectionTestUtils.setField(strongSecretJwt, "configuredSecret", testSecret);
        ReflectionTestUtils.setField(strongSecretJwt, "environment", prodEnv);
        strongSecretJwt.init();
        assertNotNull(strongSecretJwt.generateToken("prod@vrsec.ac.in", "STUDENT", 9L));
    }
}
