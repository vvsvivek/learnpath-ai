Add-Type -AssemblyName System.IO.Compression.FileSystem

$apkPath = "frontend/android/app/build/outputs/apk/debug/app-debug.apk"
$destPath = "assets/releases/learnpath-ai-test-v2.apk"

if (-not (Test-Path $apkPath)) {
    Write-Error "Source APK not found at $apkPath"
    exit 1
}

$apkItem = Get-Item $apkPath
Write-Host "================ APK VERIFICATION ================"
Write-Host "Source APK Path: $($apkItem.FullName)"
Write-Host "File Size: $($apkItem.Length) bytes ($([math]::Round($apkItem.Length / 1MB, 2)) MB)"
Write-Host "Last Modified: $($apkItem.LastWriteTime)"

# Inspect contents inside APK via ZipFile
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkItem.FullName)

$bundleEntry = $zip.GetEntry("assets/index.android.bundle")
if ($bundleEntry) {
    Write-Host "`n[BUNDLE VERIFICATION]"
    Write-Host "  Entry Name: $($bundleEntry.FullName)"
    Write-Host "  Bundle Uncompressed Size: $($bundleEntry.Length) bytes ($([math]::Round($bundleEntry.Length / 1MB, 2)) MB)"
    Write-Host "  Bundle Compressed Size:   $($bundleEntry.CompressedLength) bytes"
    Write-Host "  Bundle LastWriteTime:     $($bundleEntry.LastWriteTime)"
} else {
    Write-Error "assets/index.android.bundle NOT found in APK!"
    $zip.Dispose()
    exit 1
}

$manifestEntry = $zip.GetEntry("AndroidManifest.xml")
if ($manifestEntry) {
    Write-Host "`n[MANIFEST VERIFICATION]"
    Write-Host "  Manifest found: $($manifestEntry.FullName) ($($manifestEntry.CompressedLength) bytes compressed)"
}

$dexEntries = @($zip.Entries | Where-Object { $_.FullName -like "*.dex" })
Write-Host "`n[DEX FILES VERIFICATION]"
Write-Host "  Total DEX files: $($dexEntries.Count)"
foreach ($d in $dexEntries) {
    Write-Host "  - $($d.FullName): $($d.Length) bytes"
}

$zip.Dispose()

# Ensure destination directory exists
if (-not (Test-Path "assets/releases")) {
    New-Item -ItemType Directory -Path "assets/releases" | Out-Null
}

# Copy APK to test v2 location
Copy-Item -Path $apkPath -Destination $destPath -Force
$destItem = Get-Item $destPath

Write-Host "`n================ DEPLOYED TEST APK ================"
Write-Host "Destination: $($destItem.FullName)"
Write-Host "File Size: $($destItem.Length) bytes ($([math]::Round($destItem.Length / 1MB, 2)) MB)"
Write-Host "SHA256 Hash: $((Get-FileHash $destPath -Algorithm SHA256).Hash)"
Write-Host "Package ID: com.mobile"
Write-Host "Status: READY FOR REAL-DEVICE TESTING"
