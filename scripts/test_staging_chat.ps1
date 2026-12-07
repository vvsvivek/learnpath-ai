$body = @{ email = "staging.student1@vrsec.ac.in"; password = "StagingPass123!" } | ConvertTo-Json
$auth = Invoke-RestMethod -Uri "http://localhost:5001/api/auth/login" -Method POST -Body $body -ContentType "application/json"
$token = $auth.token
Write-Host "Auth successful. Token acquired."

$headers = @{ Authorization = "Bearer $token"; "Content-Type" = "application/json" }
$sess = Invoke-RestMethod -Uri "http://localhost:5001/v2/chat/new?contextType=STUDENT" -Method POST -Headers $headers
$sessId = $sess.id
Write-Host "Session created: $sessId"

$sendBody = @{ sessionId = $sessId; message = "What is the capital of Japan?" } | ConvertTo-Json
Write-Host "Sending chat message..."
try {
    $chatRes = Invoke-RestMethod -Uri "http://localhost:5001/v2/chat/send" -Method POST -Headers $headers -Body $sendBody -TimeoutSec 30
    Write-Host "Chat Response:"
    $chatRes | ConvertTo-Json -Depth 5
} catch {
    Write-Host "Chat request failed: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $stream = $_.Exception.Response.GetResponseStream()
        if ($stream) {
            $reader = New-Object System.IO.StreamReader($stream)
            Write-Host "Error Body: $($reader.ReadToEnd())"
        }
    }
}
