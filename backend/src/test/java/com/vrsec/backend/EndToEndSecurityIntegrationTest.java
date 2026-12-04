package com.vrsec.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vrsec.backend.model.Course;
import com.vrsec.backend.model.CoursePhase;
import com.vrsec.backend.model.EmailOtp;
import com.vrsec.backend.model.User;
import com.vrsec.backend.repository.ChatSessionRepository;
import com.vrsec.backend.repository.CoursePhaseRepository;
import com.vrsec.backend.repository.CourseRepository;
import com.vrsec.backend.repository.EmailOtpRepository;
import com.vrsec.backend.repository.UserRepository;
import com.vrsec.backend.service.EmailService;
import com.vrsec.backend.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Full-stack Spring Boot MockMvc security & functional integration test using
 * an isolated H2 (PostgreSQL-mode) database without touching production Supabase data.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:e2esecdb;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "jwt.secret=e2e-integration-test-jwt-secret-key-minimum-64-chars-long-2026-verify",
        "otp.hmac.secret=e2e-integration-test-otp-hmac-secret-minimum-64-chars-long-2026",
        "google.client.id=test-google-client-id.apps.googleusercontent.com",
        "grok.api.key=",
        "brevo.api.key="
})
public class EndToEndSecurityIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailOtpRepository emailOtpRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private CoursePhaseRepository coursePhaseRepository;

    @Autowired
    private ChatSessionRepository chatSessionRepository;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private EmailService emailService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final AtomicReference<String> capturedOtp = new AtomicReference<>();

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
        capturedOtp.set(null);
        when(emailService.sendOtpEmail(anyString(), anyString())).thenAnswer(inv -> {
            capturedOtp.set(inv.getArgument(1));
            return true;
        });
    }

    @Test
    void testHealthAndUnauthenticatedProtection() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/health/db"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.database").value("UP"));

        mockMvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/main/dashboard")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/faculty/overview")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/main/quiz/schema")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/chat/sessions")).andExpect(status().isUnauthorized());

        // Unsigned alg:none JWT rejected
        String noneJwt = java.util.Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"alg\":\"none\",\"typ\":\"JWT\"}".getBytes())
                + "." + java.util.Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"sub\":\"admin@siddhartha.ac.in\",\"role\":\"ADMIN\",\"exp\":9999999999}".getBytes())
                + ".";
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + noneJwt))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testFullStudentLifecycleOtpHmacCrossUserIsolationAndAccountDeletion() throws Exception {
        String aliceEmail = "alice.e2e@vrsec.ac.in";
        String bobEmail = "bob.e2e@vrsec.ac.in";

        // 1. Send OTP -> stored strictly as hmac_sha256$, never plaintext
        mockMvc.perform(post("/api/auth/send-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", aliceEmail,
                                "role", "STUDENT",
                                "mode", "REGISTER"))))
                .andExpect(status().isOk());

        String aliceOtp = capturedOtp.get();
        assertNotNull(aliceOtp);
        assertEquals(6, aliceOtp.length());

        EmailOtp storedOtp = emailOtpRepository.findTopByEmailOrderByCreatedAtDesc(aliceEmail).orElseThrow();
        assertTrue(storedOtp.getOtpCode().startsWith("hmac_sha256$"));
        assertFalse(storedOtp.getOtpCode().contains(aliceOtp));

        // 2. Weak password rejected without consuming OTP
        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", aliceEmail,
                                "otp", aliceOtp,
                                "username", "Alice E2E",
                                "password", "short",
                                "role", "STUDENT",
                                "mode", "REGISTER"))))
                .andExpect(status().isBadRequest());

        // 3. Valid OTP + strong password succeeds and issues JWT
        MvcResult verifyRes = mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", aliceEmail,
                                "otp", aliceOtp,
                                "username", "Alice E2E",
                                "password", "AliceStrongPass#2026",
                                "role", "STUDENT",
                                "mode", "REGISTER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        JsonNode verifyJson = objectMapper.readTree(verifyRes.getResponse().getContentAsString());
        String aliceToken = verifyJson.get("token").asText();

        // 4. OTP replay must fail
        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", aliceEmail,
                                "otp", aliceOtp,
                                "username", "Alice E2E",
                                "role", "STUDENT",
                                "mode", "LOGIN"))))
                .andExpect(status().isBadRequest());

        // 5. Google auth fails closed on invalid token
        mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "forged.token.value"))))
                .andExpect(status().is4xxClientError());

        // 6. Password login succeeds & /api/auth/me omits passwordHash
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", aliceEmail,
                                "password", "AliceStrongPass#2026"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(aliceEmail))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        // 7. Update Alice's academic profile & test invalid CGPA rejection
        mockMvc.perform(post("/api/main/profile/update")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branch", "CSE",
                                "academicYear", "3rd Year",
                                "semester", "2nd Sem",
                                "cgpa", 12.5))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/main/profile/update")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branch", "CSE",
                                "academicYear", "3rd Year",
                                "semester", "2nd Sem",
                                "cgpa", 8.6))))
                .andExpect(status().isOk());

        // 8. Enroll Alice in a course and retrieve phases
        MvcResult enrollRes = mockMvc.perform(post("/api/main/course/enroll")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Operating Systems"))))
                .andExpect(status().isOk())
                .andReturn();

        List<Course> aliceCourses = courseRepository.findByUserEmailIgnoreCase(aliceEmail);
        assertFalse(aliceCourses.isEmpty());
        Long aliceCourseId = aliceCourses.get(0).getId();
        List<CoursePhase> phases = coursePhaseRepository.findByCourseIdOrderByPhaseNumberAsc(aliceCourseId);
        assertFalse(phases.isEmpty());
        Long alicePhaseId = phases.get(0).getId();

        // 9. Create a chat session for Alice and verify status allowlist
        MvcResult chatRes = mockMvc.perform(post("/api/chat/new")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andReturn();
        Long sessionId = objectMapper.readTree(chatRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/chat/update-status/" + sessionId + "?status=INVALID_HACK")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/chat/update-status/" + sessionId + "?status=ARCHIVED")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk());

        // 10. Create Student B (Bob, ECE) and verify strict cross-user isolation
        User bob = createUser(bobEmail, "Bob ECE", "STUDENT", "ECE", true);
        String bobToken = jwtService.generateToken(bob.getEmail(), bob.getRole(), bob.getId());

        mockMvc.perform(get("/api/main/phase/details?courseId=" + aliceCourseId + "&phaseNumber=1")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/main/phase/details?courseId=" + aliceCourseId + "&phaseNumber=1")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/main/quiz/generate?courseId=" + aliceCourseId)
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/chat/history/" + sessionId)
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/chat/session/" + sessionId)
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isForbidden());

        // Student cannot access faculty or admin routes
        mockMvc.perform(get("/api/faculty/overview").header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/main/quiz/schema").header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isForbidden());

        // 11. CSE Faculty can access overview but CANNOT view/recommend to ECE Student Bob or read ADMIN schema
        User cseFaculty = createUser("faculty.cse.e2e@siddhartha.ac.in", "Dr. CSE", "FACULTY", "CSE", true);
        String facultyToken = jwtService.generateToken(cseFaculty.getEmail(), cseFaculty.getRole(), cseFaculty.getId());

        mockMvc.perform(get("/api/faculty/overview").header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/faculty/student/" + bob.getId()).header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/main/quiz/schema").header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isForbidden());

        // 12. ADMIN can access read-only quiz schema metadata
        User admin = createUser("admin.e2e@siddhartha.ac.in", "System Admin", "ADMIN", "CSE", true);
        String adminToken = jwtService.generateToken(admin.getEmail(), admin.getRole(), admin.getId());
        mockMvc.perform(get("/api/main/quiz/schema").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 13. Alice deletes her own account and loses access + chat sessions are purged
        mockMvc.perform(delete("/api/main/profile/delete-account")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        assertTrue(userRepository.findByEmail(aliceEmail).isEmpty());
        assertTrue(chatSessionRepository.findByUserEmailIgnoreCaseOrderByUpdatedAtDesc(aliceEmail).isEmpty());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().is4xxClientError());
    }

    private User createUser(String email, String username, String role, String branch, boolean verified) {
        return userRepository.findByEmail(email).orElseGet(() -> {
            User u = new User();
            u.setEmail(email);
            u.setUsername(username);
            u.setRole(role);
            u.setBranch(branch);
            u.setAcademicYear("3rd Year");
            u.setSemester("2nd Sem");
            u.setIsEmailVerified(verified);
            return userRepository.save(u);
        });
    }
}
