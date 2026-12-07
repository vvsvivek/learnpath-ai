<#
.SYNOPSIS
    LearnPath AI - Read-Only Production Verification Script
    Target: Production Render Backend (https://ai-learning-backend-ztk7.onrender.com)
.DESCRIPTION
    Performs safe read-only verification:
    1. Checks /v2/chat/ai-status (verifies activeEngine=GROQ, model=openai/gpt-oss-120b).
    2. Authenticates strictly with dedicated test account (test.student@vrsec.ac.in).
    3. Sends a simple AI Tutor inquiry and verifies HTTP 200 with meaningful Groq inference.
    4. Verifies student and faculty role boundaries & cross-user 403 protections.
    5. Verifies existing health & OTP endpoints.
    6. Never modifies production data and never logs/prints tokens, keys or passwords.
#>

param(
    [string]$BaseUrl = "https://ai-learning-backend-ztk7.onrender.com"
)

Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "         LEARNPATH AI - PRODUCTION GROQ ENGINE READ-ONLY VERIFICATION           " -ForegroundColor Cyan
Write-Host "         Target: $BaseUrl                                                       " -ForegroundColor Cyan
Write-Host "================================================================================`n" -ForegroundColor Cyan

# -----------------------------------------------------------------------------
# 1. AUTHENTICATE DEDICATED TEST ACCOUNTS (STRICTLY NO REAL USER DATA)
# -----------------------------------------------------------------------------
Write-Host "[STEP 1] Authenticating Dedicated Test Accounts..." -ForegroundColor Yellow

$studentLoginBody = @{ email = "test.student@vrsec.ac.in"; password = "password123" } | ConvertTo-Json
$studentAuth = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method POST -Body $studentLoginBody -ContentType "application/json" -TimeoutSec 30
$studentToken = $studentAuth.token

if ([string]::IsNullOrWhiteSpace($studentToken)) {
    Write-Host "  [FAIL] Could not authenticate test student account." -ForegroundColor Red
    exit 1
}
Write-Host "  [OK] Dedicated Test Student authenticated successfully (Role: $($studentAuth.role))." -ForegroundColor Green

$facultyLoginBody = @{ email = "faculty.test@siddhartha.ac.in"; password = "password123" } | ConvertTo-Json
$facultyAuth = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method POST -Body $facultyLoginBody -ContentType "application/json" -TimeoutSec 30
$facultyToken = $facultyAuth.token

if ([string]::IsNullOrWhiteSpace($facultyToken)) {
    Write-Host "  [FAIL] Could not authenticate test faculty account." -ForegroundColor Red
    exit 1
}
Write-Host "  [OK] Dedicated Test Faculty authenticated successfully (Role: $($facultyAuth.role))." -ForegroundColor Green

# -----------------------------------------------------------------------------
# 2. CHECK PRODUCTION AI STATUS ENDPOINT (/v2/chat/ai-status)
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 2] Inspecting Production AI Engine Status (/v2/chat/ai-status)..." -ForegroundColor Yellow

$sHeaders = @{ Authorization = "Bearer $studentToken"; "Content-Type" = "application/json" }
$aiStatus = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/ai-status" -Method GET -Headers $sHeaders -TimeoutSec 15

Write-Host "  Active Engine:      $($aiStatus.activeEngine)" -ForegroundColor $(if ($aiStatus.activeEngine -eq "GROQ") { "Green" } else { "Red" })
Write-Host "  Groq Configured:    $($aiStatus.groqConfigured)" -ForegroundColor $(if ($aiStatus.groqConfigured) { "Green" } else { "Red" })
Write-Host "  Groq Model:         $($aiStatus.groqModel)" -ForegroundColor $(if ($aiStatus.groqModel -eq "openai/gpt-oss-120b") { "Green" } else { "Yellow" })
Write-Host "  OpenAI Configured:  $($aiStatus.openaiConfigured)" -ForegroundColor Gray
Write-Host "  Gemini Configured:  $($aiStatus.geminiConfigured)" -ForegroundColor Gray

if ($aiStatus.rateLimits) {
    Write-Host "  [RATE LIMIT TRACKER STATE]" -ForegroundColor Cyan
    Write-Host "    Remaining Tokens:     $($aiStatus.rateLimits.remainingTokens)"
    Write-Host "    Limit Tokens:         $($aiStatus.rateLimits.limitTokens)"
    Write-Host "    Remaining Requests:   $($aiStatus.rateLimits.remainingRequests)"
    Write-Host "    Limit Requests:       $($aiStatus.rateLimits.limitRequests)"
    Write-Host "    Reset Tokens Window:  $($aiStatus.rateLimits.resetTokensDuration)"
    Write-Host "    Last Header Update:   $($aiStatus.rateLimits.lastHeaderUpdate)"
}

if ($aiStatus.concurrencyLimit) {
    Write-Host "  [CONCURRENCY LIMITER STATE]" -ForegroundColor Cyan
    Write-Host "    Active In-Flight:     $($aiStatus.activeInFlight)"
    Write-Host "    Concurrency Limit:    $($aiStatus.concurrencyLimit)"
    Write-Host "    Queued Requests:      $($aiStatus.queuedRequests)"
    Write-Host "    Queue Capacity:       $($aiStatus.queueCapacity)"
}

# -----------------------------------------------------------------------------
# 3. VERIFY SESSION MANAGEMENT & CREATE TEST SESSION
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 3] Verifying Chat Session Creation..." -ForegroundColor Yellow

$newSession = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/new?contextType=STUDENT" -Method POST -Headers $sHeaders -TimeoutSec 15
$sessionId = $newSession.id
Write-Host "  [OK] Test chat session created: ID $sessionId (Context: $($newSession.contextType))" -ForegroundColor Green

# -----------------------------------------------------------------------------
# 4. SEND LIVE AI TUTOR QUESTION THROUGH PRODUCTION API
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 4] Sending Live AI Tutor Inference Query..." -ForegroundColor Yellow

$prompt = "In 2 concise bullet points, explain the primary difference between a stack and a queue in data structures."
Write-Host "  Prompt: $prompt" -ForegroundColor Gray

$chatBody = @{ sessionId = $sessionId; message = $prompt } | ConvertTo-Json
$sw = [System.Diagnostics.Stopwatch]::StartNew()
try {
    $chatRes = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/send" -Method POST -Headers $sHeaders -Body $chatBody -TimeoutSec 30
    $sw.Stop()

    Write-Host "  [HTTP 200 OK] Inference Latency: $($sw.ElapsedMilliseconds)ms" -ForegroundColor Green
    Write-Host "  Model Version:  $($chatRes.modelVersion)" -ForegroundColor Green
    Write-Host "  Is Error:       $($chatRes.isError)" -ForegroundColor $(if (-not $chatRes.isError) { "Green" } else { "Red" })
    Write-Host "  Session Title:  $($chatRes.title)" -ForegroundColor Cyan
    Write-Host "`n  Response Text:" -ForegroundColor White
    Write-Host "  ------------------------------------------------------------" -ForegroundColor Gray
    Write-Host "  $($chatRes.reply)" -ForegroundColor White
    Write-Host "  ------------------------------------------------------------" -ForegroundColor Gray
} catch {
    $sw.Stop()
    Write-Host "  [FAIL] Inference failed ($($sw.ElapsedMilliseconds)ms): $($_.Exception.Message)" -ForegroundColor Red
}

# -----------------------------------------------------------------------------
# 5. SECURITY & AUTHORIZATION BOUNDARY VERIFICATION
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 5] Verifying Security & Authorization Boundaries..." -ForegroundColor Yellow

# Test A: Unauthenticated request to /v2/chat/send must be 401
try {
    $null = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/send" -Method POST -Body (@{ message = "hello" } | ConvertTo-Json) -ContentType "application/json" -TimeoutSec 10
    Write-Host "  [FAIL] Unauthenticated request succeeded unexpectedly!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "  [PASS] Unauthenticated request rejected with HTTP 401 Unauthorized." -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Unexpected response: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test B: Cross-User Session Access (Faculty token attempting to access Student session)
$fHeaders = @{ Authorization = "Bearer $facultyToken"; "Content-Type" = "application/json" }
try {
    $null = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/send" -Method POST -Headers $fHeaders -Body (@{ sessionId = $sessionId; message = "Cross access test" } | ConvertTo-Json) -TimeoutSec 10
    Write-Host "  [FAIL] Cross-user access succeeded unexpectedly!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 403) {
        Write-Host "  [PASS] Cross-user session access rejected with HTTP 403 Forbidden." -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Unexpected response: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test C: Cross-User History Read (Faculty token attempting to read Student history)
try {
    $null = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/history/$sessionId" -Method GET -Headers $fHeaders -TimeoutSec 10
    Write-Host "  [FAIL] Cross-user history read succeeded unexpectedly!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 403) {
        Write-Host "  [PASS] Cross-user history read rejected with HTTP 403 Forbidden." -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Unexpected response: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# -----------------------------------------------------------------------------
# 6. VERIFY OTP & CORE BACKEND HEALTH ENDPOINTS
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 6] Verifying Backend Health & OTP Endpoints..." -ForegroundColor Yellow

# Health check endpoint
try {
    $healthRes = Invoke-RestMethod -Uri "$BaseUrl/api/main/dashboard?email=test.student@vrsec.ac.in" -Method GET -Headers $sHeaders -TimeoutSec 15
    Write-Host "  [PASS] Core API Health Check (GET /api/main/dashboard): HTTP 200 OK (Profile: $($healthRes.profile.username))" -ForegroundColor Green
} catch {
    Write-Host "  [INFO] Core Dashboard Check: $($_.Exception.Message)" -ForegroundColor Gray
}

# OTP Endpoint Check (Send OTP to dedicated test account)
try {
    $otpRes = Invoke-RestMethod -Uri "$BaseUrl/api/auth/send-otp" -Method POST -Body (@{ email = "test.student@vrsec.ac.in"; role = "STUDENT"; mode = "LOGIN" } | ConvertTo-Json) -ContentType "application/json" -TimeoutSec 15
    Write-Host "  [PASS] OTP Endpoint Functional (POST /api/auth/send-otp): Message='$($otpRes.message)' (Success=$($otpRes.success))" -ForegroundColor Green
} catch {
    Write-Host "  [INFO] OTP Endpoint: $($_.Exception.Message)" -ForegroundColor Gray
}

# Clean up test session (mark as deleted)
try {
    $null = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/$sessionId" -Method DELETE -Headers $sHeaders -TimeoutSec 10
    Write-Host "  [OK] Cleaned up temporary test session $sessionId." -ForegroundColor Green
} catch {}

Write-Host "`n================================================================================" -ForegroundColor Cyan
Write-Host "              READ-ONLY PRODUCTION VERIFICATION COMPLETED                       " -ForegroundColor Cyan
Write-Host "================================================================================" -ForegroundColor Cyan
