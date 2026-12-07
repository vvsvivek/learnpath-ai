$k = [Environment]::GetEnvironmentVariable("STAGING_GEMINI_API_KEY", "User")
if ([string]::IsNullOrWhiteSpace($k)) {
    $k = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")
}
if ($k) {
    $trimmed = $k.Trim()
    Write-Host "Detected Key Info:"
    Write-Host "Length: $($trimmed.Length)"
    Write-Host "Value: [REDACTED]"
    Write-Host "Contains whitespace: $($k.Length -ne $trimmed.Length)"
    Write-Host "Contains quotes: $($k.Contains('`"') -or $k.Contains(''''))"
} else {
    Write-Host "No key found"
}
