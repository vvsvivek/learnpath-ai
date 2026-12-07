$src = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source"
$zip = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-LearnPath-AI.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($src, $zip)
Get-Item $zip | Select-Object Name, Length, LastWriteTime
