$targets = @("User", "Machine", "Process")
foreach ($t in $targets) {
    $sKey = [Environment]::GetEnvironmentVariable("STAGING_GEMINI_API_KEY", $t)
    $gKey = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", $t)
    Write-Host "Target [$t]:"
    if ($sKey) { Write-Host "  STAGING_GEMINI_API_KEY found (len: $($sKey.Length))" } else { Write-Host "  STAGING_GEMINI_API_KEY not found" }
    if ($gKey) { Write-Host "  GEMINI_API_KEY found (len: $($gKey.Length))" } else { Write-Host "  GEMINI_API_KEY not found" }
}
