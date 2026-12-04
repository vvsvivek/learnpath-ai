package com.vrsec.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vrsec.backend.controller.ApiController;
import com.vrsec.backend.controller.AuthController;
import com.vrsec.backend.controller.ChatController;
import com.vrsec.backend.controller.FacultyController;
import com.vrsec.backend.controller.HealthController;
import com.vrsec.backend.controller.QuizController;
import com.vrsec.backend.model.ApprovedCourse;
import com.vrsec.backend.model.ChatSession;
import com.vrsec.backend.model.Course;
import com.vrsec.backend.model.CoursePhase;
import com.vrsec.backend.model.CourseRequest;
import com.vrsec.backend.model.EmailOtp;
import com.vrsec.backend.model.SuggestedCourse;
import com.vrsec.backend.model.User;
import com.vrsec.backend.repository.*;
import com.vrsec.backend.service.AuthService;
import com.vrsec.backend.service.JwtService;
import com.vrsec.backend.service.LearningPathService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import java.lang.reflect.Proxy;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;

public class PrivacyAndSecurityAuditTest {

    private AuthService authService;
    private JwtService jwtService;
    private AuthController authController;
    private ApiController apiController;
    private FacultyController facultyController;
    private QuizController quizController;
    private ChatController chatController;
    private LearningPathService learningPathService;

    private Map<String, User> userDb;
    private Map<Long, Course> courseDb;
    private Map<Long, CoursePhase> phaseDb;
    private Map<Long, SuggestedCourse> suggestedDb;
    private Map<Long, CourseRequest> requestDb;
    private List<ApprovedCourse> approvedCourses;

    private User studentA;
    private User studentB;
    private User facultyCse;
    private User adminUser;

    private String studentAToken;
    private String facultyToken;
    private String adminToken;

    @BeforeEach
    void setUp() {
        authService = new AuthService();
        jwtService = new JwtService();
        jwtService.init();
        authController = new AuthController();
        apiController = new ApiController();
        facultyController = new FacultyController();
        quizController = new QuizController();
        chatController = new ChatController();
        learningPathService = new LearningPathService();

        userDb = new ConcurrentHashMap<>();
        courseDb = new ConcurrentHashMap<>();
        phaseDb = new ConcurrentHashMap<>();
        suggestedDb = new ConcurrentHashMap<>();
        requestDb = new ConcurrentHashMap<>();
        approvedCourses = new ArrayList<>();
        ApprovedCourse cseCourse = new ApprovedCourse("CSE-201", "Data Structures & Algorithmic Complexity", "Desc", "CSE", "2nd Year", "1st Sem", "Intermediate", "6 Weeks", "CORE");
        cseCourse.setId(1L);
        approvedCourses.add(cseCourse);
        ApprovedCourse eceCourse = new ApprovedCourse("ECE-201", "Signals & Systems Analysis", "Desc", "ECE", "2nd Year", "1st Sem", "Intermediate", "5 Weeks", "CORE");
        eceCourse.setId(2L);
        approvedCourses.add(eceCourse);

        UserRepository userRepository = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(),
                new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> {
                    String m = method.getName();
                    if ("findByEmail".equals(m) || "findByEmailIgnoreCase".equals(m)) {
                        String email = args[0] != null ? args[0].toString().toLowerCase() : "";
                        return Optional.ofNullable(userDb.get(email));
                    }
                    if ("findById".equals(m)) {
                        Long id = (Long) args[0];
                        return userDb.values().stream().filter(u -> Objects.equals(u.getId(), id)).findFirst();
                    }
                    if ("findAll".equals(m)) {
                        return new ArrayList<>(userDb.values());
                    }
                    if ("save".equals(m)) {
                        User u = (User) args[0];
                        if (u.getId() == null) u.setId((long) (userDb.size() + 1));
                        userDb.put(u.getEmail().toLowerCase(), u);
                        return u;
                    }
                    if ("delete".equals(m)) {
                        User u = (User) args[0];
                        userDb.remove(u.getEmail().toLowerCase());
                        return null;
                    }
                    return null;
                }
        );

        CourseRepository courseRepository = (CourseRepository) Proxy.newProxyInstance(
                CourseRepository.class.getClassLoader(),
                new Class<?>[]{CourseRepository.class},
                (proxy, method, args) -> {
                    String m = method.getName();
                    if ("findById".equals(m)) {
                        return Optional.ofNullable(courseDb.get((Long) args[0]));
                    }
                    if ("findByUserEmailIgnoreCaseAndDeletedFalse".equals(m) || "findByUserEmailIgnoreCase".equals(m)) {
                        String em = args[0].toString().toLowerCase();
                        return courseDb.values().stream()
                                .filter(c -> c.getUserEmail() != null && c.getUserEmail().equalsIgnoreCase(em) && !c.isDeleted())
                                .toList();
                    }
                    if ("findByUserEmailIn".equals(m)) {
                        Collection<String> emails = (Collection<String>) args[0];
                        return courseDb.values().stream()
                                .filter(c -> emails.contains(c.getUserEmail()))
                                .toList();
                    }
                    if ("findAll".equals(m)) return new ArrayList<>(courseDb.values());
                    return Collections.emptyList();
                }
        );

        CoursePhaseRepository phaseRepository = (CoursePhaseRepository) Proxy.newProxyInstance(
                CoursePhaseRepository.class.getClassLoader(),
                new Class<?>[]{CoursePhaseRepository.class},
                (proxy, method, args) -> {
                    if ("findByCourseIdAndPhaseNumber".equals(method.getName())) {
                        Long cid = (Long) args[0];
                        Integer pnum = (Integer) args[1];
                        return phaseDb.values().stream()
                                .filter(p -> p.getCourse() != null && Objects.equals(p.getCourse().getId(), cid) && Objects.equals(p.getPhaseNumber(), pnum))
                                .findFirst();
                    }
                    return Collections.emptyList();
                }
        );

        QuizAttemptRepository quizAttemptRepository = (QuizAttemptRepository) Proxy.newProxyInstance(
                QuizAttemptRepository.class.getClassLoader(),
                new Class<?>[]{QuizAttemptRepository.class},
                (proxy, method, args) -> Collections.emptyList()
        );

        TopicPerformanceRepository topicPerformanceRepository = (TopicPerformanceRepository) Proxy.newProxyInstance(
                TopicPerformanceRepository.class.getClassLoader(),
                new Class<?>[]{TopicPerformanceRepository.class},
                (proxy, method, args) -> Collections.emptyList()
        );

        SuggestedCourseRepository suggestedCourseRepository = (SuggestedCourseRepository) Proxy.newProxyInstance(
                SuggestedCourseRepository.class.getClassLoader(),
                new Class<?>[]{SuggestedCourseRepository.class},
                (proxy, method, args) -> {
                    String m = method.getName();
                    if ("findById".equals(m)) return Optional.ofNullable(suggestedDb.get((Long) args[0]));
                    if ("findByFacultyEmail".equals(m)) {
                        String fe = args[0].toString().toLowerCase();
                        return suggestedDb.values().stream().filter(s -> fe.equalsIgnoreCase(s.getFacultyEmail())).toList();
                    }
                    if ("findAll".equals(m)) return new ArrayList<>(suggestedDb.values());
                    if ("save".equals(m)) {
                        SuggestedCourse s = (SuggestedCourse) args[0];
                        if (s.getId() == null) s.setId((long) (suggestedDb.size() + 1));
                        suggestedDb.put(s.getId(), s);
                        return s;
                    }
                    if ("deleteById".equals(m)) {
                        suggestedDb.remove((Long) args[0]);
                        return null;
                    }
                    return Collections.emptyList();
                }
        );

        ApprovedCourseRepository approvedCourseRepository = (ApprovedCourseRepository) Proxy.newProxyInstance(
                ApprovedCourseRepository.class.getClassLoader(),
                new Class<?>[]{ApprovedCourseRepository.class},
                (proxy, method, args) -> {
                    String m = method.getName();
                    if ("findByActiveTrueOrderByTitleAsc".equals(m) || "findByActiveTrue".equals(m)) return new ArrayList<>(approvedCourses);
                    if ("existsByTitleIgnoreCaseAndActiveTrue".equals(m)) return true;
                    return Collections.emptyList();
                }
        );

        CourseRequestRepository courseRequestRepository = (CourseRequestRepository) Proxy.newProxyInstance(
                CourseRequestRepository.class.getClassLoader(),
                new Class<?>[]{CourseRequestRepository.class},
                (proxy, method, args) -> {
                    String m = method.getName();
                    if ("findAllByOrderByCreatedAtDesc".equals(m)) return new ArrayList<>(requestDb.values());
                    if ("findByStudentEmailIgnoreCaseOrderByCreatedAtDesc".equals(m)) {
                        String em = args[0].toString().toLowerCase();
                        return requestDb.values().stream().filter(r -> em.equalsIgnoreCase(r.getStudentEmail())).toList();
                    }
                    return Collections.emptyList();
                }
        );

        ReflectionTestUtils.setField(authService, "userRepository", userRepository);
        ReflectionTestUtils.setField(authService, "jwtService", jwtService);

        ReflectionTestUtils.setField(authController, "authService", authService);
        ReflectionTestUtils.setField(authController, "userRepository", userRepository);
        ReflectionTestUtils.setField(authController, "jwtService", jwtService);

        ReflectionTestUtils.setField(apiController, "userRepository", userRepository);
        ReflectionTestUtils.setField(apiController, "courseRepository", courseRepository);
        ReflectionTestUtils.setField(apiController, "phaseRepository", phaseRepository);
        ReflectionTestUtils.setField(apiController, "quizAttemptRepository", quizAttemptRepository);
        ReflectionTestUtils.setField(apiController, "topicPerformanceRepository", topicPerformanceRepository);
        ReflectionTestUtils.setField(apiController, "learningPathService", learningPathService);
        ReflectionTestUtils.setField(apiController, "authService", authService);
        ReflectionTestUtils.setField(apiController, "jwtService", jwtService);
        ReflectionTestUtils.setField(apiController, "approvedCourseRepository", approvedCourseRepository);
        ReflectionTestUtils.setField(apiController, "courseRequestRepository", courseRequestRepository);

        ChatSessionRepository chatSessionRepository = (ChatSessionRepository) Proxy.newProxyInstance(
                ChatSessionRepository.class.getClassLoader(),
                new Class<?>[]{ChatSessionRepository.class},
                (proxy, method, args) -> Optional.empty()
        );

        ReflectionTestUtils.setField(chatController, "userRepository", userRepository);
        ReflectionTestUtils.setField(chatController, "jwtService", jwtService);
        ReflectionTestUtils.setField(chatController, "chatSessionRepository", chatSessionRepository);

        ReflectionTestUtils.setField(facultyController, "userRepository", userRepository);
        ReflectionTestUtils.setField(facultyController, "courseRepository", courseRepository);
        ReflectionTestUtils.setField(facultyController, "phaseRepository", phaseRepository);
        ReflectionTestUtils.setField(facultyController, "quizAttemptRepository", quizAttemptRepository);
        ReflectionTestUtils.setField(facultyController, "topicPerformanceRepository", topicPerformanceRepository);
        ReflectionTestUtils.setField(facultyController, "suggestedCourseRepository", suggestedCourseRepository);
        ReflectionTestUtils.setField(facultyController, "jwtService", jwtService);
        ReflectionTestUtils.setField(facultyController, "authService", authService);

        ReflectionTestUtils.setField(quizController, "learningPathService", learningPathService);
        ReflectionTestUtils.setField(quizController, "courseRepository", courseRepository);
        ReflectionTestUtils.setField(quizController, "phaseRepository", phaseRepository);
        ReflectionTestUtils.setField(quizController, "userRepository", userRepository);
        ReflectionTestUtils.setField(quizController, "jwtService", jwtService);

        studentA = new User();
        studentA.setId(1L);
        studentA.setEmail("alice@vrsec.ac.in");
        studentA.setUsername("Alice");
        studentA.setRole("STUDENT");
        studentA.setBranch("CSE");
        studentA.setIsEmailVerified(true);
        studentA.setPassword(authService.hashPassword("SecretPass!123"));
        userDb.put(studentA.getEmail(), studentA);

        studentB = new User();
        studentB.setId(2L);
        studentB.setEmail("bob@vrsec.ac.in");
        studentB.setUsername("Bob");
        studentB.setRole("STUDENT");
        studentB.setBranch("ECE");
        studentB.setIsEmailVerified(true);
        studentB.setPassword(authService.hashPassword("BobPass!456"));
        userDb.put(studentB.getEmail(), studentB);

        facultyCse = new User();
        facultyCse.setId(3L);
        facultyCse.setEmail("prof@siddhartha.ac.in");
        facultyCse.setUsername("Dr. Prof");
        facultyCse.setRole("FACULTY");
        facultyCse.setBranch("CSE");
        facultyCse.setIsEmailVerified(true);
        userDb.put(facultyCse.getEmail(), facultyCse);

        adminUser = new User();
        adminUser.setId(4L);
        adminUser.setEmail("admin@siddhartha.ac.in");
        adminUser.setUsername("Admin");
        adminUser.setRole("ADMIN");
        adminUser.setIsEmailVerified(true);
        userDb.put(adminUser.getEmail(), adminUser);

        studentAToken = "Bearer " + jwtService.generateToken(studentA.getEmail(), "STUDENT", studentA.getId());
        facultyToken = "Bearer " + jwtService.generateToken(facultyCse.getEmail(), "FACULTY", facultyCse.getId());
        adminToken = "Bearer " + jwtService.generateToken(adminUser.getEmail(), "ADMIN", adminUser.getId());
    }

    @Test
    @DisplayName("1. Passwords use unique random salt PBKDF2-HMAC-SHA256 and plaintext is never accepted or leaked")
    void testSaltedPasswordHashingAndNoPlaintextLeak() throws Exception {
        String hash1 = authService.hashPassword("MyPrivatePassword99!");
        String hash2 = authService.hashPassword("MyPrivatePassword99!");

        assertTrue(hash1.startsWith("pbkdf2_sha256$120000$"));
        assertNotEquals(hash1, hash2, "Salted password hashes must be unique every time");
        assertFalse(hash1.contains("MyPrivatePassword99!"));
        assertTrue(authService.verifyPassword("MyPrivatePassword99!", hash1));
        assertFalse(authService.verifyPassword("WrongPassword!", hash1));

        // Plaintext stored in DB must NEVER authenticate
        assertFalse(authService.verifyPassword("PlaintextInDb", "PlaintextInDb"), "Plaintext password comparison must be rejected");

        // JSON serialization of User & EmailOtp must hide password and otpCode
        assertTrue(User.class.getDeclaredField("password").isAnnotationPresent(com.fasterxml.jackson.annotation.JsonIgnore.class));
        assertTrue(EmailOtp.class.getDeclaredField("otpCode").isAnnotationPresent(com.fasterxml.jackson.annotation.JsonIgnore.class));

        studentA.setCreatedAt(null);
        studentA.setUpdatedAt(null);
        ObjectMapper mapper = new ObjectMapper();
        String userJson = mapper.writeValueAsString(studentA);
        assertFalse(userJson.contains("password"), "Serialized User must never include password field");

        EmailOtp otp = new EmailOtp("alice@vrsec.ac.in", "987654", 10);
        otp.setExpiresAt(null);
        otp.setCreatedAt(null);
        String otpJson = mapper.writeValueAsString(otp);
        assertFalse(otpJson.contains("987654"), "Serialized EmailOtp must never leak otpCode");
        assertFalse(otpJson.contains("otpCode"), "Serialized EmailOtp must never include otpCode field");
    }

    @Test
    @DisplayName("2. /api/auth/me and /change-password enforce strict JWT identity")
    void testAuthMeAndChangePasswordPrivacy() {
        // Missing token -> 401
        ResponseEntity<?> unauth = authController.getCurrentUser(null);
        assertEquals(HttpStatus.UNAUTHORIZED, unauth.getStatusCode());

        // Invalid token -> 401
        ResponseEntity<?> bad = authController.getCurrentUser("Bearer tampered.token.xyz");
        assertEquals(HttpStatus.UNAUTHORIZED, bad.getStatusCode());

        // Valid token -> 200 OK without password
        ResponseEntity<?> ok = authController.getCurrentUser(studentAToken);
        assertEquals(HttpStatus.OK, ok.getStatusCode());
        assertFalse(ok.getBody().toString().contains("password"));

        // Change password without token -> 401
        assertEquals(HttpStatus.UNAUTHORIZED,
                authController.changePassword(null, Map.of("newPassword", "StrongPass123!")).getStatusCode());

        // Weak password -> 400
        assertEquals(HttpStatus.BAD_REQUEST,
                authController.changePassword(studentAToken, Map.of("newPassword", "123")).getStatusCode());

        // Valid password update -> 200 and new salted hash works
        assertEquals(HttpStatus.OK,
                authController.changePassword(studentAToken, Map.of("newPassword", "NewPrivatePass!99")).getStatusCode());
        assertTrue(authService.verifyPassword("NewPrivatePass!99", studentA.getPassword()));
        assertFalse(authService.verifyPassword("SecretPass!123", studentA.getPassword()));
    }

    @Test
    @DisplayName("3. Delete account and Course select strictly reject unauthenticated body/query email spoofing")
    void testDeleteAccountAndCourseSelectRejectEmailSpoofing() {
        // Attempt unauthenticated deletion with victim's email in body AND query param -> MUST return 401!
        ResponseEntity<?> delSpoof = apiController.deleteAccount(null, Map.of("email", studentA.getEmail()), studentA.getEmail());
        assertEquals(HttpStatus.UNAUTHORIZED, delSpoof.getStatusCode());
        assertNotNull(userDb.get(studentA.getEmail()), "Victim user account must remain intact!");

        // Attempt unauthenticated course selection with victim's email in body -> MUST return 401!
        ResponseEntity<?> enrollSpoof = apiController.selectOrGenerateCourse(null, Map.of("email", studentA.getEmail(), "subject", "Data Structures"));
        assertEquals(HttpStatus.UNAUTHORIZED, enrollSpoof.getStatusCode());
    }

    @Test
    @DisplayName("4. FacultyController strictly blocks anonymous and STUDENT access across all analytics & reports")
    void testFacultyEndpointsStrictlyRequireFacultyJwt() {
        // Anonymous calls -> 401
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.getFacultyOverview(null, "CSE").getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.getStudents(null, "CSE", null, null, null, null, null).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.getIndividualStudentReport(null, 1L).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.getConceptHeatmap(null, "CSE").getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.getEarlyWarningAnalytics(null, "CSE").getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.getObeAttainmentAnalytics(null, "CSE").getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.exportCohortSummary(null, "CSE").getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, facultyController.getRecommendations(null, null).getStatusCode());

        // Student trying to access faculty analytics -> 403 Forbidden
        assertEquals(HttpStatus.FORBIDDEN, facultyController.getFacultyOverview(studentAToken, "CSE").getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, facultyController.getStudents(studentAToken, "CSE", null, null, null, null, null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, facultyController.getIndividualStudentReport(studentAToken, 2L).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, facultyController.getEarlyWarningAnalytics(studentAToken, "CSE").getStatusCode());

        // Authorized CSE faculty accessing CSE student -> 200 OK (and sanitized profile)
        ResponseEntity<?> reportRes = facultyController.getIndividualStudentReport(facultyToken, 1L);
        assertEquals(HttpStatus.OK, reportRes.getStatusCode());
        assertFalse(reportRes.getBody().toString().contains("pbkdf2_sha256"), "Report must never contain password hash");

        // CSE faculty trying to access ECE student (cross-department) -> 403 Forbidden
        assertEquals(HttpStatus.FORBIDDEN, facultyController.getIndividualStudentReport(facultyToken, 2L).getStatusCode());
    }

    @Test
    @DisplayName("5. QuizController /schema restricted to ADMIN and /generate verifies course ownership")
    void testQuizSchemaAndGeneratePrivacy() {
        assertEquals(HttpStatus.UNAUTHORIZED, quizController.getQuizSchema(null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, quizController.getQuizSchema(studentAToken).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, quizController.getQuizSchema(facultyToken).getStatusCode());

        Course bobCourse = new Course();
        bobCourse.setId(55L);
        bobCourse.setTitle("Signals & Systems");
        bobCourse.setUserEmail(studentB.getEmail());
        courseDb.put(55L, bobCourse);

        CoursePhase bobPhase = new CoursePhase();
        bobPhase.setId(77L);
        bobPhase.setCourse(bobCourse);
        bobPhase.setPhaseNumber(1);
        bobPhase.setTitle("Phase 1");
        phaseDb.put(77L, bobPhase);

        // Unauthenticated generate -> 401
        assertEquals(HttpStatus.UNAUTHORIZED, quizController.generateQuiz(null, 55L, null, 1).getStatusCode());
        // Alice trying to generate quiz for Bob's course -> 403
        assertEquals(HttpStatus.FORBIDDEN, quizController.generateQuiz(studentAToken, 55L, null, 1).getStatusCode());
        // Alice trying to read Bob's phase details -> 403
        assertEquals(HttpStatus.FORBIDDEN, apiController.getPhaseDetails(studentAToken, 55L, null, 1).getStatusCode());
    }

    @Test
    @DisplayName("6. Password login brute-force lockout & HealthController liveness/readiness")
    void testBruteForceLoginLockoutAndHealthEndpoints() {
        for (int i = 0; i < 5; i++) {
            ResponseEntity<?> bad = authController.login(Map.of(
                    "email", studentA.getEmail(),
                    "password", "WrongGuess#" + i
            ));
            assertEquals(HttpStatus.UNAUTHORIZED, bad.getStatusCode());
        }

        // 6th attempt must trigger lockout even before valid credentials
        ResponseEntity<?> locked = authController.login(Map.of(
                "email", studentA.getEmail(),
                "password", "AliceSecret#2026"
        ));
        assertEquals(HttpStatus.UNAUTHORIZED, locked.getStatusCode());
        assertTrue(locked.getBody().toString().contains("Too many failed login attempts"));

        HealthController health = new HealthController();
        ResponseEntity<Map<String, Object>> liveRes = health.liveness();
        assertEquals(HttpStatus.OK, liveRes.getStatusCode());
        assertEquals("UP", liveRes.getBody().get("status"));

        ResponseEntity<Map<String, Object>> dbRes = health.databaseReadiness();
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, dbRes.getStatusCode());
        assertEquals("UNCONFIGURED", dbRes.getBody().get("database"));
    }

    @Test
    @DisplayName("7. Student holding @siddhartha.ac.in or allowlisted email cannot escalate to FACULTY privileges")
    void testDomainEmailCannotEscalateStudentRoleToFaculty() {
        User spoofStudent = new User();
        spoofStudent.setId(50L);
        spoofStudent.setEmail("student.alias@siddhartha.ac.in");
        spoofStudent.setUsername("Student With Siddhartha Email");
        spoofStudent.setRole("STUDENT");
        spoofStudent.setBranch("CSE");
        spoofStudent.setIsEmailVerified(true);
        userDb.put(spoofStudent.getEmail(), spoofStudent);

        assertFalse(spoofStudent.isFaculty(), "Student role must never satisfy User.isFaculty()");

        String spoofToken = "Bearer " + jwtService.generateToken(spoofStudent.getEmail(), "STUDENT", spoofStudent.getId());

        // Must be blocked from FacultyController endpoints (403)
        assertEquals(HttpStatus.FORBIDDEN, facultyController.getFacultyOverview(spoofToken, "CSE").getStatusCode());
        // Must be blocked from viewing another student's dashboard (403)
        assertEquals(HttpStatus.FORBIDDEN, apiController.getDashboard(spoofToken, studentA.getEmail()).getStatusCode());
        // Must only see own (empty) course requests, never Student B's request
        CourseRequest reqB = new CourseRequest(studentB.getEmail(), "Bob", "ECE", "2nd Year", "1st Sem", "DSP", "Need it");
        reqB.setId(10L);
        requestDb.put(10L, reqB);
        ResponseEntity<?> crRes = apiController.getCourseRequests(spoofToken, studentB.getEmail());
        assertEquals(HttpStatus.OK, crRes.getStatusCode());
        assertTrue(((List<?>) crRes.getBody()).isEmpty());
    }

    @Test
    @DisplayName("8. Cross-department isolation across Dashboard, Course Requests, Phase Details, Faculty Writes & Quiz Generation")
    void testCrossDepartmentIsolationAcrossAllEndpoints() {
        Course bobCourse = new Course();
        bobCourse.setId(55L);
        bobCourse.setTitle("Signals & Systems");
        bobCourse.setUserEmail(studentB.getEmail());
        courseDb.put(55L, bobCourse);

        CoursePhase bobPhase = new CoursePhase();
        bobPhase.setId(77L);
        bobPhase.setCourse(bobCourse);
        bobPhase.setPhaseNumber(1);
        bobPhase.setTitle("Phase 1");
        phaseDb.put(77L, bobPhase);

        CourseRequest reqB = new CourseRequest(studentB.getEmail(), "Bob", "ECE", "2nd Year", "1st Sem", "VLSI", "Core");
        reqB.setId(11L);
        requestDb.put(11L, reqB);

        // CSE Faculty cannot read ECE student dashboard, phase details, or ECE course requests
        assertEquals(HttpStatus.FORBIDDEN, apiController.getDashboard(facultyToken, studentB.getEmail()).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, apiController.getPhaseDetails(facultyToken, 55L, null, 1).getStatusCode());
        ResponseEntity<?> crListRes = apiController.getCourseRequests(facultyToken, null);
        assertEquals(HttpStatus.OK, crListRes.getStatusCode());
        assertTrue(((List<?>) crListRes.getBody()).isEmpty(), "CSE faculty must not receive ECE course requests");

        // CSE Faculty cannot publish recommendations/remedials/quizzes into ECE department
        assertEquals(HttpStatus.FORBIDDEN,
                facultyController.recommendCourse(facultyToken, Map.of("title", "VLSI", "branch", "ECE")).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN,
                facultyController.pushCohortRemedialIntervention(facultyToken, Map.of("topicName", "Signals", "targetBranch", "ECE")).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN,
                facultyController.createFacultyQuiz(facultyToken, Map.of("title", "ECE Midterm", "branch", "ECE")).getStatusCode());

        // Non-owner Faculty cannot mutate/generate quiz questions on Bob's course -> 403
        assertEquals(HttpStatus.FORBIDDEN, quizController.generateQuiz(facultyToken, 55L, null, 1).getStatusCode());
    }

    @Test
    @DisplayName("9. Google OAuth fails closed when unconfigured; Catalogue blocks unauthenticated email branch leak; Chat validates inputs")
    void testGoogleFailClosedCataloguePrivacyAndChatInputValidation() {
        // Google OAuth unconfigured -> rejects cleanly with 400 (never 500 or bypass)
        ResponseEntity<?> googleRes = authController.googleAuth(Map.of("idToken", "unverified-third-party-token"));
        assertEquals(HttpStatus.BAD_REQUEST, googleRes.getStatusCode());

        // Unauthenticated catalogue request with ?email=bob@vrsec.ac.in (ECE) and no ?branch must NOT filter as ECE!
        ResponseEntity<?> catRes = apiController.getCourseCatalogue(null, studentB.getEmail(), null, null, null, null, null, "eligible");
        assertEquals(HttpStatus.OK, catRes.getStatusCode());
        List<Map<String, Object>> catList = (List<Map<String, Object>>) catRes.getBody();
        assertEquals(2, catList.size(), "Unauthenticated ?email= must not look up victim user's branch");

        // ChatController rejects malformed sessionId and invalid status values
        ResponseEntity<?> badSessionRes = chatController.sendMessage(studentAToken, Map.of("sessionId", "not-a-number", "message", "hello"));
        assertEquals(HttpStatus.BAD_REQUEST, badSessionRes.getStatusCode());
        ResponseEntity<?> badStatusRes = chatController.updateStatus(studentAToken, 1L, "HACKED_STATE", null);
        assertEquals(HttpStatus.BAD_REQUEST, badStatusRes.getStatusCode());
    }
}
