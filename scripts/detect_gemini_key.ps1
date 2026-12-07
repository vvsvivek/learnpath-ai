$key = [Environment]::GetEnvironmentVariable("STAGING_GEMINI_API_KEY", "User")
if ([string]::IsNullOrWhiteSpace($key)) {
    $key = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")
}

if (-not [string]::IsNullOrWhiteSpace($key)) {
    [PSCustomObject]@{
        Detected = $true
        Length = $key.Length
        StartsWithAIza = $key.StartsWith("AIza")
        Scope = "User"
    } | Format-List
} else {
    [PSCustomObject]@{
        Detected = $false
    } | Format-List
}
