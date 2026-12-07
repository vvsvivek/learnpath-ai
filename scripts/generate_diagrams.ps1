Add-Type -AssemblyName System.Drawing

$fontName = "Arial"
$dstDir = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source\Chapters"
$rootDst = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source"

function Draw-Arrow([System.Drawing.Graphics]$g, [System.Drawing.Pen]$pen, [float]$x1, [float]$y1, [float]$x2, [float]$y2) {
    $g.DrawLine($pen, $x1, $y1, $x2, $y2)
    $angle = [Math]::Atan2($y2 - $y1, $x2 - $x1)
    $arrowLength = 12.0
    $arrowAngle = [Math]::PI / 6.0
    $x3 = [float]($x2 - $arrowLength * [Math]::Cos($angle - $arrowAngle))
    $y3 = [float]($y2 - $arrowLength * [Math]::Sin($angle - $arrowAngle))
    $x4 = [float]($x2 - $arrowLength * [Math]::Cos($angle + $arrowAngle))
    $y4 = [float]($y2 - $arrowLength * [Math]::Sin($angle + $arrowAngle))
    $pts = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF($x2, $y2)),
        (New-Object System.Drawing.PointF($x3, $y3)),
        (New-Object System.Drawing.PointF($x4, $y4))
    )
    $brush = New-Object System.Drawing.SolidBrush($pen.Color)
    $g.FillPolygon($brush, $pts)
    $brush.Dispose()
}

function Draw-Actor([System.Drawing.Graphics]$g, [System.Drawing.Pen]$pen, [System.Drawing.Brush]$brush, [float]$x, [float]$y, [string]$name) {
    $g.DrawEllipse($pen, [float]($x - 18), [float]($y - 45), 36.0, 36.0)
    $g.DrawLine($pen, $x, [float]($y - 9), $x, [float]($y + 35))
    $g.DrawLine($pen, [float]($x - 30), [float]($y + 5), [float]($x + 30), [float]($y + 5))
    $g.DrawLine($pen, $x, [float]($y + 35), [float]($x - 22), [float]($y + 75))
    $g.DrawLine($pen, $x, [float]($y + 35), [float]($x + 22), [float]($y + 75))
    $f = New-Object System.Drawing.Font($fontName, 11, [System.Drawing.FontStyle]::Bold)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString($name, $f, $brush, $x, [float]($y + 85), $sf)
    $f.Dispose(); $sf.Dispose()
}

function Draw-UseCase([System.Drawing.Graphics]$g, [System.Drawing.Pen]$pen, [System.Drawing.Brush]$fillBrush, [System.Drawing.Brush]$textBrush, [float]$x, [float]$y, [float]$w, [float]$h, [string]$text) {
    $g.FillEllipse($fillBrush, $x, $y, $w, $h)
    $g.DrawEllipse($pen, $x, $y, $w, $h)
    $f = New-Object System.Drawing.Font($fontName, 9.5, [System.Drawing.FontStyle]::Regular)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $rect = New-Object System.Drawing.RectangleF([float]($x + 5), [float]($y + 5), [float]($w - 10), [float]($h - 10))
    $g.DrawString($text, $f, $textBrush, $rect, $sf)
    $f.Dispose(); $sf.Dispose()
}

function Draw-DecisionDiamond([System.Drawing.Graphics]$g, [System.Drawing.Pen]$p, [System.Drawing.Brush]$fB, [System.Drawing.Brush]$tB, [float]$x, [float]$y, [float]$size, [string]$text) {
    $half = [float]($size / 2.0)
    $pts = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF($x, [float]($y - $half))),
        (New-Object System.Drawing.PointF([float]($x + $half), $y)),
        (New-Object System.Drawing.PointF($x, [float]($y + $half))),
        (New-Object System.Drawing.PointF([float]($x - $half), $y))
    )
    $g.FillPolygon($fB, $pts)
    $g.DrawPolygon($p, $pts)
    $fD = New-Object System.Drawing.Font($fontName, 8, [System.Drawing.FontStyle]::Bold)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $rect = New-Object System.Drawing.RectangleF([float]($x - $half), [float]($y - $half), $size, $size)
    $g.DrawString($text, $fD, $tB, $rect, $sf)
    $fD.Dispose(); $sf.Dispose()
}

function Draw-ActionBox([System.Drawing.Graphics]$g, [System.Drawing.Pen]$p, [System.Drawing.Brush]$fB, [System.Drawing.Brush]$tB, [float]$x, [float]$y, [float]$w, [float]$h, [string]$text) {
    $rect = New-Object System.Drawing.RectangleF($x, $y, $w, $h)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $radius = 12.0
    $path.AddArc($x, $y, $radius, $radius, 180.0, 90.0)
    $path.AddArc([float]($x + $w - $radius), $y, $radius, $radius, 270.0, 90.0)
    $path.AddArc([float]($x + $w - $radius), [float]($y + $h - $radius), $radius, $radius, 0.0, 90.0)
    $path.AddArc($x, [float]($y + $h - $radius), $radius, $radius, 90.0, 90.0)
    $path.CloseFigure()
    $g.FillPath($fB, $path)
    $g.DrawPath($p, $path)
    $path.Dispose()

    $fA = New-Object System.Drawing.Font($fontName, 9.5, [System.Drawing.FontStyle]::Regular)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString($text, $fA, $tB, $rect, $sf)
    $fA.Dispose(); $sf.Dispose()
}

# ==============================================================================
# 1. USE CASE DIAGRAM
# ==============================================================================
Write-Host "Generating Use Case Diagram..."
$w = 1200; $h = 900
$bmp = New-Object System.Drawing.Bitmap($w, $h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.Clear([System.Drawing.Color]::White)

$penBlack = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 2)
$penLine = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(60,60,60), 1.5)
$brushText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Black)
$brushFill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(248, 250, 252))

# System Boundary Box
$g.DrawRectangle($penBlack, 240, 40, 720, 820)
$fTitle = New-Object System.Drawing.Font($fontName, 14, [System.Drawing.FontStyle]::Bold)
$g.DrawString("LearnPath AI - System Boundary", $fTitle, $brushText, 450, 50)
$fTitle.Dispose()

# Actors
Draw-Actor $g $penBlack $brushText 120 280 "Student`n(@vrsec.ac.in)"
Draw-Actor $g $penBlack $brushText 120 620 "Administrator`n(System Host)"
Draw-Actor $g $penBlack $brushText 1080 280 "Faculty`n(@siddhartha.ac.in)"
Draw-Actor $g $penBlack $brushText 1080 620 "Groq LPU Engine`n(AI Inference)"

# Use Cases
$ucList = @(
    @{ X=280.0; Y=90.0;  W=280.0; H=65.0; Text="Register & Authenticate`nvia Institutional OTP" },
    @{ X=600.0; Y=90.0;  W=280.0; H=65.0; Text="Verify Domain & Issue`nRole-Based JWT" },
    @{ X=280.0; Y=190.0; W=280.0; H=65.0; Text="Set Up Academic Profile`n(CGPA, Branch, Year)" },
    @{ X=600.0; Y=190.0; W=280.0; H=65.0; Text="Inspect Macro-Level`nCohort Analytics" },
    @{ X=280.0; Y=290.0; W=280.0; H=65.0; Text="Request Dynamic 4-Phase`nAdaptive Syllabus" },
    @{ X=600.0; Y=290.0; W=280.0; H=65.0; Text="Broadcast Recommended`nCourse to Cohort" },
    @{ X=440.0; Y=390.0; W=320.0; H=70.0; Text="CGPA Threshold Routing Logic`n(<6.0, 6.0-8.0, >8.0)" },
    @{ X=280.0; Y=500.0; W=280.0; H=65.0; Text="Engage with Real-Time`nAI Tutor Chat" },
    @{ X=600.0; Y=500.0; W=280.0; H=65.0; Text="Enforce Token Bucket`nRate Limit (8000 TPM)" },
    @{ X=280.0; Y=610.0; W=280.0; H=65.0; Text="Complete Topics & Verify`n60% Phase Progression Gate" },
    @{ X=600.0; Y=610.0; W=280.0; H=65.0; Text="Execute Prompt Caching &`nContext Injection" },
    @{ X=440.0; Y=720.0; W=320.0; H=65.0; Text="Audit System Logs &`nToken Quotas" }
)

foreach ($uc in $ucList) {
    Draw-UseCase $g $penBlack $brushFill $brushText $uc.X $uc.Y $uc.W $uc.H $uc.Text
}

# Associations (Student)
$g.DrawLine($penLine, 150, 260, 280, 122)
$g.DrawLine($penLine, 150, 280, 280, 222)
$g.DrawLine($penLine, 150, 300, 280, 322)
$g.DrawLine($penLine, 150, 320, 280, 532)
$g.DrawLine($penLine, 150, 340, 280, 642)

# Associations (Faculty)
$g.DrawLine($penLine, 1050, 260, 880, 122)
$g.DrawLine($penLine, 1050, 280, 880, 222)
$g.DrawLine($penLine, 1050, 300, 880, 322)

# Associations (Groq LPU)
$g.DrawLine($penLine, 1050, 600, 880, 532)
$g.DrawLine($penLine, 1050, 620, 880, 642)
$g.DrawLine($penLine, 1050, 580, 760, 425)

# Associations (Admin)
$g.DrawLine($penLine, 150, 620, 440, 752)
$g.DrawLine($penLine, 150, 600, 440, 425)

$bmp.Save("$dstDir\usecase.jpg", [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()
Write-Host "Use Case Diagram generated successfully."

# ==============================================================================
# 2. CLASS DIAGRAM
# ==============================================================================
Write-Host "Generating Class Diagram..."
$w = 1400; $h = 1000
$bmp = New-Object System.Drawing.Bitmap($w, $h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.Clear([System.Drawing.Color]::White)

function Draw-ClassBox([System.Drawing.Graphics]$g, [System.Drawing.Pen]$pen, [System.Drawing.Brush]$fillBrush, [System.Drawing.Brush]$textBrush, [float]$x, [float]$y, [float]$w, [float]$h, [string]$className, [string[]]$attrs, [string[]]$methods) {
    $g.FillRectangle($fillBrush, $x, $y, $w, $h)
    $g.DrawRectangle($pen, $x, $y, $w, $h)
    
    $headerHeight = 35.0
    $g.DrawLine($pen, $x, [float]($y + $headerHeight), [float]($x + $w), [float]($y + $headerHeight))
    $fTitle = New-Object System.Drawing.Font($fontName, 11, [System.Drawing.FontStyle]::Bold)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString($className, $fTitle, $textBrush, (New-Object System.Drawing.RectangleF($x, $y, $w, $headerHeight)), $sf)
    $fTitle.Dispose(); $sf.Dispose()

    $fBody = New-Object System.Drawing.Font("Consolas", 9, [System.Drawing.FontStyle]::Regular)
    $curY = [float]($y + $headerHeight + 6.0)
    foreach ($att in $attrs) {
        $g.DrawString($att, $fBody, $textBrush, [float]($x + 8.0), $curY)
        $curY += 18.0
    }

    $curY += 4.0
    $g.DrawLine($pen, $x, $curY, [float]($x + $w), $curY)
    $curY += 6.0

    foreach ($met in $methods) {
        $g.DrawString($met, $fBody, $textBrush, [float]($x + 8.0), $curY)
        $curY += 18.0
    }
    $fBody.Dispose()
}

$classes = @(
    @{
        X=40.0; Y=40.0; W=280.0; H=180.0; Name="User"
        Attrs=[string[]]@("- Long id", "- String email", "- String passwordHash", "- Role role", "- String department", "- Boolean isVerified")
        Methods=[string[]]@("+ authenticate(): Boolean", "+ validateDomain(): Boolean", "+ getAuthorities(): Collection")
    },
    @{
        X=380.0; Y=40.0; W=300.0; H=210.0; Name="StudentProfile"
        Attrs=[string[]]@("- Long id", "- User user", "- Double cgpa", "- String branch", "- Integer currentYear", "- Integer semester", "- TrackType trackType")
        Methods=[string[]]@("+ determineTrack(cgpa): TrackType", "+ updateAcademicMetrics()", "+ getTargetCohort(): String")
    },
    @{
        X=740.0; Y=40.0; W=290.0; H=180.0; Name="Course"
        Attrs=[string[]]@("- Long id", "- String courseCode", "- String title", "- String department", "- Integer semester", "- String syllabusJson")
        Methods=[string[]]@("+ getPhaseCount(): Integer", "+ parseStructuredPhases()", "+ isApproved(): Boolean")
    },
    @{
        X=1090.0; Y=40.0; W=270.0; H=180.0; Name="FacultyRecommendation"
        Attrs=[string[]]@("- Long id", "- User faculty", "- Course course", "- String department", "- Integer targetYear", "- Integer targetSemester")
        Methods=[string[]]@("+ broadcastToCohort()", "+ getTargetStudentCount()")
    },
    @{
        X=380.0; Y=330.0; W=300.0; H=200.0; Name="LearningPath"
        Attrs=[string[]]@("- Long id", "- StudentProfile student", "- Course course", "- Integer currentPhase", "- Double completionRate", "- LocalDateTime createdAt")
        Methods=[string[]]@("+ advancePhase(): Boolean", "+ calculateMastery(): Double", "+ getActivePhaseDetails()")
    },
    @{
        X=740.0; Y=330.0; W=290.0; H=190.0; Name="SyllabusPhase"
        Attrs=[string[]]@("- Long id", "- Integer phaseNumber", "- String phaseTitle", "- List<String> topics", "- Boolean isUnlocked", "- Boolean isCompleted")
        Methods=[string[]]@("+ unlockNextPhase()", "+ verifyAssessmentGate(score)")
    },
    @{
        X=40.0; Y=620.0; W=300.0; H=220.0; Name="RateLimiterTokenBucket"
        Attrs=[string[]]@("- Integer maxTpmBudget", "- AtomicInteger tokensRemaining", "- Semaphore concurrencyGate", "- Map<String, SlidingWindow> userRpm")
        Methods=[string[]]@("+ tryAcquirePermit(): Boolean", "+ acquireTokens(tokenCount)", "+ computeRetryWindow(): Long", "+ refillTokensPeriodically()")
    },
    @{
        X=400.0; Y=620.0; W=320.0; H=220.0; Name="GroqAiService"
        Attrs=[string[]]@("- String apiKey", "- String activeModel", "- Integer maxInputTokens", "- Integer maxOutputTokens", "- Double temperature")
        Methods=[string[]]@("+ generateAdaptiveSyllabus(ctx)", "+ queryAiTutor(prompt, history)", "+ buildSystemPromptPrefix()", "+ handleRateLimitBackoff()")
    },
    @{
        X=780.0; Y=620.0; W=280.0; H=200.0; Name="AiTutorChatSession"
        Attrs=[string[]]@("- Long id", "- User user", "- Course course", "- List<ChatMessage> history", "- Integer sessionTokens")
        Methods=[string[]]@("+ appendMessage(role, text)", "+ pruneHistoryPreservingContext()", "+ getFormattedPrompt()")
    }
)

foreach ($c in $classes) {
    Draw-ClassBox $g $penBlack $brushFill $brushText $c.X $c.Y $c.W $c.H $c.Name $c.Attrs $c.Methods
}

Draw-Arrow $g $penLine 320 120 380 120
Draw-Arrow $g $penLine 530 250 530 330
Draw-Arrow $g $penLine 740 130 680 130
Draw-Arrow $g $penLine 740 180 680 350
Draw-Arrow $g $penLine 1030 120 1090 120
Draw-Arrow $g $penLine 680 420 740 420
Draw-Arrow $g $penLine 400 720 340 720
Draw-Arrow $g $penLine 720 720 780 720
Draw-Arrow $g $penLine 450 530 250 620

$bmp.Save("$dstDir\class.jpg", [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()
Write-Host "Class Diagram generated successfully."

# ==============================================================================
# 5. ACTIVITY DIAGRAM (Regenerate with correct diamond)
# ==============================================================================
Write-Host "Regenerating Activity Diagram..."
$w = 1200; $h = 950
$bmp = New-Object System.Drawing.Bitmap($w, $h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.Clear([System.Drawing.Color]::White)

$laneW = 400.0
$g.DrawLine($penBlack, $laneW, 40.0, $laneW, 900.0)
$g.DrawLine($penBlack, [float]($laneW * 2.0), 40.0, [float]($laneW * 2.0), 900.0)
$fLane = New-Object System.Drawing.Font($fontName, 12, [System.Drawing.FontStyle]::Bold)
$g.DrawString("Student Client (React Native)", $fLane, $brushText, 80, 50)
$g.DrawString("Backend Gateway & RateLimiter", $fLane, $brushText, 470, 50)
$g.DrawString("Groq LPU AI & Database Engine", $fLane, $brushText, 860, 50)
$fLane.Dispose()

$brushSolidBlack = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Black)
$fT = New-Object System.Drawing.Font($fontName, 8.5, [System.Drawing.FontStyle]::Italic)

$g.FillEllipse($brushSolidBlack, 185, 90, 26, 26)
Draw-Arrow $g $penBlack 198 116 198 150
Draw-ActionBox $g $penBlack $brushFill $brushText 80 150 240 50 "Input Subject Name &`nTap 'Generate AI Syllabus'"

Draw-Arrow $g $penBlack 320 175 480 175
Draw-ActionBox $g $penBlack $brushFill $brushText 480 150 240 50 "Validate JWT Domain Token`n(@vrsec.ac.in)"

Draw-Arrow $g $penBlack 600 200 600 250
Draw-DecisionDiamond $g $penBlack $brushFill $brushText 600 290 80 "Sliding RPM`n< 5?"

Draw-Arrow $g $penBlack 560 290 280 290
Draw-ActionBox $g $penBlack $brushFill $brushText 80 265 200 50 "Display Rate Limit Alert`n(Wait 30s Retry Window)"
$g.DrawString("[RPM >= 5]", $fT, $brushText, 380, 272)

Draw-Arrow $g $penBlack 600 330 600 380
$g.DrawString("[RPM < 5]", $fT, $brushText, 610, 345)
Draw-DecisionDiamond $g $penBlack $brushFill $brushText 600 420 80 "Groq TPM`n>= 1500?"

Draw-Arrow $g $penBlack 640 420 730 420
Draw-ActionBox $g $penBlack $brushFill $brushText 730 395 140 50 "Wait Backoff`nwith Jitter"
Draw-Arrow $g $penBlack 800 395 600 380
$g.DrawString("[Exhausted]", $fT, $brushText, 650, 402)

Draw-Arrow $g $penBlack 600 460 600 520
$g.DrawString("[Permitted]", $fT, $brushText, 610, 480)
Draw-ActionBox $g $penBlack $brushFill $brushText 470 520 260 50 "Fetch Student CGPA & Inject`nTrack Modifiers into Prompt"

Draw-Arrow $g $penBlack 730 545 880 545
Draw-ActionBox $g $penBlack $brushFill $brushText 880 520 240 50 "Execute Groq LPU Inference`n(openai/gpt-oss-120b)"

Draw-Arrow $g $penBlack 1000 570 1000 630
Draw-ActionBox $g $penBlack $brushFill $brushText 880 630 240 50 "Parse & Validate Structured`n4-Phase JSON Response"

Draw-Arrow $g $penBlack 1000 680 1000 740
Draw-ActionBox $g $penBlack $brushFill $brushText 880 740 240 50 "Persist Learning Path &`nPhases in PostgreSQL"

Draw-Arrow $g $penBlack 880 765 600 765
Draw-ActionBox $g $penBlack $brushFill $brushText 480 740 240 50 "Return HTTP 200 OK with`nComplete Syllabus Payload"

Draw-Arrow $g $penBlack 480 765 280 765
Draw-ActionBox $g $penBlack $brushFill $brushText 80 740 200 50 "Dynamically Map & Render`nSyllabus Phase Cards"

Draw-Arrow $g $penBlack 180 790 180 840
$g.DrawEllipse($penBlack, 165, 840, 30, 30)
$g.FillEllipse($brushSolidBlack, 170, 845, 20, 20)

$bmp.Save("$dstDir\activity.jpg", [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()
Write-Host "Activity Diagram regenerated successfully."

# ==============================================================================
# 10. MODULE FLOWCHARTS (Regenerate with correct diamond)
# ==============================================================================
Write-Host "Regenerating Module Flowcharts..."
$fArch = New-Object System.Drawing.Font($fontName, 12, [System.Drawing.FontStyle]::Bold)
$sfArch = New-Object System.Drawing.StringFormat
$sfArch.Alignment = [System.Drawing.StringAlignment]::Center

# Module 1
$bmp = New-Object System.Drawing.Bitmap(800, 800)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::White)
$g.DrawString("Module 1: Dual-Interface Data Routing", $fArch, $brushText, 400, 30, $sfArch)

$g.FillEllipse($brushSolidBlack, 385, 70, 30, 30)
Draw-Arrow $g $penBlack 400 100 400 130
Draw-ActionBox $g $penBlack $brushFill $brushText 260 130 280 45 "User Submits Email & Credentials"
Draw-Arrow $g $penBlack 400 175 400 210
Draw-DecisionDiamond $g $penBlack $brushFill $brushText 400 250 80 "Email Domain?"

Draw-Arrow $g $penBlack 360 250 180 250
Draw-Arrow $g $penBlack 180 250 180 320
$g.DrawString("@vrsec.ac.in", $fT, $brushText, 250, 230)
Draw-ActionBox $g $penBlack $brushFill $brushText 70 320 220 50 "Assign Role: ROLE_STUDENT`nIssue Student JWT"
Draw-Arrow $g $penBlack 180 370 180 430
Draw-ActionBox $g $penBlack $brushFill $brushText 70 430 220 50 "Query Student Academic Profile`n(CGPA, Branch, Year)"
Draw-Arrow $g $penBlack 180 480 180 540
Draw-ActionBox $g $penBlack $brushFill $brushText 70 540 220 50 "Route to Student Portal UI`n(Personalized Paths Only)"

Draw-Arrow $g $penBlack 440 250 620 250
Draw-Arrow $g $penBlack 620 250 620 320
$g.DrawString("@siddhartha.ac.in", $fT, $brushText, 490, 230)
Draw-ActionBox $g $penBlack $brushFill $brushText 510 320 220 50 "Assign Role: ROLE_FACULTY`nIssue Faculty JWT"
Draw-Arrow $g $penBlack 620 370 620 430
Draw-ActionBox $g $penBlack $brushFill $brushText 510 430 220 50 "Query Departmental Cohorts`n(Aggregated Grade Distributions)"
Draw-Arrow $g $penBlack 620 480 620 540
Draw-ActionBox $g $penBlack $brushFill $brushText 510 540 220 50 "Route to Faculty Analytics UI`n(Macro Cohort View & Broadcast)"

Draw-Arrow $g $penBlack 180 590 380 670
Draw-Arrow $g $penBlack 620 590 420 670
$g.DrawEllipse($penBlack, 385, 670, 30, 30)
$g.FillEllipse($brushSolidBlack, 390, 675, 20, 20)

$bmp.Save("$dstDir\Module1.jpg", [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()

# Module 2
$bmp = New-Object System.Drawing.Bitmap(800, 850)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::White)
$g.DrawString("Module 2: Adaptive Syllabus Generation Engine", $fArch, $brushText, 400, 30, $sfArch)

$g.FillEllipse($brushSolidBlack, 385, 70, 30, 30)
Draw-Arrow $g $penBlack 400 100 400 130
Draw-ActionBox $g $penBlack $brushFill $brushText 250 130 300 45 "Receive Course Request (Course, StudentID)"
Draw-Arrow $g $penBlack 400 175 400 210
Draw-ActionBox $g $penBlack $brushFill $brushText 250 210 300 45 "Fetch Student CGPA from Database"
Draw-Arrow $g $penBlack 400 255 400 290
Draw-DecisionDiamond $g $penBlack $brushFill $brushText 400 330 80 "CGPA Threshold?"

Draw-Arrow $g $penBlack 360 330 160 330
Draw-Arrow $g $penBlack 160 330 160 400
$g.DrawString("CGPA < 6.0", $fT, $brushText, 220, 310)
Draw-ActionBox $g $penBlack $brushFill $brushText 50 400 220 55 "Inject Remedial Modifiers:`nFoundational Review & Pace"

Draw-Arrow $g $penBlack 400 370 400 400
$g.DrawString("6.0 <= CGPA <= 8.0", $fT, $brushText, 410, 375)
Draw-ActionBox $g $penBlack $brushFill $brushText 290 400 220 55 "Inject Standard Modifiers:`nCore Competencies & Lab"

Draw-Arrow $g $penBlack 440 330 640 330
Draw-Arrow $g $penBlack 640 330 640 400
$g.DrawString("CGPA > 8.0", $fT, $brushText, 510, 310)
Draw-ActionBox $g $penBlack $brushFill $brushText 530 400 220 55 "Inject Honors Modifiers:`nSystem Optimization & Research"

Draw-Arrow $g $penBlack 160 455 380 520
Draw-Arrow $g $penBlack 400 455 400 520
Draw-Arrow $g $penBlack 640 455 420 520
Draw-ActionBox $g $penBlack $brushFill $brushText 240 520 320 50 "Send Injected Prompt to Groq LPU API`n(Model: openai/gpt-oss-120b)"
Draw-Arrow $g $penBlack 400 570 400 610
Draw-ActionBox $g $penBlack $brushFill $brushText 240 610 320 50 "Parse Output into 4-Phase Structured JSON`n(Phases 1-4 with Passing Gates)"
Draw-Arrow $g $penBlack 400 660 400 700
Draw-ActionBox $g $penBlack $brushFill $brushText 240 700 320 45 "Persist Syllabus to Database & Return HTTP 200"
Draw-Arrow $g $penBlack 400 745 400 780
$g.DrawEllipse($penBlack, 385, 780, 30, 30)
$g.FillEllipse($brushSolidBlack, 390, 785, 20, 20)

$bmp.Save("$dstDir\Module2.jpg", [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()

# Module 3
$bmp = New-Object System.Drawing.Bitmap(800, 800)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::White)
$g.DrawString("Module 3: Cross-Platform Dynamic Rendering Engine", $fArch, $brushText, 400, 30, $sfArch)

$g.FillEllipse($brushSolidBlack, 385, 70, 30, 30)
Draw-Arrow $g $penBlack 400 100 400 130
Draw-ActionBox $g $penBlack $brushFill $brushText 250 130 300 45 "Receive 4-Phase Syllabus JSON via REST API"
Draw-Arrow $g $penBlack 400 175 400 210
Draw-ActionBox $g $penBlack $brushFill $brushText 250 210 300 45 "Parse Nested Structure: Phases -> Topics -> Resources"
Draw-Arrow $g $penBlack 400 255 400 290
Draw-ActionBox $g $penBlack $brushFill $brushText 250 290 300 45 "Iterate Phase Array & Evaluate Unlock Condition"
Draw-Arrow $g $penBlack 400 335 400 370
Draw-DecisionDiamond $g $penBlack $brushFill $brushText 400 410 80 "Previous Phase`nPassed >= 60%?"

Draw-Arrow $g $penBlack 360 410 180 410
Draw-Arrow $g $penBlack 180 410 180 480
$g.DrawString("No (< 60%)", $fT, $brushText, 240, 390)
Draw-ActionBox $g $penBlack $brushFill $brushText 70 480 220 50 "Render Grayed-Out Card`nStatus: 'Locked (Complete Prereq)'"

Draw-Arrow $g $penBlack 440 410 620 410
Draw-Arrow $g $penBlack 620 410 620 480
$g.DrawString("Yes (Phase 1 or >= 60%)", $fT, $brushText, 460, 390)
Draw-ActionBox $g $penBlack $brushFill $brushText 510 480 220 50 "Render Interactive Blue Card`nStatus: 'Active / View Topics'"

Draw-Arrow $g $penBlack 180 530 380 600
Draw-Arrow $g $penBlack 620 530 420 600
Draw-ActionBox $g $penBlack $brushFill $brushText 240 600 320 45 "Mount Components into Scrollable FlatList Container"
Draw-Arrow $g $penBlack 400 645 400 685
Draw-ActionBox $g $penBlack $brushFill $brushText 240 685 320 45 "Attach AI Tutor Contextual Drawer to Active Phase"
Draw-Arrow $g $penBlack 400 730 400 765
$g.DrawEllipse($penBlack, 385, 765, 30, 30)
$g.FillEllipse($brushSolidBlack, 390, 770, 20, 20)

$bmp.Save("$dstDir\Module3.jpg", [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()
Write-Host "All Diagrams and Modules successfully regenerated!"
