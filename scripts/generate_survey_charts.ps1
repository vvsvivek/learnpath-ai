Add-Type -AssemblyName System.Drawing

$fontName = "Arial"
$dstDir = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source\Chapters\Epics_screenshots"

function Draw-SurveyBarChart([string]$title, [string[]]$labels, [float[]]$values, [string]$outFile) {
    $w = 900; $h = 500
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::White)

    $penAxis = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 2)
    $penGrid = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 220, 220), 1)
    $brushBar = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(66, 133, 244)) # Google Blue
    $brushText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 30, 30))

    # Title
    $fTitle = New-Object System.Drawing.Font($fontName, 13, [System.Drawing.FontStyle]::Bold)
    $sfTitle = New-Object System.Drawing.StringFormat
    $sfTitle.Alignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString($title, $fTitle, $brushText, ($w / 2), 25, $sfTitle)
    $fTitle.Dispose(); $sfTitle.Dispose()

    # Axes
    $originX = 140.0; $originY = 410.0; $chartW = 700.0; $chartH = 320.0
    $g.DrawLine($penAxis, $originX, 70.0, $originX, $originY)
    $g.DrawLine($penAxis, $originX, $originY, [float]($originX + $chartW), $originY)

    # Gridlines and Y-labels
    $fAxis = New-Object System.Drawing.Font($fontName, 9.5, [System.Drawing.FontStyle]::Regular)
    $sfRight = New-Object System.Drawing.StringFormat
    $sfRight.Alignment = [System.Drawing.StringAlignment]::Far
    for ($i = 0; $i -le 5; $i++) {
        $pct = $i * 20.0
        $y = [float]($originY - ($pct / 100.0) * $chartH)
        $g.DrawLine($penGrid, $originX, $y, [float]($originX + $chartW), $y)
        $g.DrawString("$([int]$pct)%", $fAxis, $brushText, [float]($originX - 10), [float]($y - 8), $sfRight)
    }

    # Bars
    $barCount = $labels.Length
    $slotW = [float]($chartW / $barCount)
    $barW = [float]($slotW * 0.55)
    $fVal = New-Object System.Drawing.Font($fontName, 10, [System.Drawing.FontStyle]::Bold)
    $sfCenter = New-Object System.Drawing.StringFormat
    $sfCenter.Alignment = [System.Drawing.StringAlignment]::Center

    for ($i = 0; $i -lt $barCount; $i++) {
        $val = $values[$i]
        $barH = [float](($val / 100.0) * $chartH)
        $x = [float]($originX + ($i * $slotW) + (($slotW - $barW) / 2))
        $y = [float]($originY - $barH)

        $g.FillRectangle($brushBar, $x, $y, $barW, $barH)
        $g.DrawRectangle($penAxis, $x, $y, $barW, $barH)

        # Value text on top
        $g.DrawString("$val%", $fVal, $brushText, [float]($x + ($barW / 2)), [float]($y - 20), $sfCenter)

        # Label below
        $rectLabel = New-Object System.Drawing.RectangleF([float]($originX + ($i * $slotW)), [float]($originY + 10), $slotW, 60.0)
        $g.DrawString($labels[$i], $fAxis, $brushText, $rectLabel, $sfCenter)
    }

    $bmp.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
    Write-Host "Saved: $outFile"
}

# Chart 1: Pacing challenges
Draw-SurveyBarChart "Student Difficulty with Static 'One-Size-Fits-All' Curricula" @(
    "Severely Overwhelmed`n(Falling Behind)", "Moderately Paced`n(Desire Adaptation)", "Under-Challenged`n(Need Honors Track)", "Completely Satisfied`n(No Change Needed)"
) @(48.5, 36.2, 12.1, 3.2) "$dstDir\Picture7.png"

# Chart 2: Faculty workload identifying at-risk
Draw-SurveyBarChart "Faculty Effort Required to Detect At-Risk Students Before Exams" @(
    "Extremely Labor-Intensive`n(>10 hrs/week)", "Moderate Effort`n(4-8 hrs/week)", "Low Effort`n(Periodic Checks)", "Automated / Seamless`n(Existing LMS)"
) @(54.0, 31.5, 11.2, 3.3) "$dstDir\Picture8.png"

# Chart 3: Preference for dynamic syllabus
Draw-SurveyBarChart "Student Preference for Dynamic 4-Phase Syllabi vs Static PDFs" @(
    "Strongly Prefer Dynamic`n4-Phase Syllabus", "Prefer Adaptive`nwith Guidelines", "Indifferent / Neutral`n(Either Mode)", "Prefer Static`nSyllabus PDFs"
) @(68.4, 21.6, 7.5, 2.5) "$dstDir\Picture9.png"

# Chart 4: Demand for AI Tutor
Draw-SurveyBarChart "Student & Faculty Demand for Course-Integrated AI Tutoring" @(
    "Essential Daily Tool`n(Immediate Debug/Q&A)", "Valuable for Prep`n(Exam Reviews)", "Occasional Use`n(Doubt Clarification)", "Not Useful /`nPrefer Manual"
) @(62.8, 24.3, 9.8, 3.1) "$dstDir\Picture10.png"

Write-Host "All Survey Charts generated successfully!"
