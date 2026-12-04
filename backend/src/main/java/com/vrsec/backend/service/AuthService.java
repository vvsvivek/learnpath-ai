package com.vrsec.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vrsec.backend.exception.EmailDeliveryException;
import com.vrsec.backend.model.EmailOtp;
import com.vrsec.backend.model.User;
import com.vrsec.backend.repository.EmailOtpRepository;
import com.vrsec.backend.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

@Service
@Transactional(noRollbackFor = {IllegalArgumentException.class, EmailDeliveryException.class})
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final String OTP_HASH_PREFIX = "hmac_sha256$";

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailOtpRepository otpRepository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private JwtService jwtService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.core.env.Environment environment;

    @Value("${otp.hmac.secret:}")
    private String configuredOtpHmacSecret;

    @Value("${google.client.id:}")
    private String googleClientId;

    private volatile byte[] activeOtpHmacKey;

    @PostConstruct
    public void initOtpHmacKey() {
        resolveOtpHmacKey();
    }

    /**
     * Resolves the dedicated HMAC-SHA256 secret used for OTP hashing.
     * Production PostgreSQL deployments fail closed unless OTP_HMAC_SECRET (>= 32 chars)
     * is explicitly configured. Never falls back to JWT_SECRET.
     */
    private byte[] resolveOtpHmacKey() {
        byte[] current = this.activeOtpHmacKey;
        if (current != null) {
            return current;
        }
        synchronized (this) {
            if (this.activeOtpHmacKey != null) {
                return this.activeOtpHmacKey;
            }
            String trimmed = configuredOtpHmacSecret != null ? configuredOtpHmacSecret.trim() : "";
            boolean prodRuntime = JwtService.isProductionPostgresRuntime(environment);
            if (!trimmed.isEmpty()) {
                if (prodRuntime && trimmed.length() < 32) {
                    throw new IllegalStateException(
                            "CRITICAL SECURITY ERROR: OTP_HMAC_SECRET must be at least 32 characters in production PostgreSQL deployments.");
                }
                if (trimmed.length() < 32) {
                    log.warn("[SECURITY] OTP_HMAC_SECRET is shorter than 32 characters in non-production runtime.");
                }
                this.activeOtpHmacKey = trimmed.getBytes(StandardCharsets.UTF_8);
            } else if (prodRuntime) {
                throw new IllegalStateException(
                        "CRITICAL SECURITY ERROR: OTP_HMAC_SECRET environment variable must be configured in production PostgreSQL deployments.");
            } else {
                byte[] ephemeral = new byte[32];
                secureRandom.nextBytes(ephemeral);
                this.activeOtpHmacKey = ephemeral;
                log.warn("[SECURITY] OTP_HMAC_SECRET not set in non-production runtime; initialized ephemeral OTP HMAC key.");
            }
            return this.activeOtpHmacKey;
        }
    }

    public String hashOtp(String email, String otpCode) {
        if (email == null || otpCode == null) {
            throw new IllegalArgumentException("Email and OTP code are required for hashing.");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(resolveOtpHmacKey(), "HmacSHA256"));
            String input = email.trim().toLowerCase() + ":" + otpCode.trim();
            byte[] digest = mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(OTP_HASH_PREFIX.length() + digest.length * 2);
            hex.append(OTP_HASH_PREFIX);
            for (byte b : digest) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Cryptographic OTP hashing failed.", e);
        }
    }

    public boolean verifyOtpHash(String cleanEmail, String cleanOtp, String storedCode) {
        if (cleanEmail == null || cleanOtp == null || storedCode == null || storedCode.isEmpty()) {
            return false;
        }
        if (storedCode.startsWith(OTP_HASH_PREFIX)) {
            String expectedHash = hashOtp(cleanEmail, cleanOtp);
            return MessageDigest.isEqual(
                    storedCode.getBytes(StandardCharsets.UTF_8),
                    expectedHash.getBytes(StandardCharsets.UTF_8));
        }
        // Backward-compatible fallback for any pre-migration 6-digit in-flight OTPs during zero-downtime rollout
        if (storedCode.matches("^\\d{6}$")) {
            return MessageDigest.isEqual(
                    storedCode.getBytes(StandardCharsets.UTF_8),
                    cleanOtp.getBytes(StandardCharsets.UTF_8));
        }
        return false;
    }

    private Clock clock = Clock.systemDefaultZone();

    public void setClock(Clock clock) {
        this.clock = clock;
    }

    public Clock getClock() {
        return clock;
    }

    private final SecureRandom secureRandom = new SecureRandom();
    private final RestTemplate restTemplate = createBoundedRestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final int EMAIL_LOCK_STRIPES = 256;
    private final Object[] emailLocks = createLockStripes();

    private static Object[] createLockStripes() {
        Object[] locks = new Object[EMAIL_LOCK_STRIPES];
        for (int i = 0; i < locks.length; i++) {
            locks[i] = new Object();
        }
        return locks;
    }

    private Object lockForEmail(String cleanEmail) {
        return emailLocks[Math.floorMod(cleanEmail.hashCode(), EMAIL_LOCK_STRIPES)];
    }

    private static final int MAX_FAILED_LOGIN_ATTEMPTS = 5;
    private static final long LOGIN_LOCKOUT_SECONDS = 600L; // 10 minutes
    private final Map<String, LoginAttemptWindow> failedLoginTracker = new ConcurrentHashMap<>();

    private static final class LoginAttemptWindow {
        int failures;
        long windowStartEpochSec;
        long lockedUntilEpochSec;
    }

    private static RestTemplate createBoundedRestTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10000);
        factory.setReadTimeout(15000);
        return new RestTemplate(factory);
    }

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$");

    public boolean isValidEmail(String email) {
        if (email == null) return false;
        return EMAIL_PATTERN.matcher(email.trim()).matches();
    }

    /**
     * Faculty Email Eligibility:
     * - Any valid email ending in @siddhartha.ac.in
     * - Explicitly allowlisted email: vivekvaranasi99@gmail.com
     * - Any other personal or student email: rejected for faculty
     */
    public boolean isEligibleFacultyEmail(String email) {
        if (email == null) return false;
        String clean = email.trim().toLowerCase();
        return clean.endsWith("@siddhartha.ac.in") || clean.equalsIgnoreCase("vivekvaranasi99@gmail.com");
    }

    public boolean isAuthorizedInstitutionalEmail(String email) {
        if (email == null) return false;
        String clean = email.trim().toLowerCase();
        return isEligibleFacultyEmail(clean) || clean.endsWith("@vrsec.ac.in");
    }

    /**
     * Explicit server-controlled registry of designated HOD and course approver email addresses.
     * Institutional domain membership or username text alone NEVER confers approval authority.
     * Only addresses explicitly confirmed as authorized course approvers are enrolled.
     */
    private static final Set<String> DESIGNATED_COURSE_APPROVERS = ConcurrentHashMap.newKeySet();

    static {
        // Only explicitly confirmed departmental HOD / course approver addresses
        DESIGNATED_COURSE_APPROVERS.add("hod.cse@siddhartha.ac.in");

        // Optional server environment-configured approver addresses
        String envApprovers = System.getenv("COURSE_APPROVER_EMAILS");
        if (envApprovers != null && !envApprovers.trim().isEmpty()) {
            for (String email : envApprovers.split(",")) {
                String clean = email.trim().toLowerCase();
                if (!clean.isEmpty()) {
                    DESIGNATED_COURSE_APPROVERS.add(clean);
                }
            }
        }
    }

    public static boolean isDesignatedApproverEmail(String email) {
        if (email == null) return false;
        return DESIGNATED_COURSE_APPROVERS.contains(email.trim().toLowerCase());
    }

    public static void addDesignatedApprover(String email) {
        if (email != null && !email.trim().isEmpty()) {
            DESIGNATED_COURSE_APPROVERS.add(email.trim().toLowerCase());
        }
    }

    public static void removeDesignatedApprover(String email) {
        if (email != null && !email.trim().isEmpty()) {
            DESIGNATED_COURSE_APPROVERS.remove(email.trim().toLowerCase());
        }
    }

    public static Set<String> getDesignatedCourseApprovers() {
        return Collections.unmodifiableSet(DESIGNATED_COURSE_APPROVERS);
    }

    /**
     * Checks if a user is explicitly authorized to approve course catalogue additions.
     * 
     * STRICT SECURITY POLICY:
     * 1. Authorization is NEVER granted based on email prefixes, domain membership alone, or usernames.
     * 2. The approver's email must be derived from a verified server-side JWT.
     * 3. The approver account must exist in the database with email verification confirmed (isEmailVerified = true).
     * 4. Approval is strictly restricted to:
     *    - Users with server-side database role ADMIN
     *    - Users with server-side database role FACULTY who are explicitly listed in DESIGNATED_COURSE_APPROVERS
     * 5. Ordinary faculty, students, unverified accounts, and unlisted accounts are strictly rejected.
     */
    public boolean isAuthorizedCourseApprover(User approver, String verifiedEmail) {
        if (verifiedEmail == null || approver == null) return false;
        String cleanEmail = verifiedEmail.trim().toLowerCase();

        // 1. Server-side email verification check: Unverified accounts can never approve
        if (!Boolean.TRUE.equals(approver.getIsEmailVerified())) {
            return false;
        }

        // 2. Server-side identity match: database record email must match token verified email
        if (approver.getEmail() == null || !approver.getEmail().equalsIgnoreCase(cleanEmail)) {
            return false;
        }

        // 3. System Administrator role from trusted database record
        if ("ADMIN".equalsIgnoreCase(approver.getRole())) {
            return true;
        }

        // 4. Must be a verified FACULTY user in the database
        if (!"FACULTY".equalsIgnoreCase(approver.getRole())) {
            return false;
        }

        // 5. User email must be explicitly listed in the server-controlled designated approver registry
        return isDesignatedApproverEmail(cleanEmail);
    }

    /**
     * Determine role with explicit backend validation:
     * - If user already exists in DB, preserves existing role.
     * - If FACULTY requested: validated against isEligibleFacultyEmail.
     * - If STUDENT requested: students can register with ANY valid email address.
     */
    public String determineRole(String email, String requestedRole) {
        if (email == null || email.trim().isEmpty()) {
            throw new IllegalArgumentException("Email is required.");
        }
        String clean = email.trim().toLowerCase();
        if (!isValidEmail(clean)) {
            throw new IllegalArgumentException("Invalid email format. Please provide a valid email address.");
        }

        // Preserve existing user role if already registered
        Optional<User> existing = userRepository.findByEmail(clean);
        if (existing.isPresent()) {
            return existing.get().getRole();
        }

        // For new registrations:
        if ("FACULTY".equalsIgnoreCase(requestedRole)) {
            if (isEligibleFacultyEmail(clean)) {
                return "FACULTY";
            }
            throw new IllegalArgumentException("Unauthorized faculty registration. Faculty registration is restricted to @siddhartha.ac.in institutional emails or authorized faculty addresses.");
        }

        // Students can register with any valid email address
        return "STUDENT";
    }

    public String determineRole(String email) {
        return determineRole(email, null);
    }

    public Map<String, Object> sendOtp(String rawEmail) {
        return sendOtp(rawEmail, null, null);
    }

    public Map<String, Object> sendOtp(String rawEmail, String requestedRole, String mode) {
        if (rawEmail == null || rawEmail.trim().isEmpty()) {
            throw new IllegalArgumentException("Email is required.");
        }
        String cleanEmail = rawEmail.trim().toLowerCase();

        if (!isValidEmail(cleanEmail)) {
            throw new IllegalArgumentException("Invalid email format. Please provide a valid email address.");
        }

        // Registration Eligibility & Duplicate Check
        if ("REGISTER".equalsIgnoreCase(mode)) {
            if (userRepository.findByEmail(cleanEmail).isPresent()) {
                throw new IllegalArgumentException("An account with this email already exists. Please sign in instead.");
            }
            if ("FACULTY".equalsIgnoreCase(requestedRole) && !isEligibleFacultyEmail(cleanEmail)) {
                throw new IllegalArgumentException("Unauthorized faculty registration. Faculty registration is restricted to @siddhartha.ac.in institutional emails or authorized faculty addresses.");
            }
        }

        // Sign In / Login Cross-Role Validation
        if ("LOGIN".equalsIgnoreCase(mode) || "SIGN_IN".equalsIgnoreCase(mode)) {
            Optional<User> userOpt = userRepository.findByEmail(cleanEmail);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                if ("FACULTY".equalsIgnoreCase(requestedRole) && !"FACULTY".equalsIgnoreCase(user.getRole())) {
                    throw new IllegalArgumentException("This account is registered as a Student. Please use the Student Portal.");
                }
                if ("STUDENT".equalsIgnoreCase(requestedRole) && "FACULTY".equalsIgnoreCase(user.getRole())) {
                    throw new IllegalArgumentException("This account is registered as Faculty. Please use the Faculty Portal.");
                }
            } else {
                if ("FACULTY".equalsIgnoreCase(requestedRole) && !isEligibleFacultyEmail(cleanEmail)) {
                    throw new IllegalArgumentException("No faculty account found with this email. Faculty access requires an authorized email.");
                }
            }
        }

        // P2: 60-second server-side resend cooldown with bounded striped concurrency lock
        synchronized (lockForEmail(cleanEmail)) {
            Optional<EmailOtp> latestOtpOpt = otpRepository.findTopByEmailOrderByCreatedAtDesc(cleanEmail);
            if (latestOtpOpt.isPresent()) {
                EmailOtp latest = latestOtpOpt.get();
                if (latest.getCreatedAt() != null) {
                    long secondsElapsed = Duration.between(latest.getCreatedAt(), LocalDateTime.now(clock)).getSeconds();
                    if (secondsElapsed >= 0 && secondsElapsed < 60) {
                        long remaining = 60 - secondsElapsed;
                        throw new IllegalArgumentException("Please wait " + remaining + " seconds before requesting another verification code.");
                    }
                }
            }

            // Generate 6-digit cryptographic OTP
            String otpCode = String.format("%06d", secureRandom.nextInt(1000000));

            // Invalidate older unused OTPs for this email
            List<EmailOtp> oldOtps = otpRepository.findByEmailOrderByCreatedAtDesc(cleanEmail);
            for (EmailOtp old : oldOtps) {
                if (!old.isUsed()) {
                    old.setUsed(true);
                    otpRepository.save(old);
                }
            }

            // Save only the keyed HMAC-SHA256 hash in database (plaintext OTP is NEVER stored or logged)
            LocalDateTime now = LocalDateTime.now(clock);
            EmailOtp otpEntity = new EmailOtp();
            otpEntity.setEmail(cleanEmail);
            otpEntity.setOtpCode(hashOtp(cleanEmail, otpCode));
            otpEntity.setPurpose("VERIFICATION");
            otpEntity.setUsed(false);
            otpEntity.setAttempts(0);
            otpEntity.setCreatedAt(now);
            otpEntity.setExpiresAt(now.plusMinutes(10));
            otpRepository.save(otpEntity);

            // Dispatch email via Brevo
            boolean dispatched = emailService.sendOtpEmail(cleanEmail, otpCode);

            // P1: Handle Brevo dispatch failure reliably without rolling back invalidation
            if (!dispatched) {
                otpEntity.setUsed(true);
                otpRepository.save(otpEntity);
                throw new EmailDeliveryException("Email delivery service failed to dispatch verification code. Please check your address or try again shortly.");
            }

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Verification code sent to " + cleanEmail);
            response.put("email", cleanEmail);
            response.put("dispatched", true);
            return response;
        }
    }

    public Map<String, Object> verifyOtp(String rawEmail, String otpCode, String providedName, String optionalPassword) {
        return verifyOtp(rawEmail, otpCode, providedName, optionalPassword, null, null);
    }

    public Map<String, Object> verifyOtp(String rawEmail, String otpCode, String providedName, String optionalPassword, String requestedRole, String mode) {
        if (rawEmail == null || rawEmail.trim().isEmpty() || otpCode == null || otpCode.trim().isEmpty()) {
            throw new IllegalArgumentException("Email and OTP code are required.");
        }
        String cleanEmail = rawEmail.trim().toLowerCase();
        String cleanOtp = otpCode.trim();

        if (!isValidEmail(cleanEmail)) {
            throw new IllegalArgumentException("Invalid email format. Please provide a valid email address.");
        }

        if (optionalPassword != null && !optionalPassword.trim().isEmpty() && optionalPassword.trim().length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }

        synchronized (lockForEmail(cleanEmail)) {
            // Retrieve latest active OTP from database
            Optional<EmailOtp> otpOpt = otpRepository.findTopByEmailAndUsedFalseOrderByCreatedAtDesc(cleanEmail);
            if (otpOpt.isEmpty()) {
                throw new IllegalArgumentException("No active verification code found for this email. Please request a new code.");
            }

            EmailOtp otpEntity = otpOpt.get();
            LocalDateTime now = LocalDateTime.now(clock);
            if (now.isAfter(otpEntity.getExpiresAt())) {
                otpEntity.setUsed(true);
                otpRepository.save(otpEntity);
                throw new IllegalArgumentException("Verification code has expired. Please request a new code.");
            }

            if (otpEntity.getAttempts() >= 5) {
                otpEntity.setUsed(true);
                otpRepository.save(otpEntity);
                throw new IllegalArgumentException("Too many incorrect attempts. Please request a new code.");
            }

            boolean isMatchingCode = verifyOtpHash(cleanEmail, cleanOtp, otpEntity.getOtpCode());

            if (!isMatchingCode) {
                int updatedAttempts = otpEntity.getAttempts() + 1;
                otpEntity.setAttempts(updatedAttempts);
                if (updatedAttempts >= 5) {
                    otpEntity.setUsed(true);
                }
                otpRepository.save(otpEntity);
                throw new IllegalArgumentException("Invalid verification code. Please check and try again.");
            }

            // OTP is verified successfully!
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            failedLoginTracker.remove(cleanEmail);
        }

        Optional<User> userOpt = userRepository.findByEmail(cleanEmail);

        // Enforce duplicate registration rejection
        if ("REGISTER".equalsIgnoreCase(mode) && userOpt.isPresent()) {
            throw new IllegalArgumentException("An account with this email already exists. Please sign in instead.");
        }

        User user;
        if (userOpt.isEmpty()) {
            // New user registration
            String assignedRole = determineRole(cleanEmail, requestedRole);
            user = new User();
            user.setEmail(cleanEmail);
            user.setUsername(providedName != null && !providedName.trim().isEmpty() 
                ? providedName.trim() 
                : cleanEmail.split("@")[0]);
            user.setRole(assignedRole);
            user.setIsEmailVerified(true);
            user.setAuthProvider("EMAIL");
            user.setCgpa(null);
            if (optionalPassword != null && !optionalPassword.trim().isEmpty()) {
                user.setPassword(hashPassword(optionalPassword.trim()));
            }
            if ("STUDENT".equalsIgnoreCase(assignedRole)) {
                user.setBranch(null);
                user.setAcademicYear(null);
                user.setSemester(null);
                user.setCgpa(null);
            } else if ("FACULTY".equalsIgnoreCase(assignedRole)) {
                user.setBranch("CSE");
                user.setAcademicYear("Faculty");
                user.setSemester("Faculty");
            }
            user = userRepository.save(user);
        } else {
            // Existing user login: cross-role guard
            user = userOpt.get();
            if ("FACULTY".equalsIgnoreCase(requestedRole) && !"FACULTY".equalsIgnoreCase(user.getRole())) {
                throw new IllegalArgumentException("This account is registered as a Student. Please use the Student Portal.");
            }
            if ("STUDENT".equalsIgnoreCase(requestedRole) && "FACULTY".equalsIgnoreCase(user.getRole())) {
                throw new IllegalArgumentException("This account is registered as Faculty. Please use the Faculty Portal.");
            }
            user.setIsEmailVerified(true);
            if (optionalPassword != null && !optionalPassword.trim().isEmpty()) {
                user.setPassword(hashPassword(optionalPassword.trim()));
            }
            user = userRepository.save(user);
        }

        String token = jwtService.generateToken(user.getEmail(), user.getRole(), user.getId());

        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("user", sanitizeUser(user));
        result.put("role", user.getRole());
        return result;
    }

    public Map<String, Object> authenticateWithGoogle(String idTokenString) {
        if (googleClientId == null || googleClientId.trim().isEmpty()) {
            throw new IllegalArgumentException("Google Sign-In is not configured on this server. Please continue with Email OTP.");
        }
        if (idTokenString == null || idTokenString.trim().isEmpty()) {
            throw new IllegalArgumentException("Google ID token is required.");
        }

        try {
            // Verify Google token via Google OAuth tokeninfo endpoint with URL encoding
            String encodedToken = URLEncoder.encode(idTokenString.trim(), StandardCharsets.UTF_8);
            String verifyUrl = "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodedToken;
            Map<String, Object> googlePayload = restTemplate.getForObject(verifyUrl, Map.class);

            if (googlePayload == null || !googlePayload.containsKey("email")) {
                throw new IllegalArgumentException("Invalid Google token or unable to retrieve email.");
            }

            // Strictly validate email_verified, issuer, expiration, and OAuth audience (aud)
            Object verifiedObj = googlePayload.get("email_verified");
            boolean emailVerified = Boolean.TRUE.equals(verifiedObj)
                    || (verifiedObj != null && "true".equalsIgnoreCase(verifiedObj.toString().trim()));
            if (!emailVerified) {
                throw new IllegalArgumentException("Google account email must be verified.");
            }

            String iss = googlePayload.get("iss") != null ? googlePayload.get("iss").toString().trim() : "";
            if (!"accounts.google.com".equals(iss) && !"https://accounts.google.com".equals(iss)) {
                throw new IllegalArgumentException("Invalid Google token issuer.");
            }

            Object expObj = googlePayload.get("exp");
            long nowEpoch = Instant.now(clock).getEpochSecond();
            long expEpoch = expObj instanceof Number ? ((Number) expObj).longValue()
                    : (expObj != null ? Long.parseLong(expObj.toString().trim()) : 0L);
            if (expEpoch <= nowEpoch) {
                throw new IllegalArgumentException("Google ID token has expired.");
            }

            String aud = googlePayload.get("aud") != null ? googlePayload.get("aud").toString().trim() : "";
            boolean audienceAllowed = false;
            for (String allowedAud : googleClientId.split(",")) {
                if (!allowedAud.trim().isEmpty() && allowedAud.trim().equals(aud)) {
                    audienceAllowed = true;
                    break;
                }
            }
            if (!audienceAllowed) {
                throw new IllegalArgumentException("Google ID token audience does not match this application.");
            }

            String email = ((String) googlePayload.get("email")).toLowerCase().trim();
            if (!isValidEmail(email)) {
                throw new IllegalArgumentException("Invalid email address in Google token.");
            }
            String name = (String) googlePayload.getOrDefault("name", email.split("@")[0]);

            String assignedRole = determineRole(email);
            User user = userRepository.findByEmail(email).orElse(null);

            if (user == null) {
                user = new User();
                user.setEmail(email);
                user.setUsername(name);
                user.setRole(assignedRole);
                user.setIsEmailVerified(true);
                user.setAuthProvider("GOOGLE");
                user.setCgpa(null);
                user = userRepository.save(user);
            } else {
                user.setIsEmailVerified(true);
                user = userRepository.save(user);
            }

            String token = jwtService.generateToken(user.getEmail(), user.getRole(), user.getId());

            Map<String, Object> result = new HashMap<>();
            result.put("token", token);
            result.put("user", sanitizeUser(user));
            result.put("role", user.getRole());
            return result;
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid or rejected Google ID token.");
        }
    }

    public Map<String, Object> passwordLogin(String rawEmail, String password) {
        if (rawEmail == null || password == null || password.isEmpty()) {
            throw new IllegalArgumentException("Email and password are required.");
        }
        String cleanEmail = rawEmail.trim().toLowerCase();
        long nowEpochSec = Instant.now(clock).getEpochSecond();

        LoginAttemptWindow existingWindow = failedLoginTracker.get(cleanEmail);
        if (existingWindow != null && existingWindow.lockedUntilEpochSec > nowEpochSec) {
            long waitMin = Math.max(1L, (existingWindow.lockedUntilEpochSec - nowEpochSec + 59) / 60);
            throw new IllegalArgumentException("Too many failed login attempts. Please wait " + waitMin + " minute(s) or sign in via Email OTP.");
        }

        User user = userRepository.findByEmail(cleanEmail).orElse(null);
        if (user != null && verifyPassword(password, user.getPassword())) {
            failedLoginTracker.remove(cleanEmail);
            // Seamlessly upgrade any legacy unsalted SHA-256 hash to salted PBKDF2-HMAC-SHA256
            if (user.getPassword() != null && !user.getPassword().startsWith("pbkdf2_sha256$")) {
                user.setPassword(hashPassword(password));
                userRepository.save(user);
            }
            String token = jwtService.generateToken(user.getEmail(), user.getRole(), user.getId());
            Map<String, Object> result = new HashMap<>();
            result.put("token", token);
            result.put("user", sanitizeUser(user));
            result.put("role", user.getRole());
            return result;
        }

        // Track failed attempt inside sliding window regardless of user existence (anti-enumeration)
        failedLoginTracker.compute(cleanEmail, (k, w) -> {
            if (w == null || (nowEpochSec - w.windowStartEpochSec) > LOGIN_LOCKOUT_SECONDS) {
                LoginAttemptWindow nw = new LoginAttemptWindow();
                nw.windowStartEpochSec = nowEpochSec;
                nw.failures = 1;
                return nw;
            }
            w.failures++;
            if (w.failures >= MAX_FAILED_LOGIN_ATTEMPTS) {
                w.lockedUntilEpochSec = nowEpochSec + LOGIN_LOCKOUT_SECONDS;
            }
            return w;
        });

        throw new IllegalArgumentException("Invalid email or password.");
    }

    public void changePassword(String authenticatedEmail, String newPassword) {
        if (authenticatedEmail == null || authenticatedEmail.trim().isEmpty()) {
            throw new IllegalArgumentException("Authentication required.");
        }
        if (newPassword == null || newPassword.trim().length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }
        User user = userRepository.findByEmail(authenticatedEmail.trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found."));
        user.setPassword(hashPassword(newPassword.trim()));
        userRepository.save(user);
    }

    public Map<String, Object> sanitizeUser(User user) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", user.getId());
        map.put("email", user.getEmail());
        map.put("username", user.getUsername());
        map.put("role", user.getRole());
        map.put("branch", user.getBranch());
        map.put("academicYear", user.getAcademicYear());
        map.put("semester", user.getSemester());
        map.put("cgpa", user.getCgpa());
        map.put("areaOfInterest", user.getAreaOfInterest());
        map.put("isEmailVerified", user.getIsEmailVerified());
        map.put("authProvider", user.getAuthProvider());
        return map;
    }

    private static final int PBKDF2_ITERATIONS = 120000;
    private static final int PBKDF2_KEY_LENGTH = 256;

    /**
     * One-way salted PBKDF2-HMAC-SHA256 password hashing.
     * Unique per-user 16-byte cryptographic salt guarantees nobody (including DB admins)
     * can see, reverse, or lookup passwords in rainbow tables.
     */
    public String hashPassword(String password) {
        if (password == null || password.isEmpty()) {
            throw new IllegalArgumentException("Password cannot be empty.");
        }
        try {
            byte[] salt = new byte[16];
            secureRandom.nextBytes(salt);
            byte[] derived = pbkdf2(password.toCharArray(), salt, PBKDF2_ITERATIONS, PBKDF2_KEY_LENGTH);
            return "pbkdf2_sha256$" + PBKDF2_ITERATIONS + "$"
                    + Base64.getEncoder().encodeToString(salt) + "$"
                    + Base64.getEncoder().encodeToString(derived);
        } catch (Exception e) {
            throw new IllegalStateException("Cryptographic password hashing failed.", e);
        }
    }

    public boolean verifyPassword(String rawPassword, String storedHash) {
        if (rawPassword == null || storedHash == null || storedHash.isEmpty()) {
            return false;
        }
        try {
            if (storedHash.startsWith("pbkdf2_sha256$")) {
                String[] parts = storedHash.split("\\$");
                if (parts.length != 4) return false;
                int iterations = Integer.parseInt(parts[1]);
                byte[] salt = Base64.getDecoder().decode(parts[2]);
                byte[] expected = Base64.getDecoder().decode(parts[3]);
                byte[] actual = pbkdf2(rawPassword.toCharArray(), salt, iterations, expected.length * 8);
                return MessageDigest.isEqual(expected, actual);
            }
            // Legacy 64-char hex SHA-256 support only (plaintext comparison strictly forbidden)
            if (storedHash.matches("^[0-9a-fA-F]{64}$")) {
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                byte[] hash = md.digest(rawPassword.getBytes(StandardCharsets.UTF_8));
                StringBuilder hexString = new StringBuilder();
                for (byte b : hash) {
                    String hex = Integer.toHexString(0xff & b);
                    if (hex.length() == 1) hexString.append('0');
                    hexString.append(hex);
                }
                return MessageDigest.isEqual(
                        hexString.toString().getBytes(StandardCharsets.UTF_8),
                        storedHash.toLowerCase().getBytes(StandardCharsets.UTF_8)
                );
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private byte[] pbkdf2(char[] password, byte[] salt, int iterations, int keyLengthBits) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(password, salt, iterations, keyLengthBits);
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return skf.generateSecret(spec).getEncoded();
        } finally {
            spec.clearPassword();
        }
    }
}
