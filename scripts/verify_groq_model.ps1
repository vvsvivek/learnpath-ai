<#
.SYNOPSIS
    LearnPath AI - Groq Model Live Availability Verification
.DESCRIPTION
    Authenticates directly against Groq's official GET /openai/v1/models endpoint
    to verify that the target model (openai/gpt-oss-120b) actually exists and is active.
    Never assumes a model exists based only on documentation.
#>

param(
    [string]$GroqApiKey = $env:STAGING_GROQ_API_KEY,
    [string]$TargetModel = "openai/gpt-oss-120b"
)

if ([string]::IsNullOrWhiteSpace($GroqApiKey)) {
    $GroqApiKey = [Environment]::GetEnvironmentVariable("STAGING_GROQ_API_KEY", "User")
}
if ([string]::IsNullOrWhiteSpace($GroqApiKey)) {
    $GroqApiKey = [Environment]::GetEnvironmentVariable("STAGING_GROQ_API_KEY", "Process")
}

Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "             GROQ LIVE API MODEL AVAILABILITY VERIFICATION                      " -ForegroundColor Cyan
Write-Host "================================================================================`n" -ForegroundColor Cyan

if ([string]::IsNullOrWhiteSpace($GroqApiKey)) {
    Write-Host "[FAIL] STAGING_GROQ_API_KEY is not set in environment." -ForegroundColor Red
    Write-Host "Please set `$env:STAGING_GROQ_API_KEY = '<your-key>' before running this verification." -ForegroundColor Yellow
    exit 1
}

Write-Host "[PRE-FLIGHT] STAGING_GROQ_API_KEY detected (Length: $($GroqApiKey.Length) chars, Starts with 'gsk_': $($GroqApiKey.StartsWith('gsk_')))" -ForegroundColor Green
Write-Host "[PRE-FLIGHT] Target Model: $TargetModel" -ForegroundColor Green
Write-Host "`n[REQUEST] Querying authenticated Groq GET https://api.groq.com/openai/v1/models..." -ForegroundColor Yellow

$headers = @{
    Authorization = "Bearer $GroqApiKey"
    Accept = "application/json"
}

try {
    $response = Invoke-RestMethod -Uri "https://api.groq.com/openai/v1/models" -Method GET -Headers $headers -TimeoutSec 15
    Write-Host "[HTTP 200 OK] Received model catalogue from Groq API ($($response.data.Count) models available)." -ForegroundColor Green

    $matchedModel = $response.data | Where-Object { $_.id -eq $TargetModel }

    if ($matchedModel) {
        Write-Host "`n================================================================================" -ForegroundColor Green
        Write-Host " [VERIFIED] Model '$TargetModel' is ACTIVE and AVAILABLE on Groq API!" -ForegroundColor Green
        Write-Host " Model ID:             $($matchedModel.id)" -ForegroundColor White
        Write-Host " Owned By:             $($matchedModel.owned_by)" -ForegroundColor White
        Write-Host " Context Window:       $($matchedModel.context_window)" -ForegroundColor White
        Write-Host " Active:               $($matchedModel.active)" -ForegroundColor White
        Write-Host "================================================================================" -ForegroundColor Green
        exit 0
    } else {
        Write-Host "`n[FAIL] Model '$TargetModel' was NOT found in Groq's active model list." -ForegroundColor Red
        Write-Host "Available models on your Groq tier include:" -ForegroundColor Yellow
        $response.data | Select-Object -First 10 -Property id, owned_by, context_window | Format-Table -AutoSize
        exit 1
    }
} catch {
    $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
    Write-Host "`n[FAIL] Failed to query Groq models endpoint (HTTP $statusCode): $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $stream = $_.Exception.Response.GetResponseStream()
        if ($stream) {
            $errBody = (New-Object System.IO.StreamReader($stream)).ReadToEnd()
            Write-Host "Response Details: $errBody" -ForegroundColor Yellow
        }
    }
    exit 1
}
