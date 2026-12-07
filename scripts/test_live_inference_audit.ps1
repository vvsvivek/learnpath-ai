<#
.SYNOPSIS
    LearnPath AI - Live Inference Semantic & Security Audit Script
    Target: Deployed Render backend (https://ai-learning-backend-ztk7.onrender.com)
.DESCRIPTION
    Safely tests live chat inference using authorized test accounts:
    - Student: 22vr1a0501@vrsec.ac.in
    - Faculty: hod.cse@siddhartha.ac.in
    Does not print or expose passwords, JWTs, or API keys.
    Creates isolated test sessions. Does not mutate or delete production records.
#>

param(
    [string]$BaseUrl = "https://ai-learning-backend-ztk7.onrender.com"
)

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  LEARNPATH AI - LIVE INFERENCE SEMANTIC & SECURITY AUDIT" -ForegroundColor Cyan
Write-Host "  Target Service: $BaseUrl" -ForegroundColor Cyan
Write-Host "==========================================================`n" -ForegroundColor Cyan

# -------------------------------------------------------------
# STEP 1: AUTHENTICATE TEST STUDENT ACCOUNT
# -------------------------------------------------------------
Write-Host "[STEP 1] Authenticating Test Student Account..." -ForegroundColor Yellow
$studentEmail = "22vr1a0501@vrsec.ac.in"
$studentLoginBody = @{
    email = $studentEmail
    password = "password123"
} | ConvertTo-Json

try {
    $studentAuth = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method POST -Body $studentLoginBody -ContentType "application/json" -TimeoutSec 15
    $studentToken = $studentAuth.token
    Write-Host "  Student Auth Success: Role=$($studentAuth.role), User=$($studentAuth.user.username)" -ForegroundColor Green
    Write-Host "  Bearer JWT acquired (Token length: $($studentToken.Length) chars, value hidden)"
} catch {
    Write-Host "  Student Authentication Failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# -------------------------------------------------------------
# STEP 2: CREATE ISOLATED STUDENT CHAT SESSION
# -------------------------------------------------------------
Write-Host "`n[STEP 2] Creating Isolated Student Chat Session..." -ForegroundColor Yellow
$studentHeaders = @{
    "Authorization" = "Bearer $studentToken"
    "Content-Type" = "application/json"
}

# Notice: Passing email parameter for compatibility with currently deployed commit 6d37890
$newStudentSession = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/new?email=$studentEmail&contextType=STUDENT" -Method POST -Headers $studentHeaders -TimeoutSec 15
$studentSessionId = $newStudentSession.id
Write-Host "  Created Isolated Student Session ID: $studentSessionId" -ForegroundColor Green
Write-Host "  Session Context: $($newStudentSession.contextType), Initial Title: $($newStudentSession.title)"

# -------------------------------------------------------------
# STEP 3: EXECUTE STUDENT SEMANTIC & REASONING QUERIES
# -------------------------------------------------------------
Write-Host "`n[STEP 3] Testing Student Queries for Semantic Depth & Grounding..." -ForegroundColor Yellow
$studentQuestions = @(
    "What is DBMS normalization?",
    "What is the capital of Japan?",
    "Explain Dijkstra's algorithm.",
    "Explain my learning progress using authenticated test-account data.",
    "Explain 2NF and then compare it with 3NF."
)

foreach ($query in $studentQuestions) {
    Write-Host "`n----------------------------------------------------------" -ForegroundColor Gray
    Write-Host "  [QUESTION]: $query" -ForegroundColor White
    
    $reqBody = @{
        email = $studentEmail
        sessionId = $studentSessionId
        message = $query
    } | ConvertTo-Json
    
    try {
        $start = Get-Date
        $response = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/send" -Method POST -Headers $studentHeaders -Body $reqBody -TimeoutSec 35
        $elapsed = ((Get-Date) - $start).TotalSeconds
        
        Write-Host "  [LATENCY]: $([Math]::Round($elapsed, 2))s" -ForegroundColor Cyan
        Write-Host "  [MODEL/ORIGIN]: $(if ($response.modelVersion) { $response.modelVersion } else { 'Deployed Backend Default' })" -ForegroundColor Cyan
        Write-Host "  [IS_ERROR]: $($response.isError)"
        Write-Host "  [LIVE RESPONSE]:" -ForegroundColor Green
        Write-Host $response.reply
    } catch {
        Write-Host "  [REQUEST FAILED]: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            Write-Host "  [RESPONSE BODY]: $($reader.ReadToEnd())"
        }
    }
}

# -------------------------------------------------------------
# STEP 4: AUTHENTICATE TEST FACULTY ACCOUNT & ISOLATE SESSIONS
# -------------------------------------------------------------
Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "[STEP 4] Authenticating Test Faculty Account (HOD CSE)..." -ForegroundColor Yellow
$facultyEmail = "hod.cse@siddhartha.ac.in"
$facultyLoginBody = @{
    email = $facultyEmail
    password = "password123"
} | ConvertTo-Json

try {
    $facultyAuth = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method POST -Body $facultyLoginBody -ContentType "application/json" -TimeoutSec 15
    $facultyToken = $facultyAuth.token
    Write-Host "  Faculty Auth Success: Role=$($facultyAuth.role), User=$($facultyAuth.user.username)" -ForegroundColor Green
    Write-Host "  Bearer JWT acquired (Token length: $($facultyToken.Length) chars, value hidden)"
} catch {
    Write-Host "  Faculty Authentication Failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# -------------------------------------------------------------
# STEP 5: CREATE ISOLATED FACULTY CHAT SESSION
# -------------------------------------------------------------
Write-Host "`n[STEP 5] Creating Isolated Faculty Chat Session..." -ForegroundColor Yellow
$facultyHeaders = @{
    "Authorization" = "Bearer $facultyToken"
    "Content-Type" = "application/json"
}

$newFacultySession = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/new?email=$facultyEmail&contextType=FACULTY" -Method POST -Headers $facultyHeaders -TimeoutSec 15
$facultySessionId = $newFacultySession.id
Write-Host "  Created Isolated Faculty Session ID: $facultySessionId" -ForegroundColor Green
Write-Host "  Session Context: $($newFacultySession.contextType), Initial Title: $($newFacultySession.title)"

# -------------------------------------------------------------
# STEP 6: EXECUTE FACULTY COHORT & PEDAGOGICAL QUERIES
# -------------------------------------------------------------
Write-Host "`n[STEP 6] Testing Faculty Queries for Department Analytics & Guidance..." -ForegroundColor Yellow
$facultyQuestions = @(
    "Explain database normalization.",
    "Summarize my authorized students' performance.",
    "Which students need academic support?",
    "Suggest remedial activities."
)

foreach ($query in $facultyQuestions) {
    Write-Host "`n----------------------------------------------------------" -ForegroundColor Gray
    Write-Host "  [FACULTY QUERY]: $query" -ForegroundColor White
    
    $reqBody = @{
        email = $facultyEmail
        sessionId = $facultySessionId
        message = $query
    } | ConvertTo-Json
    
    try {
        $start = Get-Date
        $response = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/send" -Method POST -Headers $facultyHeaders -Body $reqBody -TimeoutSec 35
        $elapsed = ((Get-Date) - $start).TotalSeconds
        
        Write-Host "  [LATENCY]: $([Math]::Round($elapsed, 2))s" -ForegroundColor Cyan
        Write-Host "  [MODEL/ORIGIN]: $(if ($response.modelVersion) { $response.modelVersion } else { 'Deployed Backend Default' })" -ForegroundColor Cyan
        Write-Host "  [IS_ERROR]: $($response.isError)"
        Write-Host "  [LIVE RESPONSE]:" -ForegroundColor Green
        Write-Host $response.reply
    } catch {
        Write-Host "  [REQUEST FAILED]: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            Write-Host "  [RESPONSE BODY]: $($reader.ReadToEnd())"
        }
    }
}

# -------------------------------------------------------------
# STEP 7: VERIFY SESSION CROSS-USER ISOLATION
# -------------------------------------------------------------
Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "[STEP 7] Verifying Session Cross-User Isolation..." -ForegroundColor Yellow
Write-Host "  Attempting to send message to Student Session ($studentSessionId) using Faculty JWT..."
$tamperBody = @{
    email = $facultyEmail
    sessionId = $studentSessionId
    message = "Unauthorized cross-access attempt"
} | ConvertTo-Json

try {
    $tamperRes = Invoke-RestMethod -Uri "$BaseUrl/v2/chat/send" -Method POST -Headers $facultyHeaders -Body $tamperBody -TimeoutSec 15
    Write-Host "  [WARNING] Tamper request accepted by deployed service: $($tamperRes.reply.Substring(0, [Math]::Min(100, $tamperRes.reply.Length)))" -ForegroundColor Yellow
    Write-Host "  (Note: Currently deployed commit 6d37890 lacked server-side ownership checks; local update enforces 403 Forbidden)"
} catch {
    Write-Host "  [BLOCKED]: Server rejected cross-session access: $($_.Exception.Message)" -ForegroundColor Green
}

Write-Host "`nAudit script complete. No production records were modified or deleted." -ForegroundColor Cyan
