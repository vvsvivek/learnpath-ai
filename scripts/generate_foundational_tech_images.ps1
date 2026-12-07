Add-Type -AssemblyName System.Drawing

$fontName = "Arial"
$dstDir = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source\Chapters\Epics_screenshots"

function Draw-TechCard([string]$techName, [string]$subtitle, [string[]]$bulletPoints, [System.Drawing.Color]$brandColor, [string]$outFile) {
    $w = 600; $h = 450
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::White)

    $penBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 2)
    $brushHeader = New-Object System.Drawing.SolidBrush($brandColor)
    $brushWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $brushText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 30, 30))
    $brushCardFill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(250, 252, 255))

    # Outer border
    $g.FillRectangle($brushCardFill, 15, 15, 570, 420)
    $g.DrawRectangle($penBorder, 15, 15, 570, 420)

    # Top brand bar
    $g.FillRectangle($brushHeader, 15, 15, 570, 90)
    $g.DrawRectangle($penBorder, 15, 15, 570, 90)

    # Title & Subtitle
    $fTitle = New-Object System.Drawing.Font($fontName, 18, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($techName, $fTitle, $brushWhite, 35, 25)
    $fTitle.Dispose()

    $fSub = New-Object System.Drawing.Font($fontName, 11, [System.Drawing.FontStyle]::Regular)
    $g.DrawString($subtitle, $fSub, $brushWhite, 37, 60)
    $fSub.Dispose()

    # Bullet points
    $fPoint = New-Object System.Drawing.Font($fontName, 11, [System.Drawing.FontStyle]::Regular)
    $curY = 135
    foreach ($pt in $bulletPoints) {
        # Bullet dot
        $g.FillEllipse($brushHeader, 40, $curY + 6, 10, 10)
        $rectPt = New-Object System.Drawing.RectangleF(60, $curY, 500, 60)
        $g.DrawString($pt, $fPoint, $brushText, $rectPt)
        $curY += 65
    }
    $fPoint.Dispose()

    $bmp.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    $g.Dispose(); $bmp.Dispose()
    Write-Host "Saved: $outFile"
}

# Tech 1: React Native
Draw-TechCard "React Native Framework" "Cross-Platform Mobile Client Architecture" @(
    "Component-Driven UI: Declarative rendering of nested syllabus trees and interactive cards.",
    "Cross-Platform Native Runtime: Compiles to native Android UI threads with high FPS performance.",
    "State Management: Modular React Context for JWT auth, theme states, and real-time query budgets.",
    "Secure Storage: Encrypted local storage for offline profile caching and tokens."
) ([System.Drawing.Color]::FromArgb(10, 100, 180)) "$dstDir\Picture1.jpg"

# Tech 2: Java Spring Boot 3
Draw-TechCard "Java Spring Boot 3 Framework" "Enterprise REST Microservice & Middleware" @(
    "Robust REST API Ecosystem: Scalable endpoints handling student routing and cohort analytics.",
    "Spring Security Filter Chain: Stateless JWT bearer validation and domain verification.",
    "Concurrency & Rate Governance: Custom TokenBucket rate limiter and Semaphore concurrency.",
    "JPA & HikariCP: High-efficiency ORM relational data mapping and automated connection pooling."
) ([System.Drawing.Color]::FromArgb(40, 140, 40)) "$dstDir\Picture2.jpg"

# Tech 3: PostgreSQL Database
Draw-TechCard "PostgreSQL Relational DB" "High-Reliability Enterprise Academic Store" @(
    "ACID Compliant Architecture: Guarantees transactional consistency for grades and course paths.",
    "Relational Schema Design: Strict foreign-key isolation for students, cohorts, and curricula.",
    "Supabase Managed Cloud: Scalable connection pooling via PgBouncer and automated snapshots.",
    "Security & Encryption: TLS encrypted database links and role-based row-level permissions."
) ([System.Drawing.Color]::FromArgb(51, 103, 145)) "$dstDir\Picture3.jpg"

# Tech 4: Groq LPU Inference Engine
Draw-TechCard "Groq LPU AI Accelerator" "Tensor Streaming Processor (TSP) Cloud" @(
    "Deterministic Ultra-Fast Inference: Sustained generation rates up to 500+ tokens/sec.",
    "Model: openai/gpt-oss-120b: State-of-the-art open-weights reasoning for STEM education.",
    "Rate Limiting & Dynamic Retry: Controlled 8000 TPM budget with exponential backoff and jitter.",
    "Prompt Prefix Caching: Sub-second response times for multi-turn tutoring and syllabus generation."
) ([System.Drawing.Color]::FromArgb(200, 60, 20)) "$dstDir\Picture4.jpg"

Write-Host "Foundational Technology Cards generated successfully!"
