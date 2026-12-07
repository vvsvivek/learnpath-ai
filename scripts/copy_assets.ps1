$src = "D:\PROJECTS\AI-Learning-Platform\extracted_presentation\ppt\media"
$dst = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source\Chapters\Epics_screenshots"

Copy-Item -Path "$src\image13.png" -Destination "$dst\student_register.png" -Force
Copy-Item -Path "$src\image14.png" -Destination "$dst\student_setup.png" -Force
Copy-Item -Path "$src\image15.png" -Destination "$dst\student_home.png" -Force
Copy-Item -Path "$src\image16.png" -Destination "$dst\student_syllabus.png" -Force
Copy-Item -Path "$src\image17.png" -Destination "$dst\faculty_register.png" -Force
Copy-Item -Path "$src\image18.png" -Destination "$dst\faculty_cohorts.png" -Force
Copy-Item -Path "$src\image19.png" -Destination "$dst\faculty_analytics.png" -Force
Copy-Item -Path "$src\image20.png" -Destination "$dst\faculty_recommend.png" -Force

# Also copy logos
$imgDst = "D:\PROJECTS\AI-Learning-Platform\EPICS-Report-Source\Chapters\Images"
Copy-Item -Path "$src\image2.jpeg" -Destination "$imgDst\cse_logo.jpeg" -Force
Copy-Item -Path "$src\image3.png" -Destination "$imgDst\sahe_logo.png" -Force

Get-ChildItem -Path $dst | Select-Object Name, Length
