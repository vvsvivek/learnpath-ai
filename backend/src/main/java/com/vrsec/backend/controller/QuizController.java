package com.vrsec.backend.controller;

import com.vrsec.backend.model.Course;
import com.vrsec.backend.model.CoursePhase;
import com.vrsec.backend.model.User;
import com.vrsec.backend.repository.CoursePhaseRepository;
import com.vrsec.backend.repository.CourseRepository;
import com.vrsec.backend.repository.UserRepository;
import com.vrsec.backend.service.JwtService;
import com.vrsec.backend.service.LearningPathService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.*;

@RestController
@RequestMapping("/api/main/quiz")
@CrossOrigin(origins = "*")
public class QuizController {

    @Autowired private LearningPathService learningPathService;
    @Autowired private CourseRepository courseRepository;
    @Autowired private CoursePhaseRepository phaseRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private JwtService jwtService;
    @Autowired private DataSource dataSource;

    /**
     * Inspects and returns current Supabase quiz table column types and constraints.
     * SECURITY: Strictly restricted to verified ADMIN accounts via Bearer JWT.
     */
    @GetMapping("/schema")
    public ResponseEntity<?> getQuizSchema(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Authentication required."));
        }
        String token = authHeader.substring(7).trim();
        Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
        if (claims == null || claims.get("sub") == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Invalid or expired authentication token."));
        }
        String authEmail = claims.get("sub").toString().trim().toLowerCase();
        User caller = userRepository.findByEmail(authEmail).orElse(null);
        if (caller == null || !"ADMIN".equalsIgnoreCase(caller.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", "Access denied: Administrator privileges required."));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        try (Connection conn = dataSource.getConnection()) {

            Map<String, List<Map<String, Object>>> tables = new LinkedHashMap<>();
            String[] targetTables = {"quiz_questions", "quiz_attempts", "topic_performance"};
            try (java.sql.PreparedStatement colStmt = conn.prepareStatement(
                    "SELECT column_name, data_type, column_default, is_nullable " +
                    "FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ? ORDER BY ordinal_position")) {
                for (String tbl : targetTables) {
                    colStmt.setString(1, tbl);
                    List<Map<String, Object>> cols = new ArrayList<>();
                    try (ResultSet rs = colStmt.executeQuery()) {
                        while (rs.next()) {
                            Map<String, Object> col = new LinkedHashMap<>();
                            col.put("column", rs.getString("column_name"));
                            col.put("type", rs.getString("data_type"));
                            col.put("default", rs.getString("column_default"));
                            col.put("nullable", rs.getString("is_nullable"));
                            cols.add(col);
                        }
                    }
                    tables.put(tbl, cols);
                }
            }
            result.put("tables", tables);

            List<Map<String, Object>> constraints = new ArrayList<>();
            String dbProduct = conn.getMetaData() != null && conn.getMetaData().getDatabaseProductName() != null
                    ? conn.getMetaData().getDatabaseProductName().toLowerCase()
                    : "";
            if (dbProduct.contains("postgresql")) {
                try (Statement stmt = conn.createStatement();
                     ResultSet rs = stmt.executeQuery(
                        "SELECT c.conname, pg_get_constraintdef(c.oid) as def, t.relname " +
                        "FROM pg_constraint c JOIN pg_class t ON c.conrelid = t.oid " +
                        "WHERE t.relname IN ('quiz_questions', 'quiz_attempts', 'topic_performance')")) {
                    while (rs.next()) {
                        Map<String, Object> con = new LinkedHashMap<>();
                        con.put("table", rs.getString("relname"));
                        con.put("name", rs.getString("conname"));
                        con.put("definition", rs.getString("def"));
                        constraints.add(con);
                    }
                }
            }
            result.put("constraints", constraints);
            result.put("readOnly", true);

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Unable to inspect quiz schema."));
        }
    }

    /**
     * Generates or fetches EXACTLY 10 multiple-choice questions for the specified phase.
     * Crucial security requirement: Correct answers are stored on the backend and NOT returned to client.
     * Enforces JWT authentication and course ownership verification.
     */
    @GetMapping("/generate")
    public ResponseEntity<?> generateQuiz(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) String subject,
            @RequestParam(defaultValue = "1") Integer phaseNumber) {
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
            User caller = userRepository.findByEmail(authEmail).orElse(null);
            boolean isAdmin = caller != null && "ADMIN".equalsIgnoreCase(caller.getRole());

            Long targetCourseId = courseId;
            if (targetCourseId == null && subject != null) {
                List<Course> matches = courseRepository.findByUserEmailIgnoreCaseAndDeletedFalse(authEmail).stream()
                        .filter(c -> c.getTitle().equalsIgnoreCase(subject.trim()))
                        .toList();
                if (!matches.isEmpty()) {
                    targetCourseId = matches.get(0).getId();
                }
            }

            if (targetCourseId == null) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Course identifier is required."));
            }

            Course course = courseRepository.findById(targetCourseId).orElse(null);
            if (course == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Course not found."));
            }
            if (!isAdmin && course.getUserEmail() != null
                    && !course.getUserEmail().equalsIgnoreCase(authEmail)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                        "Access denied: You do not own this course."));
            }

            List<Map<String, Object>> questions = learningPathService.getOrCreatePhaseQuiz(targetCourseId, phaseNumber);
            Map<String, Object> response = new HashMap<>();
            response.put("courseId", targetCourseId);
            response.put("phaseNumber", phaseNumber);
            response.put("totalQuestions", questions.size());
            response.put("questions", questions);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Error generating quiz."));
        }
    }

    // Alias for legacy mobile screens calling /api/main/quiz/generate-dynamic or /dynamic
    @GetMapping({"/generate-dynamic", "/dynamic"})
    public ResponseEntity<?> generateDynamicQuizLegacy(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String course,
            @RequestParam(required = false) String topic,
            @RequestParam(defaultValue = "1") Integer phaseNumber) {
        return generateQuiz(authHeader, null, course != null ? course : topic, phaseNumber);
    }

    /**
     * Submits quiz answers for server-side evaluation.
     * Enforces the STRICT > 60% rule: score / 10 > 0.60 (7 or more correct answers required).
     * SECURITY: Requires verified student JWT. Enforces that caller owns the course.
     */
    @PostMapping("/submit")
    public ResponseEntity<?> submitQuiz(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> req) {
        try {
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication required: Missing or invalid Authorization header. A valid bearer token is required to submit a quiz."));
            }

            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.validateAndExtractClaims(token);
            if (claims == null || claims.get("sub") == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error",
                        "Authentication failed: Invalid or expired authentication token."));
            }

            String authEmail = claims.get("sub").toString().trim().toLowerCase();
            User student = userRepository.findByEmail(authEmail)
                    .orElseThrow(() -> new IllegalArgumentException("Authenticated student not found: " + authEmail));

            if (!"STUDENT".equalsIgnoreCase(student.getRole())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                        "Access denied: Quizzes can only be submitted by students."));
            }

            Long courseId = null;
            if (req.get("courseId") != null) {
                courseId = Long.valueOf(req.get("courseId").toString());
            } else if (req.get("subject") != null || req.get("courseTitle") != null) {
                String title = (String) (req.get("subject") != null ? req.get("subject") : req.get("courseTitle"));
                courseId = courseRepository.findByUserEmailIgnoreCaseAndDeletedFalse(student.getEmail()).stream()
                        .filter(c -> c.getTitle().equalsIgnoreCase(title.trim()))
                        .map(Course::getId).findFirst().orElse(null);
            }

            if (courseId == null) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Course ID not found."));
            }

            // Verify course ownership
            Course course = courseRepository.findById(courseId)
                    .orElseThrow(() -> new IllegalArgumentException("Course not found."));
            if (course.getUserEmail() != null && !course.getUserEmail().equalsIgnoreCase(student.getEmail())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error",
                        "Access denied: You do not own this course. Cross-student quiz submissions are strictly forbidden."));
            }

            Integer phaseNumber = req.get("phaseNumber") != null ? Integer.valueOf(req.get("phaseNumber").toString()) : 1;

            // Extract answers map { questionId: selectedOption }
            Map<Long, String> answersMap = new HashMap<>();
            if (req.containsKey("answers") && req.get("answers") instanceof Map) {
                Map<?, ?> raw = (Map<?, ?>) req.get("answers");
                for (Map.Entry<?, ?> entry : raw.entrySet()) {
                    try {
                        Long qId = Long.valueOf(entry.getKey().toString());
                        String opt = entry.getValue() != null ? entry.getValue().toString() : "";
                        answersMap.put(qId, opt);
                    } catch (Exception ignored) {}
                }
            }

            Map<String, Object> result = learningPathService.submitQuizAnswers(student, courseId, phaseNumber, answersMap);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Collections.singletonMap("error", "Quiz submission failed."));
        }
    }
}
