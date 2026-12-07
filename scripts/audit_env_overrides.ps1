$varsToCheck = @(
    "STAGING_GEMINI_API_KEY",
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "GOOGLE_APPLICATION_CREDENTIALS",
    "GEMINI_KEY",
    "GOOGLE_GENAI_API_KEY",
    "VERTEX_API_KEY"
)

$scopes = @("Process", "User", "Machine")

Write-Host "================================================================================"
Write-Host "               ENVIRONMENT VARIABLE OVERRIDE AUDIT                              "
Write-Host "================================================================================"

foreach ($v in $varsToCheck) {
    Write-Host "`nVariable: $v" -ForegroundColor Cyan
    foreach ($s in $scopes) {
        $val = [Environment]::GetEnvironmentVariable($v, $s)
        if ($val) {
            $len = $val.Length
            $trimmed = $val.Trim()
            Write-Host "  [$s Scope] FOUND: Length=$len, TrimmedLen=$($trimmed.Length), Value=[REDACTED]" -ForegroundColor Green
        } else {
            Write-Host "  [$s Scope] <Not Set>" -ForegroundColor Gray
        }
    }
}
