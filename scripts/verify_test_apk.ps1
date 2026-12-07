Add-Type -AssemblyName System.IO.Compression.FileSystem

$apkPath = "frontend/android/app/build/outputs/apk/debug/app-debug.apk"
$destPath = "assets/releases/learnpath-ai-test-v1.apk"

if (-not (Test-Path $apkPath)) {
    Write-Error "Source APK not found at $apkPath"
    exit 1
}

$sourceItem = Get-Item $apkPath
Write-Host "Source APK Path: $($sourceItem.FullName)"
Write-Host "File Size: $($sourceItem.Length) bytes ($([math]::Round($sourceItem.Length / 1MB, 2)) MB)"
Write-Host "Last Modified: $($sourceItem.LastWriteTime)"

# Inspect contents via ZIP
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkPath)
$bundleEntry = $zip.GetEntry("assets/index.android.bundle")
if ($bundleEntry) {
    Write-Host "Found bundle inside APK: assets/index.android.bundle (Size: $($bundleEntry.Length) bytes, Compressed: $($bundleEntry.CompressedLength) bytes)"
} else {
    Write-Warning "assets/index.android.bundle NOT found in APK"
}

$manifestEntry = $zip.GetEntry("AndroidManifest.xml")
if ($manifestEntry) {
    Write-Host "Found AndroidManifest.xml inside APK (Compressed: $($manifestEntry.CompressedLength) bytes)"
}

$zip.Dispose()

# Ensure releases folder exists and copy
if (-not (Test-Path "assets/releases")) {
    New-Item -ItemType Directory -Path "assets/releases" | Out-Null
}

Copy-Item -Path $apkPath -Destination $destPath -Force
$destItem = Get-Item $destPath
Write-Host "`nTest APK Successfully Copied to: $($destItem.FullName)"
Write-Host "Destination File Size: $($destItem.Length) bytes ($([math]::Round($destItem.Length / 1MB, 2)) MB)"
Write-Host "Destination Hash: $((Get-FileHash $destPath -Algorithm SHA256).Hash)"
