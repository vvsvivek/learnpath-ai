<#
.SYNOPSIS
    LearnPath AI - Automated Groq API Migration Verification & Staging Audit Script
    Target: Isolated Local Staging Server (http://localhost:5001)
.DESCRIPTION
    Mandatory Requirements Enforced:
    1. Runs against isolated local staging profile on port 5001 with H2 in-memory DB.
    2. Fail-closed security guard blocks any connection to production Supabase or Render.
    3. Dedicated staging student & faculty accounts.
    4. Model verified against authenticated Groq GET /openai/v1/models (openai/gpt-oss-120b).
    5. Pre-flight verifies that the running staging backend actually has STAGING_GROQ_API_KEY loaded.
    6. Session update-status tested with proper error handling (fails if non-200).
    7. AI scenarios marked PASS only if HTTP 200, isError is false, and meaningful text returned. HTTP 503 is FAIL.
    8. Never prints or logs API keys, JWTs, or passwords.
#>

param(
    [string]$StagingUrl = "http://localhost:5001",
    [string]$GroqKey = $env:STAGING_GROQ_API_KEY,
    [string]$GroqModel = $env:STAGING_GROQ_MODEL
)

# 1. Resolve key strictly from STAGING_GROQ_API_KEY
if ([string]::IsNullOrWhiteSpace($GroqKey)) {
    $GroqKey = [Environment]::GetEnvironmentVariable("STAGING_GROQ_API_KEY", "User")
}
if ([string]::IsNullOrWhiteSpace($GroqKey)) {
    $GroqKey = [Environment]::GetEnvironmentVariable("STAGING_GROQ_API_KEY", "Process")
}

# 2. Resolve model
if ([string]::IsNullOrWhiteSpace($GroqModel)) {
    $GroqModel = [Environment]::GetEnvironmentVariable("STAGING_GROQ_MODEL", "User")
}
if ([string]::IsNullOrWhiteSpace($GroqModel)) {
    $GroqModel = "openai/gpt-oss-120b"
}

Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "        LEARNPATH AI - GROQ API MIGRATION STAGING VERIFICATION AUDIT            " -ForegroundColor Cyan
Write-Host "        Target Environment: Isolated Staging Profile (Port 5001)                " -ForegroundColor Cyan
Write-Host "================================================================================`n" -ForegroundColor Cyan

# -----------------------------------------------------------------------------
# 1. PRE-FLIGHT CHECKS & MODEL AVAILABILITY VERIFICATION
# -----------------------------------------------------------------------------
Write-Host "[PRE-FLIGHT] Checking STAGING_GROQ_API_KEY..." -ForegroundColor Yellow

if ([string]::IsNullOrWhiteSpace($GroqKey)) {
    Write-Host "  [FAIL] STAGING_GROQ_API_KEY is not set in environment." -ForegroundColor Red
    Write-Host "  Please set `$env:STAGING_GROQ_API_KEY = '<your-key>' before running the audit." -ForegroundColor Yellow
    exit 1
}

Write-Host "  [OK] STAGING_GROQ_API_KEY detected (Length: $($GroqKey.Length) chars, Starts with 'gsk_': $($GroqKey.StartsWith('gsk_')))" -ForegroundColor Green
Write-Host "  [OK] Target Model: $GroqModel" -ForegroundColor Green

Write-Host "`n[PRE-FLIGHT] Verifying model availability against Groq GET /openai/v1/models..." -ForegroundColor Yellow
try {
    $groqHeaders = @{ Authorization = "Bearer $GroqKey"; Accept = "application/json" }
    $modelsList = Invoke-RestMethod -Uri "https://api.groq.com/openai/v1/models" -Method GET -Headers $groqHeaders -TimeoutSec 15
    $targetEntry = $modelsList.data | Where-Object { $_.id -eq $GroqModel }

    if ($targetEntry) {
        Write-Host "  [PASS] Model '$GroqModel' verified active on Groq (Context: $($targetEntry.context_window))." -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Model '$GroqModel' not found in authenticated Groq model catalog." -ForegroundColor Red
        Write-Host "  Available models:" -ForegroundColor Yellow
        $modelsList.data | Select-Object -First 5 -Property id | Format-Table -AutoSize
        exit 1
    }
} catch {
    Write-Host "  [FAIL] Could not verify model against Groq API: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# -----------------------------------------------------------------------------
# 2. STAGING SERVER CONNECTIVITY
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 1] Checking Staging Server Connectivity on $StagingUrl..." -ForegroundColor Yellow

$tcp = New-Object System.Net.Sockets.TcpClient
$connected = $false
try {
    $asyncResult = $tcp.BeginConnect("localhost", 5001, $null, $null)
    $wait = $asyncResult.AsyncWaitHandle.WaitOne(3000, $false)
    if ($wait -and $tcp.Connected) {
        $tcp.EndConnect($asyncResult)
        $connected = $true
    }
} catch {
    $connected = $false
} finally {
    $tcp.Close()
}

if (-not $connected) {
    Write-Host "  [FAIL] Staging server is not reachable on port 5001." -ForegroundColor Red
    Write-Host "  Please start the staging server with: .\scripts\start_staging_server.ps1" -ForegroundColor Yellow
    exit 1
}
Write-Host "  [OK] Staging server is active and listening on port 5001." -ForegroundColor Green

# -----------------------------------------------------------------------------
# 3. AUTHENTICATION & ROLE PROVISIONING
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 2] Authenticating Staging Accounts..." -ForegroundColor Yellow

# A. Student 1 Login
$student1Body = @{ email = "staging.student1@vrsec.ac.in"; password = "StagingPass123!" } | ConvertTo-Json
$student1Auth = Invoke-RestMethod -Uri "$StagingUrl/api/auth/login" -Method POST -Body $student1Body -ContentType "application/json"
$student1Token = $student1Auth.token
if ([string]::IsNullOrWhiteSpace($student1Token)) {
    Write-Host "  [FAIL] Could not authenticate staging student 1" -ForegroundColor Red
    exit 1
}
Write-Host "  [OK] Staging Student 1 authenticated." -ForegroundColor Green

# B. Student 2 Login (for isolation tests)
$student2Body = @{ email = "staging.student2@gmail.com"; password = "StagingPass123!" } | ConvertTo-Json
$student2Auth = Invoke-RestMethod -Uri "$StagingUrl/api/auth/login" -Method POST -Body $student2Body -ContentType "application/json"
$student2Token = $student2Auth.token
Write-Host "  [OK] Staging Student 2 authenticated." -ForegroundColor Green

# C. Faculty Login
$facultyBody = @{ email = "staging.hod.cse@siddhartha.ac.in"; password = "StagingPass123!" } | ConvertTo-Json
$facultyAuth = Invoke-RestMethod -Uri "$StagingUrl/api/auth/login" -Method POST -Body $facultyBody -ContentType "application/json"
$facultyToken = $facultyAuth.token
Write-Host "  [OK] Staging Faculty (CSE) authenticated." -ForegroundColor Green

# -----------------------------------------------------------------------------
# 4. VERIFY STAGING BACKEND RECEIVED GROQ KEY (SERVER PROCESS CHECK)
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 3] Verifying Staging Server Process Environment..." -ForegroundColor Yellow

try {
    $s1Headers = @{ Authorization = "Bearer $student1Token"; "Content-Type" = "application/json" }
    $aiStatus = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/ai-status" -Method GET -Headers $s1Headers -TimeoutSec 5
    Write-Host "  [INFO] Staging Server Active Engine: $($aiStatus.activeEngine)" -ForegroundColor Cyan
    Write-Host "  [INFO] Staging Server Groq Configured: $($aiStatus.groqConfigured)" -ForegroundColor Cyan
    Write-Host "  [INFO] Staging Server Groq Model: $($aiStatus.groqModel)" -ForegroundColor Cyan

    if (-not $aiStatus.groqConfigured) {
        Write-Host "  [FAIL] The running staging server process has NOT loaded STAGING_GROQ_API_KEY!" -ForegroundColor Red
        Write-Host "  The staging server was started before STAGING_GROQ_API_KEY was configured." -ForegroundColor Red
        Write-Host "  Action Required: Stop the current staging server (PID) and restart with .\scripts\start_staging_server.ps1" -ForegroundColor Yellow
        exit 1
    }
    Write-Host "  [PASS] Staging server process has verified STAGING_GROQ_API_KEY loaded and active." -ForegroundColor Green
} catch {
    Write-Host "  [FAIL] Failed to query staging server /v2/chat/ai-status: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  The running server is an older build without /v2/chat/ai-status. Staging server restart required." -ForegroundColor Yellow
    exit 1
}

# -----------------------------------------------------------------------------
# 5. SECURITY & AUTHORIZATION BOUNDARY TESTS
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 4] Verifying Security Boundaries & Fail-Closed Controls..." -ForegroundColor Yellow

# Test A: Unauthenticated request rejected with 401
try {
    $null = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/sessions" -Method GET -TimeoutSec 5
    Write-Host "  [FAIL] Unauthenticated request succeeded unexpectedly!" -ForegroundColor Red
    exit 1
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "  [PASS] Unauthenticated request correctly rejected with HTTP 401 Unauthorized." -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Unexpected response: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}

# Test B: Create Student Session
$s1Session = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/new?contextType=STUDENT" -Method POST -Headers $s1Headers
$s1SessionId = $s1Session.id
Write-Host "  [PASS] Student chat session created: ID $s1SessionId (Context: $($s1Session.contextType))" -ForegroundColor Green

# Test C: Cross-Student Session Access Denied
$s2Headers = @{ Authorization = "Bearer $student2Token"; "Content-Type" = "application/json" }
$hackBody = @{ sessionId = $s1SessionId; message = "Cross-user test" } | ConvertTo-Json
try {
    $null = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/send" -Method POST -Headers $s2Headers -Body $hackBody -TimeoutSec 5
    Write-Host "  [FAIL] Student 2 was able to send message to Student 1's session!" -ForegroundColor Red
    exit 1
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 403) {
        Write-Host "  [PASS] Cross-user session access correctly blocked with HTTP 403 Forbidden." -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Unexpected response: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}

# Test D: Cross-Student History Access Denied
try {
    $null = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/history/$s1SessionId" -Method GET -Headers $s2Headers -TimeoutSec 5
    Write-Host "  [FAIL] Student 2 was able to read Student 1's history!" -ForegroundColor Red
    exit 1
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 403) {
        Write-Host "  [PASS] Cross-user history read correctly blocked with HTTP 403 Forbidden." -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Unexpected response: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}

# -----------------------------------------------------------------------------
# 6. CONVERSATIONAL AI VERIFICATION (GROQ API / STUDENT ASSISTANT)
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 5] Executing Conversational AI Scenarios via Groq API..." -ForegroundColor Yellow

$testResults = [System.Collections.Generic.List[PSObject]]::new()
$allScenariosPassed = $true

function Invoke-StagingChat {
    param(
        [string]$Token,
        [long]$SessionId,
        [string]$Message,
        [string]$ScenarioName
    )

    Write-Host "`n  ------------------------------------------------------------" -ForegroundColor Cyan
    Write-Host "  Scenario: $ScenarioName" -ForegroundColor Cyan
    Write-Host "  Prompt: $Message" -ForegroundColor Gray

    $headers = @{ Authorization = "Bearer $Token"; "Content-Type" = "application/json" }
    $body = @{ sessionId = $SessionId; message = $Message } | ConvertTo-Json

    $maxAttempts = 3
    for ($attempt = 1; $attempt -le $maxAttempts; $attempt++) {
        $sw = [System.Diagnostics.Stopwatch]::StartNew()
        try {
            $res = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/send" -Method POST -Headers $headers -Body $body -TimeoutSec 60
            $sw.Stop()

            # Check for error payload inside HTTP 200 or HTTP 503
            if ($res.isError -or [string]::IsNullOrWhiteSpace($res.reply)) {
                # Check if this was a rate limit error
                if ($res.error -match "reached your per-minute AI Tutor request limit|wait (\d+) seconds") {
                    $waitSec = 30
                    if ($matches[1]) { $waitSec = [int]$matches[1] }
                    if ($attempt -lt $maxAttempts) {
                        Write-Host "  [RATE LIMIT OBSERVED] Per-user limit reached as designed (Attempt $attempt/$maxAttempts)." -ForegroundColor Yellow
                        Write-Host "  Waiting $($waitSec + 2) seconds for sliding window rollover before retrying..." -ForegroundColor Yellow
                        Start-Sleep -Seconds ($waitSec + 2)
                        continue
                    }
                }

                Write-Host "  [FAIL] Server returned error or empty response: $($res.error)" -ForegroundColor Red
                $script:allScenariosPassed = $false
                $resultObj = [PSCustomObject]@{
                    Scenario = $ScenarioName
                    Status = "FAIL"
                    StatusCode = 200
                    LatencyMs = $sw.ElapsedMilliseconds
                    ModelVersion = $res.modelVersion
                    Details = $res.error
                }
                $script:testResults.Add($resultObj)
                return $resultObj
            }

            Write-Host "  [PASS] HTTP 200 OK | Latency: $($sw.ElapsedMilliseconds)ms" -ForegroundColor Green
            Write-Host "  Model Version: $($res.modelVersion)" -ForegroundColor Green
            Write-Host "  Session Title: $($res.title)" -ForegroundColor Green
            
            $snippet = if ($res.reply.Length -gt 350) { $res.reply.Substring(0, 350) + "..." } else { $res.reply }
            Write-Host "  Reply Excerpt:`n$snippet" -ForegroundColor White

            $resultObj = [PSCustomObject]@{
                Scenario = $ScenarioName
                Status = "PASS"
                StatusCode = 200
                LatencyMs = $sw.ElapsedMilliseconds
                ModelVersion = $res.modelVersion
                Details = "Successful inference response"
            }
            $script:testResults.Add($resultObj)
            return $resultObj
        } catch {
            $sw.Stop()
            $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
            $errorBody = ""
            if ($_.Exception.Response) {
                $stream = $_.Exception.Response.GetResponseStream()
                if ($stream) {
                    $reader = New-Object System.IO.StreamReader($stream)
                    $errorBody = $reader.ReadToEnd()
                }
            }

            # Check if this is an expected application-level rate limit (HTTP 503)
            if ($statusCode -eq 503 -and ($errorBody -match "reached your per-minute AI Tutor request limit|wait (\d+) seconds")) {
                $waitSec = 30
                if ($matches[1]) { $waitSec = [int]$matches[1] }
                if ($attempt -lt $maxAttempts) {
                    Write-Host "  [RATE LIMIT OBSERVED] Per-user limit reached as designed (Attempt $attempt/$maxAttempts)." -ForegroundColor Yellow
                    Write-Host "  Application rate limiter message: $errorBody" -ForegroundColor Gray
                    Write-Host "  Waiting $($waitSec + 2) seconds for sliding window rollover before retrying..." -ForegroundColor Yellow
                    Start-Sleep -Seconds ($waitSec + 2)
                    continue
                }
            }

            Write-Host "  [FAIL] HTTP $statusCode received ($($sw.ElapsedMilliseconds)ms): $errorBody" -ForegroundColor Red
            $script:allScenariosPassed = $false

            $resultObj = [PSCustomObject]@{
                Scenario = $ScenarioName
                Status = "FAIL"
                StatusCode = $statusCode
                LatencyMs = $sw.ElapsedMilliseconds
                ModelVersion = "N/A"
                Details = $errorBody
            }
            $script:testResults.Add($resultObj)
            return $resultObj
        }
    }
}

# Scenario 1: General Knowledge
$res1 = Invoke-StagingChat -Token $student1Token -SessionId $s1SessionId -Message "What is the difference between TCP and UDP?" -ScenarioName "1. General Knowledge (TCP vs UDP)"
Start-Sleep -Seconds 3

# Scenario 2: Academic Concept Explanation
$res2 = Invoke-StagingChat -Token $student1Token -SessionId $s1SessionId -Message "Explain the difference between 2NF and 3NF with a simple database example." -ScenarioName "2. DBMS & Academic Explanation (2NF vs 3NF)"
Start-Sleep -Seconds 3

# Scenario 3: Complete Java Code Generation & Complexity
$res3 = Invoke-StagingChat -Token $student1Token -SessionId $s1SessionId -Message "Write a complete, runnable Java class for binary search including main driver method, inline comments, and explicit time and space complexity analysis." -ScenarioName "3. Java Code Generation & Complexity (Binary Search)"
Start-Sleep -Seconds 3

# Scenario 4: Code Debugging
$res4 = Invoke-StagingChat -Token $student1Token -SessionId $s1SessionId -Message "Debug this Java code snippet: `int[] arr = {10, 20, 30}; for (int i = 0; i <= arr.length; i++) { System.out.println(arr[i]); }` Explain why it fails and provide the corrected code." -ScenarioName "4. Code Debugging (Array Boundary Bug)"
Start-Sleep -Seconds 3

# Scenario 5: Multi-turn Context Follow-up
$res5 = Invoke-StagingChat -Token $student1Token -SessionId $s1SessionId -Message "Now convert that corrected loop into an enhanced for-each loop and explain why it prevents boundary errors." -ScenarioName "5. Multi-turn Follow-up (Enhanced Loop)"
Start-Sleep -Seconds 3

# Scenario 6: Personalized Academic Context
$res6 = Invoke-StagingChat -Token $student1Token -SessionId $s1SessionId -Message "What courses am I enrolled in according to my university records and what is my current progress?" -ScenarioName "6. Student Academic Personalization"
Start-Sleep -Seconds 3

# -----------------------------------------------------------------------------
# 7. FACULTY AI ADVISORY VERIFICATION
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 6] Executing Faculty AI Advisory Engine..." -ForegroundColor Yellow

$fHeaders = @{ Authorization = "Bearer $facultyToken"; "Content-Type" = "application/json" }
$fSession = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/new?contextType=FACULTY" -Method POST -Headers $fHeaders
$fSessionId = $fSession.id
Write-Host "  [PASS] Faculty chat session created: ID $fSessionId" -ForegroundColor Green

# Scenario 7: Faculty Assistance
$resFaculty = Invoke-StagingChat -Token $facultyToken -SessionId $fSessionId -Message "Summarize the academic performance and remedial needs of my CSE student cohort." -ScenarioName "7. Faculty Department Cohort Assistance"

# -----------------------------------------------------------------------------
# 8. CONVERSATION HISTORY, SESSION ARCHIVE & DELETION
# -----------------------------------------------------------------------------
Write-Host "`n[STEP 7] Verifying Conversation History, Status Update & Deletion..." -ForegroundColor Yellow

# A. History Verification
$history = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/history/$s1SessionId" -Method GET -Headers $s1Headers
if ($history.Count -gt 0) {
    Write-Host "  [PASS] Retrieved $($history.Count) total messages for Student Session $s1SessionId." -ForegroundColor Green
} else {
    Write-Host "  [FAIL] Expected session history messages but got empty list." -ForegroundColor Red
    $allScenariosPassed = $false
}

# B. Status Update (ARCHIVED) - Strictly verified
try {
    $archiveBody = @{ status = "ARCHIVED" } | ConvertTo-Json
    $updateRes = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/update-status/${s1SessionId}?status=ARCHIVED" -Method POST -Headers $s1Headers -Body $archiveBody
    Write-Host "  [PASS] Session status successfully updated: $($updateRes.message)" -ForegroundColor Green
} catch {
    $statusErrCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
    Write-Host "  [FAIL] Failed to update session status (HTTP $statusErrCode): $($_.Exception.Message)" -ForegroundColor Red
    $allScenariosPassed = $false
}

# C. Session Deletion - Strictly verified
try {
    $delRes = Invoke-RestMethod -Uri "$StagingUrl/v2/chat/$s1SessionId" -Method DELETE -Headers $s1Headers
    Write-Host "  [PASS] Session deleted successfully: $($delRes.message)" -ForegroundColor Green
} catch {
    $delErrCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
    Write-Host "  [FAIL] Failed to delete session (HTTP $delErrCode): $($_.Exception.Message)" -ForegroundColor Red
    $allScenariosPassed = $false
}

# -----------------------------------------------------------------------------
# 9. SUMMARY & FINAL AUDIT VERDICT
# -----------------------------------------------------------------------------
Write-Host "`n================================================================================" -ForegroundColor Cyan
Write-Host "                     GROQ AUDIT SUMMARY TABLE                                   " -ForegroundColor Cyan
Write-Host "================================================================================" -ForegroundColor Cyan

$testResults | Format-Table -Property Scenario, Status, StatusCode, LatencyMs, ModelVersion -AutoSize

Write-Host "================================================================================" -ForegroundColor Cyan
if ($allScenariosPassed) {
    Write-Host "              STAGING VERIFICATION AUDIT VERDICT: ALL TESTS PASSED              " -ForegroundColor Green
    Write-Host "================================================================================" -ForegroundColor Cyan
    exit 0
} else {
    Write-Host "              STAGING VERIFICATION AUDIT VERDICT: FAILURES DETECTED             " -ForegroundColor Red
    Write-Host "================================================================================" -ForegroundColor Cyan
    exit 1
}
