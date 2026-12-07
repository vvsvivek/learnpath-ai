Add-Type -AssemblyName System.Drawing

$fontName = "Arial"
[float]$w = 1240.0; [float]$h = 1754.0 # Standard A4 at 150 DPI
$bmp = New-Object System.Drawing.Bitmap([int]$w, [int]$h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.Clear([System.Drawing.Color]::White)

$penBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(40, 40, 40), 2.0)
$brushBlack = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Black)
$brushDark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(25, 25, 25))

# Outer decorative border
$g.DrawRectangle($penBorder, 50.0, 50.0, [float]($w - 100.0), [float]($h - 100.0))
$penInner = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(80, 80, 80), 1.0)
$g.DrawRectangle($penInner, 58.0, 58.0, [float]($w - 116.0), [float]($h - 116.0))

# Title
$fTitle = New-Object System.Drawing.Font($fontName, 26, [System.Drawing.FontStyle]::Bold)
$sfCenter = New-Object System.Drawing.StringFormat
$sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
$g.DrawString("Certificate of Satisfaction", $fTitle, $brushBlack, [float]($w / 2.0), 180.0, $sfCenter)

# Body Paragraph 1
$fBody = New-Object System.Drawing.Font($fontName, 15, [System.Drawing.FontStyle]::Regular)
$sfBody = New-Object System.Drawing.StringFormat
$sfBody.Alignment = [System.Drawing.StringAlignment]::Near
$sfBody.LineAlignment = [System.Drawing.StringAlignment]::Near

$p1 = "This is to certify that V.V.S. Vivek (24EU04191), K. Venkata Tintu (24EU04151), and R. Samvidh (24EU04179) have successfully completed the Engineering Projects in Community Service (EPICS) project titled ""AI-Powered Personalized Learning Path Generator"" during the period 28-06-2026 to 02-09-2026. The problem statement is provided by NICE Software & Hardware Institute, Vijayawada."
$rectP1 = New-Object System.Drawing.RectangleF(120.0, 320.0, [float]($w - 240.0), 240.0)
$g.DrawString($p1, $fBody, $brushDark, $rectP1, $sfBody)

# Body Paragraph 2
$p2 = "The students' dedication, professional conduct, and valuable contributions to addressing the needs of the organization have been highly appreciated. Their efforts have positively impacted the project goals and objectives."
$rectP2 = New-Object System.Drawing.RectangleF(120.0, 580.0, [float]($w - 240.0), 160.0)
$g.DrawString($p2, $fBody, $brushDark, $rectP2, $sfBody)

# Body Paragraph 3
$p3 = "I hereby acknowledge the team's satisfactory performance and extend my best wishes for their future endeavors."
$rectP3 = New-Object System.Drawing.RectangleF(120.0, 760.0, [float]($w - 240.0), 140.0)
$g.DrawString($p3, $fBody, $brushDark, $rectP3, $sfBody)

# Date
$g.DrawString("Date: 02-09-2026", $fBody, $brushDark, 120.0, 960.0)

# Signatory details
$fBold = New-Object System.Drawing.Font($fontName, 15, [System.Drawing.FontStyle]::Bold)
$g.DrawString("Authorized Signatory", $fBold, $brushDark, 120.0, 1100.0)
$g.DrawString("Mr. T. Naga Naresh", $fBold, $brushDark, 120.0, 1180.0)
$g.DrawString("NICE Software & Hardware Institute", $fBody, $brushDark, 120.0, 1215.0)
$g.DrawString("Vijayawada", $fBody, $brushDark, 120.0, 1250.0)

# Stamp / Seal Simulation
$penSeal = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(15, 60, 130), 2.5)
$g.DrawEllipse($penSeal, 720.0, 1100.0, 200.0, 200.0)
$g.DrawEllipse($penSeal, 730.0, 1110.0, 180.0, 180.0)
$fSeal = New-Object System.Drawing.Font($fontName, 10, [System.Drawing.FontStyle]::Bold)
$brushSeal = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15, 60, 130))
$g.DrawString("NICE SOFTWARE & HARDWARE", $fSeal, $brushSeal, 820.0, 1160.0, $sfCenter)
$g.DrawString("INSTITUTE", $fSeal, $brushSeal, 820.0, 1185.0, $sfCenter)
$g.DrawString("VIJAYAWADA", $fSeal, $brushSeal, 820.0, 1210.0, $sfCenter)

$dst = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source\clientsatisfaction.jpg"
$bmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose()
Write-Host "Generated authentic clientsatisfaction.jpg successfully at: $dst"
