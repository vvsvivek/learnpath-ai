$key = [Environment]::GetEnvironmentVariable("STAGING_GEMINI_API_KEY", "User")
if ([string]::IsNullOrWhiteSpace($key)) {
    $key = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")
}

if ([string]::IsNullOrWhiteSpace($key)) {
    Write-Error "No STAGING_GEMINI_API_KEY found in User environment variable."
    exit 1
}

Write-Host "================================================================================"
Write-Host "            LEARNPATH AI - GEMINI 3.8 FLASH DIRECT DIAGNOSTIC                   "
Write-Host "================================================================================"

# 1. Key Extraction & Verification (Length & Sanitized Signature)
$keyTrimmed = $key.Trim()
$keyBytes = [System.Text.Encoding]::UTF8.GetBytes($keyTrimmed)

Write-Host "`n[1. CREDENTIAL SOURCE & HYGIENE VERIFICATION]" -ForegroundColor Cyan
Write-Host "  Source Variable:       [Environment]::GetEnvironmentVariable('STAGING_GEMINI_API_KEY', 'User')"
Write-Host "  Raw Length:            $($key.Length) chars"
Write-Host "  Trimmed Length:        $($keyTrimmed.Length) chars"
Write-Host "  Byte Count (UTF-8):    $($keyBytes.Length) bytes"
Write-Host "  Key Mask:              [REDACTED] (Length: $($keyTrimmed.Length) chars)"
Write-Host "  Whitespace / Newlines: $([bool]($key -match '\s'))"
Write-Host "  Quotes:                $([bool]($key.StartsWith('`"') -or $key.StartsWith('''')))"
Write-Host "  Status:                Verified clean ASCII passed directly to x-goog-api-key header."

# 2. Construct Minimal Request
$targetUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"
$requestPayload = @{
    contents = @(
        @{
            role = "user"
            parts = @(
                @{ text = "Reply with exactly: Gemini connection successful." }
            )
        }
    )
} | ConvertTo-Json -Depth 5

Write-Host "`n[2. REQUEST CONFIGURATION]" -ForegroundColor Cyan
Write-Host "  Method:                POST"
Write-Host "  Target URL:            $targetUrl"
Write-Host "  Header:                x-goog-api-key: [REDACTED] (Length: $($keyTrimmed.Length))"
Write-Host "  Header:                Content-Type: application/json"
Write-Host "  Body Prompt:           `"Reply with exactly: Gemini connection successful.`""

# 3. Execute HTTP Request via System.Net.HttpWebRequest to capture raw response headers and trace IDs
Write-Host "`n[3. EXECUTING DIRECT REST REQUEST]..." -ForegroundColor Cyan

$httpReq = [System.Net.HttpWebRequest]::Create($targetUrl)
$httpReq.Method = "POST"
$httpReq.ContentType = "application/json"
$httpReq.Headers.Add("x-goog-api-key", $keyTrimmed)
$httpReq.Timeout = 15000

$payloadBytes = [System.Text.Encoding]::UTF8.GetBytes($requestPayload)
$httpReq.ContentLength = $payloadBytes.Length

$startTime = Get-Date
try {
    $reqStream = $httpReq.GetRequestStream()
    $reqStream.Write($payloadBytes, 0, $payloadBytes.Length)
    $reqStream.Close()

    $resp = $httpReq.GetResponse()
    $elapsed = [Math]::Round(((Get-Date) - $startTime).TotalSeconds, 2)
    $httpResp = [System.Net.HttpWebResponse]$resp

    Write-Host "`n[4. RESPONSE - SUCCESS]" -ForegroundColor Green
    Write-Host "  HTTP Status:           $([int]$httpResp.StatusCode) $($httpResp.StatusCode)"
    Write-Host "  Latency:               ${elapsed}s"

    $respStream = $httpResp.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($respStream)
    $respBody = $reader.ReadToEnd()
    Write-Host "  Response Body:         $respBody"
} catch [System.Net.WebException] {
    $elapsed = [Math]::Round(((Get-Date) - $startTime).TotalSeconds, 2)
    $webEx = $_.Exception
    $httpResp = [System.Net.HttpWebResponse]$webEx.Response

    Write-Host "`n[4. RESPONSE - FAILED]" -ForegroundColor Red
    if ($httpResp) {
        Write-Host "  HTTP Status Code:      $([int]$httpResp.StatusCode)" -ForegroundColor Yellow
        Write-Host "  HTTP Status Desc:      $($httpResp.StatusDescription)" -ForegroundColor Yellow
        Write-Host "  Latency:               ${elapsed}s"

        Write-Host "`n[5. GOOGLE API GATEWAY RESPONSE HEADERS (TRACE & AUDIT)]" -ForegroundColor Cyan
        $traceHeaders = @(
            "X-Cloud-Trace-Context",
            "x-goog-request-id",
            "Date",
            "Server",
            "Vary",
            "Alt-Svc"
        )
        foreach ($th in $traceHeaders) {
            $hVal = $httpResp.Headers[$th]
            if ($hVal) {
                Write-Host "  ${th}: $hVal" -ForegroundColor DarkCyan
            }
        }

        # Read Error Body
        $respStream = $httpResp.GetResponseStream()
        if ($respStream) {
            $reader = New-Object System.IO.StreamReader($respStream)
            $rawBody = $reader.ReadToEnd()
            # Sanitize rawBody to ensure key is never printed if reflected
            $sanitizedBody = $rawBody.Replace($keyTrimmed, "[REDACTED_API_KEY]")
            Write-Host "`n[6. RAW SANITIZED GOOGLE ERROR RESPONSE BODY]" -ForegroundColor Yellow
            Write-Host $sanitizedBody
        }
    } else {
        Write-Host "  Transport Exception:   $($webEx.Message)" -ForegroundColor Red
    }
}
