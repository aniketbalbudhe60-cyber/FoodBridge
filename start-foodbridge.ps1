param(
    [switch]$Rebuild,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

Write-Host "=== Starting FoodBridge Platform ===" -ForegroundColor Green

# 1. Ensure .env files exist
foreach ($svc in @("ai-service", "backend", "frontend")) {
    if (-not (Test-Path "$svc\.env") -and (Test-Path "$svc\.env.example")) {
        Copy-Item "$svc\.env.example" "$svc\.env"
        Write-Host "Created $svc\.env from .env.example" -ForegroundColor Yellow
    }
}

# 2. Ensure frontend dependencies exist
if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
    Push-Location frontend
    npm install
    Pop-Location
}

# 3. Configure Java 21 (if installed) and Maven
$temurin21 = Get-ChildItem "C:\Program Files\Eclipse Adoptium\jdk-21*" -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
if ($temurin21) {
    $env:JAVA_HOME = $temurin21.FullName
    $env:Path = "$($temurin21.FullName)\bin;$env:Path"
}

$mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $mvnCmd) {
    $fallbackMvn = "C:\Users\ASUS\.m2\tools\apache-maven-3.9.9\bin\mvn.cmd"
    if (Test-Path $fallbackMvn) { $mvnCmd = $fallbackMvn }
}

# Refuse conflicts before packaging a JAR that may be in use.
$ports = @(8080, 5173)
if (Test-Path "ai-service\.venv\Scripts\python.exe") { $ports += 5001 }
$busy = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() |
    Where-Object { $_.Port -in $ports } | Select-Object -ExpandProperty Port -Unique
if ($busy) {
    $ready = $false
    if (-not $Rebuild -and @($busy).Count -eq $ports.Count) {
        try {
            $site = Invoke-WebRequest "http://127.0.0.1:5173/" -UseBasicParsing -TimeoutSec 5
            $backend = Invoke-RestMethod "http://127.0.0.1:8080/actuator/health" -TimeoutSec 5
            $aiReady = $true
            if (5001 -in $ports) {
                $ai = Invoke-RestMethod "http://127.0.0.1:5001/health" -TimeoutSec 5
                $aiReady = $ai.service -eq "foodbridge-ai" -and $ai.status -eq "UP"
            }
            $ready = $site.Content -match '<title>FoodBridge' -and $backend.status -eq "UP" -and $aiReady
        } catch {
            Write-Warning "Could not verify an existing FoodBridge instance."
        }
    }
    if ($ready) {
        Write-Host "FoodBridge is already running at http://127.0.0.1:5173/" -ForegroundColor Green
        Write-Host "The original session is still managing the services."
        if (-not $NoBrowser) { Start-Process "http://127.0.0.1:5173/" }
        return
    }
    throw "Port(s) already in use: $busy. Stop the existing service before restarting."
}

# 4. Build backend JAR if requested or missing
$jarPath = "backend\target\foodbridge-backend-1.0.0.jar"
$jar = Get-Item $jarPath -ErrorAction SilentlyContinue
$changed = Get-ChildItem backend\src\main,backend\pom.xml -Recurse -File |
    Where-Object { $_.LastWriteTimeUtc -gt $jar.LastWriteTimeUtc } | Select-Object -First 1
if ($Rebuild -or -not $jar -or $changed) {
    if (-not $mvnCmd) {
        throw "Maven (mvn) was not found. Install Apache Maven or add it to PATH."
    }
    Write-Host "Building Spring Boot backend JAR..." -ForegroundColor Cyan
    & $mvnCmd -f backend\pom.xml package -DskipTests -B
    if ($LASTEXITCODE -ne 0) { throw "Backend build failed." }
}

$procs = @()

try {
    # 5. Start optional Python Flask AI service (port 5001)
    $venvPy = "ai-service\.venv\Scripts\python.exe"
    if (Test-Path $venvPy) {
        $aiProc = Start-Process -FilePath $venvPy -ArgumentList "-m flask --app ai-service/app run --host 127.0.0.1 --port 5001" -PassThru -NoNewWindow
        $procs += $aiProc
        Write-Host "[AI Service] Started on http://localhost:5001" -ForegroundColor Cyan
    }

    # 6. Load backend\.env and start Spring Boot (port 8080)
    Get-Content "backend\.env" | ForEach-Object {
        if ($_ -match '^([^#=]+)=(.*)$') {
            [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), "Process")
        }
    }
    # Loopback origins are used by Vite and by the desktop preview.
    $env:CORS_ALLOWED_ORIGINS = ((@($env:CORS_ALLOWED_ORIGINS -split ",") + @(
        "http://localhost:5173", "http://127.0.0.1:5173"
    )) | Where-Object { $_ } | Select-Object -Unique) -join ","
    $javaExe = if ($env:JAVA_HOME) { "$($env:JAVA_HOME)\bin\java.exe" } else { "java" }
    $beProc = Start-Process -FilePath $javaExe -ArgumentList "-jar", $jarPath, "--server.address=127.0.0.1", "--server.port=8080" -PassThru -NoNewWindow
    $procs += $beProc
    Write-Host "[Backend] Starting Spring Boot on http://localhost:8080 ..." -ForegroundColor Cyan

    # 7. Start React Vite Frontend (port 5173)
    if (-not $env:VITE_API_BASE_URL -and (Select-String -Path "frontend\.env" -Pattern "^VITE_API_BASE_URL=http://localhost:8080/?$" -Quiet)) {
        $env:VITE_API_BASE_URL = "http://127.0.0.1:8080"
    }
    $feProc = Start-Process -FilePath "node.exe" -WorkingDirectory "$Root\frontend" -ArgumentList "node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173", "--strictPort" -PassThru -NoNewWindow
    $procs += $feProc
    Write-Host "[Frontend] Starting Vite dev server on http://localhost:5173 ..." -ForegroundColor Cyan

    # 8. Wait for Backend & Frontend readiness
    $beReady = $false
    for ($i = 0; $i -lt 45; $i++) {
        if ($beProc.HasExited) { throw "Backend exited during startup." }
        Start-Sleep -Seconds 2
        try {
            $h = Invoke-RestMethod "http://127.0.0.1:8080/actuator/health" -TimeoutSec 5
            if ($h.status -eq "UP") { $beReady = $true; break }
        } catch {}
    }

    $feReady = $false
    for ($i = 0; $i -lt 20; $i++) {
        try {
            $res = Invoke-WebRequest "http://127.0.0.1:5173" -UseBasicParsing -TimeoutSec 2
            if ($res.StatusCode -eq 200) { $feReady = $true; break }
        } catch {}
        Start-Sleep -Seconds 1
    }

    if (-not $beReady) { throw "Backend health check failed. Check MongoDB connectivity and backend/.env." }
    if (-not $feReady) { throw "Frontend did not start on port 5173." }
    if ($aiProc) {
        $health = Invoke-RestMethod "http://127.0.0.1:5001/health" -TimeoutSec 3
        if ($health.status -ne "UP") { throw "AI service did not start." }
    }
    Write-Host ""
    Write-Host "=====================================================" -ForegroundColor Green
    Write-Host " FoodBridge is running!" -ForegroundColor Green
    Write-Host " Frontend : http://127.0.0.1:5173 (Ready: $feReady)"
    Write-Host " Backend  : http://127.0.0.1:8080 (Ready: $beReady)"
    if ($aiProc) { Write-Host " AI API   : http://127.0.0.1:5001" }
    Write-Host " Press Ctrl+C to stop all services." -ForegroundColor Yellow
    Write-Host "=====================================================" -ForegroundColor Green

    if (-not $NoBrowser -and $feReady) {
        Start-Process "http://127.0.0.1:5173"
    }

    while ($true) {
        Start-Sleep -Seconds 2
        if ($beProc.HasExited -or $feProc.HasExited -or ($aiProc -and $aiProc.HasExited)) {
            Write-Host "A core service exited. Shutting down..." -ForegroundColor Red
            break
        }
    }
}
finally {
    Write-Host "Stopping FoodBridge services..." -ForegroundColor Yellow
    foreach ($p in $procs) {
        if ($p -and -not $p.HasExited) {
            Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
        }
    }
}
