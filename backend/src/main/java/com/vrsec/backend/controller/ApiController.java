package com.vrsec.backend.controller;

import com.vrsec.backend.exception.EmailDeliveryException;
import com.vrsec.backend.model.*;
import com.vrsec.backend.repository.*;
import com.vrsec.backend.service.AuthService;
import com.vrsec.backend.service.JwtService;
import com.vrsec.backend.service.LearningPathService;
import com.vrsec.backend.service.SubjectCurriculumRegistry;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/main")
@CrossOrigin(origins = "*")
@Transactional(readOnly = true)
public class ApiController {

    @Autowired private UserRepository userRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private CoursePhaseRepository phaseRepository;
    @Autowired private QuizAttemptRepository quizAttemptRepository;
    @Autowired private TopicPerformanceRepository topicPerformanceRepository;
    @Autowired private LearningPathService learningPathService;
    @Autowired private AuthService authService;
    @Autowired private JwtService jwtService;
    @Autowired private ApprovedCourseRepository approvedCourseRepository;
    @Autowired private CourseRequestRepository courseRequestRepository;
    @Autowired(required = false) private ChatSessionRepository chatSessionRepository;
    @Autowired(required = false) private ChatMessageRepository chatMessageRepository;
    @Autowired(required = false) private QuizQuestionRepository quizQuestionRepository;
    @Autowired(required = false) private LearningPathRepository learningPathRepository;

    // =========================================================================
    // 1. AUTH COMPATIBILITY ENDPOINTS (For legacy clients calling /api/main/auth)
    // =========================================================================
    @Transactional(noRollbackFor = {IllegalArgumentException.class, EmailDeliveryException.class})
    @PostMapping({"/auth/send-otp", "/send-otp"})
    public ResponseEntity<?> legacySendOtp(@RequestBody Map<String, String> req) {
        try {
            String email = req.get("email");
            String role = req.get("role");
            String mode = req.get("mode");
            return ResponseEntity.ok(authService.sendOtp(email, role, mode));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (EmailDeliveryException e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Collections.singletonMap("error", "Failed to dispatch verification code."));
        }
    }

    @Transactional(noRollbackFor = {IllegalArgumentException.class})
    @PostMapping({"/auth", "/auth/verify-otp"})
    public ResponseEntity<?> legacyVerifyOtp(@RequestBody Map<String, String> req) {
        try {
            String email = req.get("email");
            String otp = req.get("otp");
            String username = req.get("username");
            String password = req.get("password");
            String role = req.get("role");
            String mode = req.get("mode");
            return ResponseEntity.ok(authService.verifyOtp(email, otp, username, password, role, mode));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Collections.singletonMap("error", "Verification failed."));
        }
    }

    // =========================================================================
    // 2. STUDENT DASHBOARD (Real DB records, Dynamic Recommendations)
    // =========================================================================
    public ResponseEntity<?> getDashboard(String authHeader, String email) {
        return getDashboard(authHeader, email, null, null, null, null, null);
    }

    @GetMapping({"/dashboard", "/student/dashboard"})
    public ResponseEntity<?> getDashboard(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) String year,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) Double cgpa,
            @RequestParam(required = false) String areaOfInterest) {
        try {
            String cleanEmail = email != null ? email.trim().toLowerCase() : "";

            // Deployment healthcheck exemption (Render free-tier monitor)
            if ("healthcheck".equalsIgnoreCase(cleanEmail)) {
                return ResponseEntity.ok(Collections.singletonMap("status", "UP"));
            }

            // PRIVACY & AUTHENTICATION ENFORCEMENT:
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header. A valid bearer token is required to access the dashboard."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String tokenEmail = (String) claims.get("sub");
            if (tokenEmail == null || tokenEmail.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Token missing subject claim."));
            }

            String authEmail = tokenEmail.trim().toLowerCase();
            User authenticatedUser = userRepository.findByEmail(authEmail)
                    .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found."));

            boolean isAdmin = "ADMIN".equalsIgnoreCase(authenticatedUser.getRole());
            boolean isFaculty = "FACULTY".equalsIgnoreCase(authenticatedUser.getRole());

            // Privacy & Department Isolation: Students only see themselves; Faculty only see same-department @vrsec.ac.in students
            String targetEmail = authEmail;
            User student;
            if (cleanEmail != null && !cleanEmail.isEmpty() && !cleanEmail.equalsIgnoreCase(authEmail)) {
                if (!isAdmin && !isFaculty) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                            "Access denied: Students can only view their own dashboard. Accessing another student's profile, courses, and quiz records is forbidden."));
                }
                student = userRepository.findByEmail(cleanEmail)
                        .orElseThrow(() -> new IllegalArgumentException("User not found."));
                if (!isAdmin) {
                    if (!"STUDENT".equalsIgnoreCase(student.getRole())
                            || student.getEmail() == null
                            || !student.getEmail().toLowerCase().endsWith("@vrsec.ac.in")) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                                "Access denied: Faculty can only inspect verified @vrsec.ac.in student dashboards."));
                    }
                    String facultyBranchRaw = authenticatedUser.getBranch();
                    if (facultyBranchRaw == null || facultyBranchRaw.trim().isEmpty() || "GENERAL".equalsIgnoreCase(facultyBranchRaw.trim())) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                                "Access denied: Unassigned faculty accounts cannot inspect student dashboards."));
                    }
                    String facultyBranch = LearningPathService.normalizeBranch(facultyBranchRaw);
                    String studentBranch = student.getBranch() != null ? LearningPathService.normalizeBranch(student.getBranch()) : "";
                    if (!facultyBranch.equalsIgnoreCase(studentBranch)) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                                "Access denied: Department isolation restricts faculty to " + facultyBranch + " student dashboards."));
                    }
                }
                targetEmail = cleanEmail;
            } else {
                student = authenticatedUser;
            }

            final String effectiveTargetEmail = targetEmail;

            // Dynamic Session Cohort Adaptation (honors student branch/year/sem/cgpa overrides)
            User effectiveStudent = new User();
            effectiveStudent.setId(student.getId());
            effectiveStudent.setEmail(student.getEmail());
            effectiveStudent.setUsername(student.getUsername());
            effectiveStudent.setRole(student.getRole());
            effectiveStudent.setIsEmailVerified(student.getIsEmailVerified());
            effectiveStudent.setAuthProvider(student.getAuthProvider());

            String effBranch = (branch != null && !branch.trim().isEmpty()) ? branch.trim() : student.getBranch();
            String effYear = (year != null && !year.trim().isEmpty()) ? year.trim() : student.getAcademicYear();
            String effSem = (semester != null && !semester.trim().isEmpty()) ? semester.trim() : student.getSemester();
            Double effCgpa = (cgpa != null && cgpa > 0) ? cgpa : student.getCgpa();
            String effInterest = (areaOfInterest != null && !areaOfInterest.trim().isEmpty()) ? areaOfInterest.trim() : student.getAreaOfInterest();

            effectiveStudent.setBranch(effBranch);
            effectiveStudent.setAcademicYear(effYear);
            effectiveStudent.setSemester(effSem);
            effectiveStudent.setCgpa(effCgpa);
            effectiveStudent.setAreaOfInterest(effInterest);

            List<Course> allCourses = courseRepository != null ? courseRepository.findByUserEmailIgnoreCase(effectiveTargetEmail) : Collections.emptyList();
            if (allCourses == null) allCourses = Collections.emptyList();
            List<Course> activeCourses = allCourses.stream().filter(c -> !c.isDeleted()).collect(Collectors.toList());
            List<Course> deletedCourses = allCourses.stream().filter(Course::isDeleted).collect(Collectors.toList());

            List<QuizAttempt> userAttempts = quizAttemptRepository != null ? quizAttemptRepository.findByUserIdOrderByCreatedAtDesc(student.getId()) : Collections.emptyList();
            if (userAttempts == null) userAttempts = Collections.emptyList();
            List<TopicPerformance> weakTopics = topicPerformanceRepository != null ? topicPerformanceRepository.findByUserIdAndStatus(student.getId(), "NEEDS_ATTENTION") : Collections.emptyList();
            if (weakTopics == null) weakTopics = Collections.emptyList();

            // Format active courses with phase details
            List<Map<String, Object>> formattedCourses = new ArrayList<>();
            for (Course c : activeCourses) {
                Map<String, Object> cmap = new HashMap<>();
                cmap.put("id", c.getId());
                cmap.put("title", c.getTitle());
                cmap.put("description", c.getDescription());
                cmap.put("progress", c.getProgress());
                cmap.put("currentPhase", c.getCurrentPhase());
                cmap.put("totalPhases", c.getTotalPhases());
                cmap.put("difficulty", c.getDifficulty());

                List<CoursePhase> phases = phaseRepository.findByCourseIdOrderByPhaseNumberAsc(c.getId());
                List<Map<String, Object>> pList = new ArrayList<>();
                for (CoursePhase p : phases) {
                    Map<String, Object> pmap = new HashMap<>();
                    pmap.put("id", p.getId());
                    pmap.put("phaseNumber", p.getPhaseNumber());
                    pmap.put("title", p.getTitle());
                    pmap.put("objectives", p.getLearningObjectives());
                    pmap.put("duration", p.getEstimatedDuration());
                    pmap.put("isUnlocked", p.isUnlocked());
                    pmap.put("isCompleted", p.isCompleted());
                    pList.add(pmap);
                }
                cmap.put("phases", pList);
                formattedCourses.add(cmap);
            }

            // Generate personalized recommendations using effective student cohort
            List<Map<String, Object>> recommendations = learningPathService.getPersonalizedRecommendations(effectiveStudent);
            List<Map<String, Object>> academicRecommendations = learningPathService.getAcademicRecommendations(effectiveStudent);
            List<Map<String, Object>> interestRecommendations = learningPathService.getInterestRecommendations(effectiveStudent);

            Map<String, Object> sanitizedProfile = authService.sanitizeUser(student);
            sanitizedProfile.put("branch", effBranch);
            sanitizedProfile.put("academicYear", effYear);
            sanitizedProfile.put("semester", effSem);
            sanitizedProfile.put("cgpa", effCgpa);
            sanitizedProfile.put("areaOfInterest", effInterest);

            Map<String, Object> response = new HashMap<>();
            response.put("profile", sanitizedProfile);
            response.put("activeCourses", formattedCourses);
            response.put("deletedCourses", deletedCourses);
            response.put("recommendations", recommendations);
            response.put("academicRecommendations", academicRecommendations);
            response.put("interestRecommendations", interestRecommendations);
            response.put("weakTopics", weakTopics);
            response.put("totalCompletedCourses", activeCourses.stream().filter(c -> c.getProgress() != null && c.getProgress() == 100).count());
            response.put("cgpa", effCgpa);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Error loading dashboard."));
        }
    }

    // =========================================================================
    // 3. APPROVED COURSE CATALOGUE & SELECTION (NO ARBITRARY COURSES ALLOWED)
    // =========================================================================

    public ResponseEntity<?> getCourseCatalogue(
            String email,
            String branch,
            String year,
            String semester,
            String search,
            String category,
            String scope) {
        return getCourseCatalogue(null, email, branch, year, semester, search, category, scope);
    }

    /**
     * Retrieves the approved course catalogue with eligibility filtering and search.
     * Privacy: Unauthenticated ?email= lookups are ignored to prevent user branch/year enumeration.
     */
    @GetMapping("/catalogue")
    public ResponseEntity<?> getCourseCatalogue(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) String year,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "all") String scope) {
        try {
            learningPathService.syncApprovedCatalogue();
            List<ApprovedCourse> allActive = approvedCourseRepository.findByActiveTrueOrderByTitleAsc();

            User student = null;
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                Map<String, Object> claims = jwtService.validateAndExtractClaims(authHeader.substring(7).trim());
                if (claims != null && claims.get("sub") != null) {
                    String authEmail = claims.get("sub").toString().trim().toLowerCase();
                    if (email == null || email.trim().isEmpty() || authEmail.equalsIgnoreCase(email.trim())) {
                        student = userRepository.findByEmail(authEmail).orElse(null);
                    }
                }
            }

            String sBranch = student != null && student.getBranch() != null ? LearningPathService.normalizeBranch(student.getBranch()) : (branch != null ? LearningPathService.normalizeBranch(branch) : null);
            String sYear = student != null && student.getAcademicYear() != null ? LearningPathService.normalizeYear(student.getAcademicYear()) : (year != null ? LearningPathService.normalizeYear(year) : null);
            String sSem = student != null && student.getSemester() != null ? LearningPathService.normalizeSemester(student.getSemester()) : (semester != null ? LearningPathService.normalizeSemester(semester) : null);

            List<Map<String, Object>> result = new ArrayList<>();
            for (ApprovedCourse ac : allActive) {
                boolean branchMatch = sBranch == null || ac.getBranch().equalsIgnoreCase(sBranch)
                        || ac.getBranch().equalsIgnoreCase("SHARED") || ac.getBranch().equalsIgnoreCase("ALL");
                boolean yearMatch = sYear == null || ac.getAcademicYear().equalsIgnoreCase(sYear)
                        || ac.getAcademicYear().equalsIgnoreCase("ANY");

                boolean isEligible = branchMatch && yearMatch;

                if ("eligible".equalsIgnoreCase(scope) && !isEligible) {
                    continue;
                }

                if (category != null && !category.trim().isEmpty() && !category.equalsIgnoreCase("ALL")) {
                    if (!ac.getCategory().equalsIgnoreCase(category.trim())) {
                        continue;
                    }
                }

                if (search != null && !search.trim().isEmpty()) {
                    String q = search.trim().toLowerCase();
                    boolean matches = ac.getTitle().toLowerCase().contains(q)
                            || (ac.getDescription() != null && ac.getDescription().toLowerCase().contains(q))
                            || (ac.getCode() != null && ac.getCode().toLowerCase().contains(q))
                            || (ac.getBranch() != null && ac.getBranch().toLowerCase().contains(q));
                    if (!matches) {
                        continue;
                    }
                }

                Map<String, Object> map = new HashMap<>();
                map.put("id", ac.getId());
                map.put("code", ac.getCode());
                map.put("title", ac.getTitle());
                map.put("description", ac.getDescription());
                map.put("branch", ac.getBranch());
                map.put("academicYear", ac.getAcademicYear());
                map.put("semester", ac.getSemester());
                map.put("difficulty", ac.getDifficulty());
                map.put("duration", ac.getDuration());
                map.put("category", ac.getCategory());
                map.put("isEligible", isEligible);

                boolean isSyllabusVerified = SubjectCurriculumRegistry.isSyllabusVerified(ac.getTitle());
                map.put("isSyllabusVerified", isSyllabusVerified);
                map.put("curriculumSource", isSyllabusVerified ? "Syllabus-Aligned" : "AICTE Domain-Synthesized");
                result.add(map);
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Failed to retrieve course catalogue."));
        }
    }

    /**
     * Enrolls student in a course ONLY IF it exists in the approved catalogue.
     * Rejects personal names, random phrases, and unapproved courses.
     * SECURITY: Requires valid student Bearer JWT. Derives identity strictly from token.
     */
    @Transactional
    @PostMapping({"/course/select", "/generate-path", "/course/enroll", "/course/generate-custom"})
    public ResponseEntity<?> selectOrGenerateCourse(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> req) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header. A valid bearer token is required."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null || claims.get("sub") == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String authEmail = claims.get("sub").toString().trim().toLowerCase();
            if (authEmail.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Token missing subject claim."));
            }

            final String targetEmail = authEmail;
            User student = userRepository.findByEmail(targetEmail)
                    .orElseThrow(() -> new IllegalArgumentException("Student not found for account: " + targetEmail));

            if (!"STUDENT".equalsIgnoreCase(student.getRole())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                        "Access denied: Only students can enroll in courses or generate learning paths. Faculty and administrator accounts cannot enroll."));
            }

            boolean isCustomCourse = Boolean.TRUE.equals(req.get("isCustom"))
                    || Boolean.TRUE.equals(req.get("custom"))
                    || req.get("customTopic") != null;

            String subject = (String) req.get("subject");
            if (subject == null) subject = (String) req.get("courseTitle");
            if (subject == null) subject = (String) req.get("title");
            if (subject == null) subject = (String) req.get("customTopic");
            if (subject == null) subject = (String) req.get("code");

            // Custom Learning Path Generation for Student-Specified Topics
            if (isCustomCourse) {
                if (subject == null || subject.trim().isEmpty()) {
                    return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Course topic cannot be empty. Please enter a subject of your interest."));
                }
                Course course = learningPathService.generateCustomLearningPath(student, subject.trim());
                Map<String, Object> res = new HashMap<>();
                res.put("success", true);
                res.put("message", "Custom learning path generated for " + course.getTitle());
                res.put("courseId", course.getId());
                res.put("title", course.getTitle());
                res.put("totalPhases", course.getTotalPhases());
                res.put("difficulty", "Adaptive");
                res.put("category", "CUSTOM");
                return ResponseEntity.ok(res);
            }

            // Look up approved course
            ApprovedCourse approvedCourse = null;
            if (req.get("approvedCourseId") != null) {
                Long acid = Long.valueOf(req.get("approvedCourseId").toString());
                approvedCourse = approvedCourseRepository.findByIdAndActiveTrue(acid).orElse(null);
            } else if (req.get("courseId") != null) {
                try {
                    Long cid = Long.valueOf(req.get("courseId").toString());
                    approvedCourse = approvedCourseRepository.findByIdAndActiveTrue(cid).orElse(null);
                } catch (Exception ignored) {}
            }

            if (approvedCourse == null) {
                if (subject != null && !subject.trim().isEmpty()) {
                    approvedCourse = approvedCourseRepository.findByTitleIgnoreCaseAndActiveTrue(subject.trim()).orElse(null);
                    if (approvedCourse == null) {
                        approvedCourse = approvedCourseRepository.findByCodeIgnoreCaseAndActiveTrue(subject.trim()).orElse(null);
                    }
                    if (approvedCourse == null) {
                        List<ApprovedCourse> activeList = approvedCourseRepository.findByActiveTrue();
                        if (activeList != null) {
                            String clean = subject.trim().toLowerCase();
                            for (ApprovedCourse ac : activeList) {
                                String actLower = ac.getTitle().toLowerCase();
                                if (actLower.contains(clean) || clean.contains(actLower)
                                        || (clean.contains("data struct") && actLower.contains("data struct"))) {
                                    approvedCourse = ac;
                                    break;
                                }
                            }
                        }
                    }
                }
            }

            // CRITICAL VALIDATION: Reject arbitrary text, personal names, and unapproved courses
            if (approvedCourse == null) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error",
                        "The selected course is not in the approved catalogue. Arbitrary course titles are not permitted. Please choose an approved course or submit a Course Request."));
            }

            // ACADEMIC ELIGIBILITY VALIDATION: Verify cohort eligibility on the backend
            String sBranch = student.getBranch() != null ? LearningPathService.normalizeBranch(student.getBranch()) : null;
            String cBranch = approvedCourse.getBranch();
            String cCat = approvedCourse.getCategory() != null ? approvedCourse.getCategory().toUpperCase() : "CORE";

            boolean isUniversal = "SHARED".equalsIgnoreCase(cBranch) || "ALL".equalsIgnoreCase(cBranch)
                    || "FOUNDATION".equalsIgnoreCase(cCat) || "HONORS".equalsIgnoreCase(cCat)
                    || "REMEDIAL".equalsIgnoreCase(cCat) || "ELECTIVE".equalsIgnoreCase(cCat);
            boolean branchEligible = isUniversal || (sBranch != null && sBranch.equalsIgnoreCase(cBranch));

            if (!branchEligible) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error",
                        "Academic eligibility check failed: The course '" + approvedCourse.getTitle() + "' is designated for the " + cBranch + " department. Please select a course eligible for your branch (" + sBranch + ") or submit a Course Request."));
            }

            Course course = learningPathService.generateSubjectLearningPath(student, approvedCourse.getTitle());

            Map<String, Object> res = new HashMap<>();
            res.put("success", true);
            res.put("message", "Learning path generated for " + course.getTitle());
            res.put("courseId", course.getId());
            res.put("title", course.getTitle());
            res.put("totalPhases", course.getTotalPhases());
            res.put("difficulty", approvedCourse.getDifficulty());
            res.put("category", approvedCourse.getCategory());
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Failed to generate learning path."));
        }
    }

    /**
     * Submits a Course Request when a student cannot find a course in the approved catalogue.
     * Saved as PENDING for faculty review. Does NOT generate a learning path.
     * SECURITY: Requires verified student JWT. Ignores email in request body.
     */
    @Transactional
    @PostMapping("/course/request")
    public ResponseEntity<?> requestCourse(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, String> req) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header. A valid bearer token is required to submit a course request."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String tokenEmail = (String) claims.get("sub");
            if (tokenEmail == null || tokenEmail.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Token missing subject claim."));
            }

            String authEmail = tokenEmail.trim().toLowerCase();
            User student = userRepository.findByEmail(authEmail)
                    .orElseThrow(() -> new IllegalArgumentException("Student not found for authenticated token: " + authEmail));

            // Prevent faculty accounts from submitting student course requests
            if (!"STUDENT".equalsIgnoreCase(student.getRole())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                        "Access denied: Course requests can only be submitted by students. Faculty and administrator accounts cannot submit student course requests."));
            }

            // Title and reason validation (ignore any email in request body)
            String title = req.get("title");
            if (title == null) title = req.get("suggestedTitle");
            String reason = req.get("reason");

            if (title == null || title.trim().length() < 3) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "A valid course title (at least 3 characters) is required."));
            }

            String cleanTitle = title.trim();

            // Check if already in approved catalogue
            if (approvedCourseRepository.existsByTitleIgnoreCaseAndActiveTrue(cleanTitle)) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error",
                        "This course is already available in the approved catalogue. You can enroll in it directly from the catalogue."));
            }

            // Check if student already has a pending request
            List<CourseRequest> userRequests = courseRequestRepository.findByStudentEmailIgnoreCaseOrderByCreatedAtDesc(student.getEmail());
            boolean alreadyPending = userRequests.stream()
                    .anyMatch(r -> r.getSuggestedTitle().equalsIgnoreCase(cleanTitle) && "PENDING".equalsIgnoreCase(r.getStatus()));
            if (alreadyPending) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error",
                        "You already have a pending request for this course. Please wait for faculty review."));
            }

            CourseRequest cr = new CourseRequest(
                    student.getEmail(),
                    student.getUsername(),
                    student.getBranch(),
                    student.getAcademicYear(),
                    student.getSemester(),
                    cleanTitle,
                    reason
            );
            CourseRequest saved = courseRequestRepository.save(cr);

            Map<String, Object> res = new HashMap<>();
            res.put("success", true);
            res.put("message", "Course request submitted successfully. It is pending administrator review and approval.");
            res.put("requestId", saved.getId());
            res.put("status", saved.getStatus());
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Failed to submit course request."));
        }
    }

    /**
     * Retrieves course requests. Students can strictly only view their own requests;
     * authorized faculty/admins can view all requests or filter by student email.
     */
    @GetMapping("/course/requests")
    public ResponseEntity<?> getCourseRequests(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String email) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null || claims.get("sub") == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String authEmail = claims.get("sub").toString().trim().toLowerCase();
            User caller = userRepository.findByEmail(authEmail)
                    .orElseThrow(() -> new IllegalArgumentException("User not found for authenticated token."));

            boolean isAdmin = "ADMIN".equalsIgnoreCase(caller.getRole());
            boolean isFaculty = "FACULTY".equalsIgnoreCase(caller.getRole());

            List<CourseRequest> list;
            if (!isAdmin && !isFaculty) {
                // Students can strictly only view their own submitted course requests!
                list = courseRequestRepository.findByStudentEmailIgnoreCaseOrderByCreatedAtDesc(authEmail);
            } else {
                if (email != null && !email.trim().isEmpty()) {
                    list = courseRequestRepository.findByStudentEmailIgnoreCaseOrderByCreatedAtDesc(email.trim().toLowerCase());
                } else {
                    list = courseRequestRepository.findAllByOrderByCreatedAtDesc();
                }
                if (!isAdmin) {
                    String facultyBranchRaw = caller.getBranch();
                    if (facultyBranchRaw == null || facultyBranchRaw.trim().isEmpty() || "GENERAL".equalsIgnoreCase(facultyBranchRaw.trim())) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                                "Access denied: Unassigned faculty accounts cannot inspect student course requests."));
                    }
                    String facultyBranch = LearningPathService.normalizeBranch(facultyBranchRaw);
                    list = list.stream()
                            .filter(r -> r.getStudentBranch() != null && facultyBranch.equalsIgnoreCase(LearningPathService.normalizeBranch(r.getStudentBranch())))
                            .collect(Collectors.toList());
                }
            }
            return ResponseEntity.ok(list);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Failed to retrieve course requests."));
        }
    }

    /**
     * Approves a course request, making it available in the active approved course catalogue.
     */
    @Transactional
    @PostMapping("/course/request/approve")
    public ResponseEntity<?> approveCourseRequest(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> req) {
        try {
            Long requestId = req.get("requestId") != null ? Long.valueOf(req.get("requestId").toString()) : null;

            // SECURITY ENFORCEMENT: Only authenticated and verified faculty/admin can approve courses via JWT
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header. A valid bearer token is required."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String verifiedEmail = (String) claims.get("sub");
            if (verifiedEmail == null || verifiedEmail.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Token missing subject claim."));
            }

            String cleanApprover = verifiedEmail.trim().toLowerCase();
            User approver = userRepository.findByEmail(cleanApprover).orElse(null);

            // SECURITY POLICY: Approval is strictly restricted to ADMIN or explicitly designated course approvers.
            // If AuthService is unavailable, reject approval rather than falling back to weaker checks.
            boolean isAuthorized = authService != null && authService.isAuthorizedCourseApprover(approver, cleanApprover);

            if (!isAuthorized) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                        "Access denied: Only system administrators and explicitly designated course approvers can approve course requests. Ordinary faculty and student accounts lack approval privileges."));
            }

            String reviewer = approver != null && approver.getUsername() != null ? approver.getUsername() : cleanApprover;

            if (requestId == null) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Request ID is required."));
            }

            CourseRequest cr = courseRequestRepository.findById(requestId)
                    .orElseThrow(() -> new IllegalArgumentException("Course request not found."));

            if (!"PENDING".equalsIgnoreCase(cr.getStatus())) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", "Course request has already been reviewed with status: " + cr.getStatus()));
            }

            cr.setStatus("APPROVED");
            cr.setReviewedBy(reviewer);
            cr.setReviewedAt(LocalDateTime.now());

            String code = (String) req.getOrDefault("code", "REQ-" + cr.getId());
            String desc = (String) req.getOrDefault("description", "Approved student curriculum request: " + cr.getReason());
            String branch = (String) req.getOrDefault("branch", cr.getStudentBranch() != null ? cr.getStudentBranch() : "SHARED");
            String year = (String) req.getOrDefault("year", cr.getStudentYear() != null ? cr.getStudentYear() : "ANY");
            String sem = (String) req.getOrDefault("semester", cr.getStudentSemester() != null ? cr.getStudentSemester() : "ANY");

            ApprovedCourse ac = new ApprovedCourse(
                    code,
                    cr.getSuggestedTitle(),
                    desc,
                    branch,
                    year,
                    sem,
                    "Intermediate",
                    "6 Weeks",
                    "ELECTIVE"
            );
            ApprovedCourse savedAc = approvedCourseRepository.save(ac);
            cr.setApprovedCourseId(savedAc.getId());
            courseRequestRepository.save(cr);

            Map<String, Object> res = new HashMap<>();
            res.put("success", true);
            res.put("message", "Course request approved and added to active catalogue.");
            res.put("approvedCourse", savedAc);
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Course approval failed."));
        }
    }

    @GetMapping("/phase/details")
    public ResponseEntity<?> getPhaseDetails(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) String subject,
            @RequestParam(defaultValue = "1") Integer phaseNumber) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: A valid bearer token is required."));
            }
            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null || claims.get("sub") == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }
            String authEmail = claims.get("sub").toString().trim().toLowerCase();
            User caller = userRepository.findByEmail(authEmail).orElse(null);
            boolean isAdmin = caller != null && "ADMIN".equalsIgnoreCase(caller.getRole());
            boolean isFaculty = caller != null && "FACULTY".equalsIgnoreCase(caller.getRole());

            CoursePhase targetPhase = null;
            if (courseId != null) {
                targetPhase = phaseRepository.findByCourseIdAndPhaseNumber(courseId, phaseNumber).orElse(null);
            }
            if (targetPhase == null && subject != null) {
                List<Course> courses = courseRepository.findByUserEmailIgnoreCaseAndDeletedFalse(authEmail).stream()
                        .filter(c -> c.getTitle().equalsIgnoreCase(subject.trim()))
                        .toList();
                if (!courses.isEmpty()) {
                    targetPhase = phaseRepository.findByCourseIdAndPhaseNumber(courses.get(0).getId(), phaseNumber).orElse(null);
                }
            }

            if (targetPhase == null) {
                return ResponseEntity.status(404).body(Collections.singletonMap("error", "Phase details not found."));
            }

            // Ownership & department isolation check
            String ownerEmail = targetPhase.getCourse() != null ? targetPhase.getCourse().getUserEmail() : null;
            boolean isOwner = ownerEmail != null && ownerEmail.equalsIgnoreCase(authEmail);
            if (!isOwner && !isAdmin) {
                boolean allowedFaculty = false;
                if (isFaculty && caller.getBranch() != null && !caller.getBranch().trim().isEmpty()
                        && !"GENERAL".equalsIgnoreCase(caller.getBranch().trim()) && ownerEmail != null) {
                    User owner = userRepository.findByEmail(ownerEmail.trim().toLowerCase()).orElse(null);
                    if (owner != null && "STUDENT".equalsIgnoreCase(owner.getRole())
                            && owner.getEmail().endsWith("@vrsec.ac.in") && owner.getBranch() != null) {
                        allowedFaculty = LearningPathService.normalizeBranch(caller.getBranch())
                                .equalsIgnoreCase(LearningPathService.normalizeBranch(owner.getBranch()));
                    }
                }
                if (!allowedFaculty) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                            "Access denied: You do not own this course."));
                }
            }

            Map<String, Object> map = new HashMap<>();
            map.put("id", targetPhase.getId());
            map.put("courseId", targetPhase.getCourse().getId());
            map.put("courseTitle", targetPhase.getCourse().getTitle());
            map.put("phaseNumber", targetPhase.getPhaseNumber());
            map.put("title", targetPhase.getTitle());
            map.put("objectives", targetPhase.getLearningObjectives());
            map.put("studyMaterial", targetPhase.getStudyMaterial());
            map.put("duration", targetPhase.getEstimatedDuration());
            map.put("isUnlocked", targetPhase.isUnlocked());
            map.put("isCompleted", targetPhase.isCompleted());
            return ResponseEntity.ok(map);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Unable to retrieve phase details."));
        }
    }

    @Transactional
    @PostMapping("/course/toggle-delete")
    public ResponseEntity<?> toggleCourseDelete(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> req) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null || claims.get("sub") == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String authEmail = claims.get("sub").toString().trim().toLowerCase();
            Long courseId = Long.valueOf(req.get("courseId").toString());
            boolean isDeleted = req.containsKey("isDeleted") ? (Boolean) req.get("isDeleted") : true;
            Optional<Course> opt = courseRepository.findById(courseId);
            if (opt.isPresent()) {
                Course c = opt.get();
                if (c.getUserEmail() != null && !c.getUserEmail().equalsIgnoreCase(authEmail)) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                            "Access denied: You do not own this course. Cross-student course modification is forbidden."));
                }
                c.setDeleted(isDeleted);
                courseRepository.save(c);
                return ResponseEntity.ok(Collections.singletonMap("message", "Course visibility updated"));
            }
            return ResponseEntity.status(404).body(Collections.singletonMap("error", "Course not found"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Failed to update course visibility."));
        }
    }

    // =========================================================================
    // 4. PROFILE UPDATE (Requirement 2: Identity & Authorization Hardening)
    // =========================================================================
    @Transactional
    @PostMapping("/profile/update")
    public ResponseEntity<?> updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> req) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header. A valid bearer token is required to update profile."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null || claims.get("sub") == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String authEmail = claims.get("sub").toString().trim().toLowerCase();
            User caller = userRepository.findByEmail(authEmail)
                    .orElseThrow(() -> new IllegalArgumentException("User not found for authenticated token: " + authEmail));

            // Profile owner is derived EXCLUSIVELY from the verified JWT.
            // Any email supplied in the request body is strictly ignored.
            // Students can only update their own profile; faculty cannot modify a student's profile or CGPA.
            User user = caller;

            if (req.get("username") != null && !req.get("username").toString().trim().isEmpty()) {
                user.setUsername(req.get("username").toString().trim());
            }

            if ("STUDENT".equalsIgnoreCase(user.getRole())) {
                if (req.get("branch") != null && !req.get("branch").toString().trim().isEmpty()) {
                    user.setBranch(req.get("branch").toString().trim().toUpperCase());
                }
                if (req.get("academicYear") != null && !req.get("academicYear").toString().trim().isEmpty()) {
                    user.setAcademicYear(req.get("academicYear").toString().trim());
                } else if (req.get("year") != null && !req.get("year").toString().trim().isEmpty()) {
                    user.setAcademicYear(req.get("year").toString().trim());
                }
                if (req.get("semester") != null && !req.get("semester").toString().trim().isEmpty()) {
                    user.setSemester(req.get("semester").toString().trim());
                } else if (req.get("sem") != null && !req.get("sem").toString().trim().isEmpty()) {
                    user.setSemester(req.get("sem").toString().trim());
                }

                if (req.containsKey("cgpa") && req.get("cgpa") != null) {
                    String cgpaStr = req.get("cgpa").toString().trim();
                    if (cgpaStr.isEmpty()) {
                        throw new IllegalArgumentException("CGPA cannot be empty. Please enter a valid number between 0.00 and 10.00.");
                    }
                    double parsed;
                    try {
                        parsed = Double.parseDouble(cgpaStr);
                    } catch (NumberFormatException e) {
                        throw new IllegalArgumentException("Invalid CGPA format. Please enter a valid numerical value between 0.00 and 10.00.");
                    }
                    if (Double.isNaN(parsed) || Double.isInfinite(parsed)) {
                        throw new IllegalArgumentException("Invalid CGPA value.");
                    }
                    if (parsed < 0.0 || parsed > 10.0) {
                        throw new IllegalArgumentException("CGPA must be between 0.00 and 10.00.");
                    }
                    int dotIdx = cgpaStr.indexOf('.');
                    if (dotIdx >= 0 && (cgpaStr.length() - dotIdx - 1) > 2) {
                        throw new IllegalArgumentException("CGPA allows up to 2 decimal places only.");
                    }
                    double rounded = Math.round(parsed * 100.0) / 100.0;
                    user.setCgpa(rounded);
                }

                if (req.containsKey("areaOfInterest")) {
                    Object aoi = req.get("areaOfInterest");
                    user.setAreaOfInterest(aoi != null ? aoi.toString().trim() : null);
                }
            } else {
                if (req.get("branch") != null && !req.get("branch").toString().trim().isEmpty()) {
                    user.setBranch(req.get("branch").toString().trim().toUpperCase());
                }
                if (req.containsKey("cgpa") && req.get("cgpa") != null) {
                    throw new IllegalArgumentException("CGPA can only be set on student profiles. Faculty accounts cannot modify student CGPA.");
                }
            }

            userRepository.save(user);
            return ResponseEntity.ok(authService.sanitizeUser(user));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Failed to update profile."));
        }
    }

    // =========================================================================
    // 5. ACCOUNT DELETION (User-initiated permanent wipe)
    // =========================================================================
    public ResponseEntity<?> deleteAccount(String authHeader) {
        return deleteAccount(authHeader, null, null);
    }

    @Transactional
    @RequestMapping(value = {"/profile/delete", "/profile/delete-account", "/profile", "/delete-account"}, method = {RequestMethod.DELETE, RequestMethod.POST})
    public ResponseEntity<?> deleteAccount(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, Object> reqBody,
            @RequestParam(required = false) String emailParam) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: A valid bearer token is required to delete your account."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null || claims.get("sub") == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String authEmail = claims.get("sub").toString().trim().toLowerCase();
            if (authEmail.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Token missing subject claim."));
            }

            final String targetEmail = authEmail;
            User caller = userRepository.findByEmail(targetEmail)
                    .orElseThrow(() -> new IllegalArgumentException("User not found for account: " + targetEmail));

            // 1. Wipe Topic Performance & Quiz Attempt Records
            List<TopicPerformance> performances = topicPerformanceRepository.findByUserId(caller.getId());
            if (performances != null && !performances.isEmpty()) {
                topicPerformanceRepository.deleteAll(performances);
            }

            List<QuizAttempt> attempts = quizAttemptRepository.findByUserId(caller.getId());
            if (attempts != null && !attempts.isEmpty()) {
                quizAttemptRepository.deleteAll(attempts);
            }

            // 2. Wipe User Quiz Questions, Phases, and Courses in child-before-parent FK order
            List<Course> userCourses = courseRepository.findByUserEmailIgnoreCase(authEmail);
            if (userCourses != null && !userCourses.isEmpty()) {
                for (Course c : userCourses) {
                    if (quizQuestionRepository != null) {
                        List<QuizQuestion> questions = quizQuestionRepository.findByCourseId(c.getId());
                        if (questions != null && !questions.isEmpty()) {
                            quizQuestionRepository.deleteAll(questions);
                        }
                    }
                    List<CoursePhase> phases = phaseRepository.findByCourseIdOrderByPhaseNumberAsc(c.getId());
                    if (phases != null && !phases.isEmpty()) {
                        phaseRepository.deleteAll(phases);
                    }
                }
                courseRepository.deleteAll(userCourses);
            }

            // 3. Wipe Learning Paths referencing User
            if (learningPathRepository != null) {
                List<LearningPath> paths = learningPathRepository.findByStudentId(caller.getId());
                if (paths != null && !paths.isEmpty()) {
                    learningPathRepository.deleteAll(paths);
                }
            }

            // 4. Wipe Chat Messages before Chat Sessions & Course Requests belonging to the deleted user
            if (chatSessionRepository != null) {
                List<ChatSession> sessions = chatSessionRepository.findByUserEmailIgnoreCaseOrderByUpdatedAtDesc(authEmail);
                if (sessions != null && !sessions.isEmpty()) {
                    if (chatMessageRepository != null) {
                        for (ChatSession s : sessions) {
                            List<ChatMessage> msgs = chatMessageRepository.findBySessionIdOrderByTimestampAsc(s.getId());
                            if (msgs != null && !msgs.isEmpty()) {
                                chatMessageRepository.deleteAll(msgs);
                            }
                        }
                    }
                    chatSessionRepository.deleteAll(sessions);
                }
            }
            if (courseRequestRepository != null) {
                List<CourseRequest> requests = courseRequestRepository.findByStudentEmailIgnoreCaseOrderByCreatedAtDesc(authEmail);
                if (requests != null && !requests.isEmpty()) {
                    courseRequestRepository.deleteAll(requests);
                }
            }

            // 5. Delete the User record
            userRepository.delete(caller);

            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("message", "Account and all associated academic records have been permanently deleted.");
            return ResponseEntity.ok(resp);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Failed to delete account."));
        }
    }
}
