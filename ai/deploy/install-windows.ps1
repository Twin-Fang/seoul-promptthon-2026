# (see issue 35)
$ErrorActionPreference = "Stop"
$root = "C:\AI\seoulit-timeline"
$zip = "C:\AI\seoulit-ai.zip"
$serviceName = "seoulit-timeline"
$port = 5200
New-Item -ItemType Directory -Force -Path $root | Out-Null

# (see issue 35)
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
    Write-Host "[INFO] installing ffmpeg via chocolatey"
    choco install ffmpeg -y --no-progress | Out-Host
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
}
Write-Host ("[INFO] ffmpeg: " + (Get-Command ffmpeg).Source)

# (see issue 35)
if (Test-Path "$root\app") { Remove-Item -Recurse -Force "$root\app" }
Expand-Archive -Path $zip -DestinationPath $root -Force
Remove-Item $zip -Force

# (see issue 35)
$python = "C:\Users\chan4\AppData\Local\Programs\Python\Python313\python.exe"
if (-not (Test-Path "$root\venv\Scripts\python.exe")) { & $python -m venv "$root\venv" }
& "$root\venv\Scripts\python.exe" -m pip install --quiet --upgrade pip
& "$root\venv\Scripts\python.exe" -m pip install --quiet "fastapi>=0.115" "uvicorn>=0.30" "yt-dlp>=2025.1.1" "faster-whisper>=1.1" "av<17" "pillow>=10" "imagehash>=4.3"

# (see issue 35)
$keyFile = "$root\api-key.txt"
if (-not (Test-Path $keyFile)) {
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    [Convert]::ToBase64String($bytes).Replace("+","-").Replace("/","_").TrimEnd("=") | Set-Content -NoNewline $keyFile
    icacls $keyFile /inheritance:r /grant:r "$($env:USERNAME):F" "SYSTEM:F" "Administrators:F" | Out-Null
}
$apiKey = (Get-Content $keyFile -Raw).Trim()

# (see issue 35)
$nssm = "C:\ProgramData\chocolatey\bin\nssm.exe"
if (-not (Get-Service -Name $serviceName -ErrorAction SilentlyContinue)) {
    & $nssm install $serviceName "$root\venv\Scripts\python.exe" "-m uvicorn app.server:app --host 127.0.0.1 --port $port" | Out-Null
}
& $nssm set $serviceName AppDirectory $root | Out-Null
& $nssm set $serviceName AppEnvironmentExtra "TIMELINE_API_KEY=$apiKey" "WHISPER_MODEL=small" "WHISPER_DEVICE=cpu" "WHISPER_COMPUTE_TYPE=int8" | Out-Null
& $nssm set $serviceName AppStdout "$root\service.log" | Out-Null
& $nssm set $serviceName AppStderr "$root\service.log" | Out-Null
& $nssm set $serviceName AppRotateFiles 1 | Out-Null
& $nssm set $serviceName Start SERVICE_AUTO_START | Out-Null
& $nssm restart $serviceName | Out-Null
Start-Sleep -Seconds 6
Write-Host ("[INFO] health: " + (Invoke-RestMethod "http://127.0.0.1:$port/health" | ConvertTo-Json -Compress))
