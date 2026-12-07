$headers = @{
    "Content-Type" = "application/json"
    "Accept" = "application/json"
}

$body = @{
    email = "vijayasaivivek@gmail.com"
    role = "STUDENT"
    mode = "LOGIN"
} | ConvertTo-Json

Write-Host "Target URL: https://ai-learning-backend-ztk7.onrender.com/api/auth/send-otp"
Write-Host "HTTP Method: POST"
Write-Host "Request Headers: Content-Type: application/json, Accept: application/json"
Write-Host "Request Body: $body"
Write-Host "`nSending request..."

try {
    $response = Invoke-WebRequest -Uri "https://ai-learning-backend-ztk7.onrender.com/api/auth/send-otp" -Method Post -Headers $headers -Body $body -UseBasicParsing
    Write-Host "`nHTTP Status Code: $($response.StatusCode)"
    Write-Host "Response Body: $($response.Content)"
} catch {
    Write-Host "`nRequest Exception: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $respBody = $reader.ReadToEnd()
        Write-Host "HTTP Status: $($_.Exception.Response.StatusCode.value__)"
        Write-Host "Response Body: $respBody"
    }
}
