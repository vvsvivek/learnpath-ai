param(
    [string]$GroqApiKey = $env:STAGING_GROQ_API_KEY,
    [string]$GroqModel = $env:STAGING_GROQ_MODEL
)

# 1. Load Groq Configuration (STRICT STAGING ONLY)
$groqKey = $GroqApiKey
if ([string]::IsNullOrWhiteSpace($groqKey)) {
    $groqKey = $env:STAGING_GROQ_API_KEY
}
if ([string]::IsNullOrWhiteSpace($groqKey)) {
    $groqKey = [Environment]::GetEnvironmentVariable("STAGING_GROQ_API_KEY", "User")
}
if ([string]::IsNullOrWhiteSpace($groqKey)) {
    $groqKey = [Environment]::GetEnvironmentVariable("STAGING_GROQ_API_KEY", "Process")
}

if (-not [string]::IsNullOrWhiteSpace($groqKey)) {
    $env:STAGING_GROQ_API_KEY = $groqKey
    Write-Host "[STAGING LAUNCHER] STAGING_GROQ_API_KEY detected in session environment (Length: $($groqKey.Length) chars)."
} else {
    Write-Warning "[STAGING LAUNCHER] No STAGING_GROQ_API_KEY found in session environment. AI requests will fail until set."
}

$effectiveGroqModel = $GroqModel
if ([string]::IsNullOrWhiteSpace($effectiveGroqModel)) {
    $effectiveGroqModel = $env:STAGING_GROQ_MODEL
}
if ([string]::IsNullOrWhiteSpace($effectiveGroqModel)) {
    $effectiveGroqModel = [Environment]::GetEnvironmentVariable("STAGING_GROQ_MODEL", "User")
}
if ([string]::IsNullOrWhiteSpace($effectiveGroqModel)) {
    $effectiveGroqModel = "openai/gpt-oss-120b"
}

$env:STAGING_GROQ_MODEL = $effectiveGroqModel
Write-Host "[STAGING LAUNCHER] STAGING_GROQ_MODEL: $effectiveGroqModel"

# Clear fallbacks in staging to prevent silent fallback to OpenAI or Gemini
$env:STAGING_OPENAI_API_KEY = ""
$env:OPENAI_API_KEY = ""
$env:STAGING_GEMINI_API_KEY = ""
$env:GEMINI_API_KEY = ""

Set-Location -Path "$PSScriptRoot\..\backend"

# Locate direct Maven binary if wrapper dist exists, else fallback to mvnw.cmd
$wrapperMvn = "C:\Users\Vivek\.m2\wrapper\dists\apache-maven-3.9.16\0daed3be3ebd1c706f0e69e8b07c6b73f5cc4ea3dfce72a8d0ec2e849ca2ddb0\bin\mvn.cmd"
if (Test-Path $wrapperMvn) {
    & $wrapperMvn spring-boot:run "-Dspring-boot.run.profiles=staging"
} else {
    cmd.exe /c "mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=staging"
}
