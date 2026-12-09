# seoulit install/update on the AI server: C:\AI\seoulit, NSSM service "seoulit", 127.0.0.1:5200
# Public access is nginx /seoulit/ with the shared AI server X-API-Key (no per-service key)
# NOTE: ASCII only in this file (Windows PowerShell 5.1 breaks UTF-8 Korean and merges lines)
$ErrorActionPreference = "Stop"
$root = "C:\AI\seoulit"
$zip = "C:\AI\seoulit-ai.zip"
$serviceName = "seoulit"
$oldServiceName = "seoulit-timeline"
$oldRoot = "C:\AI\seoulit-timeline"
$port = 5200
$nssm = "C:\ProgramData\chocolatey\bin\nssm.exe"
$python = (Get-ChildItem "C:\Users\*\AppData\Local\Programs\Python\Python313\python.exe" | Select-Object -First 1).FullName
New-Item -ItemType Directory -Force -Path $root | Out-Null

# ffmpeg (frame extraction, video merge)
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
    choco install ffmpeg -y --no-progress | Out-Host
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
}

# stop services that hold the folders (new and legacy name)
foreach ($name in @($serviceName, $oldServiceName)) {
    if (Get-Service -Name $name -ErrorAction SilentlyContinue) { & $nssm stop $name | Out-Null }
}

# replace app code only (venv is kept)
if (Test-Path "$root\app") { Remove-Item -Recurse -Force "$root\app" }
Expand-Archive -Path $zip -DestinationPath $root -Force
Remove-Item $zip -Force

# virtualenv + dependencies
if (-not (Test-Path "$root\venv\Scripts\python.exe")) { & $python -m venv "$root\venv" }
& "$root\venv\Scripts\python.exe" -m pip install --quiet --upgrade pip
& "$root\venv\Scripts\python.exe" -m pip install --quiet "fastapi>=0.115" "uvicorn>=0.30" "yt-dlp>=2025.1.1" "faster-whisper>=1.1" "av<17" "pillow>=10" "imagehash>=4.3"

# NSSM service (create once, then always re-apply settings)
if (-not (Get-Service -Name $serviceName -ErrorAction SilentlyContinue)) {
    & $nssm install $serviceName "$root\venv\Scripts\python.exe" "-m uvicorn app.server:app --host 127.0.0.1 --port $port" | Out-Null
}
& $nssm set $serviceName Application "$root\venv\Scripts\python.exe" | Out-Null
& $nssm set $serviceName AppParameters "-m uvicorn app.server:app --host 127.0.0.1 --port $port" | Out-Null
& $nssm set $serviceName AppDirectory $root | Out-Null
& $nssm set $serviceName AppEnvironmentExtra "WHISPER_MODEL=small" "WHISPER_DEVICE=cpu" "WHISPER_COMPUTE_TYPE=int8" | Out-Null
& $nssm set $serviceName AppStdout "$root\service.log" | Out-Null
& $nssm set $serviceName AppStderr "$root\service.log" | Out-Null
& $nssm set $serviceName AppRotateFiles 1 | Out-Null
& $nssm set $serviceName Start SERVICE_AUTO_START | Out-Null

# remove legacy service and folder
if (Get-Service -Name $oldServiceName -ErrorAction SilentlyContinue) { & $nssm remove $oldServiceName confirm | Out-Null }
if (Test-Path $oldRoot) { Remove-Item -Recurse -Force $oldRoot }

& $nssm start $serviceName | Out-Null
Start-Sleep -Seconds 8
Write-Host ("[INFO] health: " + (Invoke-RestMethod "http://127.0.0.1:$port/health" | ConvertTo-Json -Compress))
