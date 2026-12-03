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

# 4. Build backend JAR if requested or missing
$jarPath = "backend\target\foodbridge-backend-1.0.0.jar"
if ($Rebuild -or -not (Test-Path $jarPath)) {
    if (-not $mvnCmd) {
        throw "Maven (mvn) was not found. Install Apache Maven or add it to PATH."
    }
    Write-Host "Building Spring Boot backend JAR..." -ForegroundColor Cyan
    & $mvnCmd -f backend\pom.xml package -DskipTests -B
    if ($LASTEXITCODE -ne 0) { throw "Backend build failed." }
}

# Clean up any stale processes on FoodBridge ports
Get-NetTCPConnection -LocalPort 5001,8080,5173 -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }

$procs = @()

try {
    # 5. Start optional Python Flask AI service (port 5001)
    $venvPy = "ai-service\.venv\Scripts\python.exe"
    if (Test-Path $venvPy) {
        $env:PORT = "5001"
        $aiProc = Start-Process -FilePath $venvPy -ArgumentList "ai-service\app.py" -PassThru -NoNewWindow
        $procs += $aiProc
        Write-Host "[AI Service] Started on http://localhost:5001" -ForegroundColor Cyan
    }

    # 6. Load backend\.env and start Spring Boot (port 8080)
    Get-Content "backend\.env" | ForEach-Object {
        if ($_ -match '^([^#=]+)=(.*)$') {
            [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), "Process")
        }
    }
    $javaExe = if ($env:JAVA_HOME) { "$($env:JAVA_HOME)\bin\java.exe" } else { "java" }
    $beProc = Start-Process -FilePath $javaExe -ArgumentList "-jar", $jarPath -PassThru -NoNewWindow
    $procs += $beProc
    Write-Host "[Backend] Starting Spring Boot on http://localhost:8080 ..." -ForegroundColor Cyan

    # 7. Start React Vite Frontend (port 5173)
    $feProc = Start-Process -FilePath "npm.cmd" -ArgumentList "--prefix", "frontend", "run", "dev", "--", "--port", "5173" -PassThru -NoNewWindow
    $procs += $feProc
    Write-Host "[Frontend] Starting Vite dev server on http://localhost:5173 ..." -ForegroundColor Cyan

    # 8. Wait for Backend & Frontend readiness
    $beReady = $false
    for ($i = 0; $i -lt 45; $i++) {
        Start-Sleep -Seconds 2
        try {
            $h = Invoke-RestMethod "http://localhost:8080/actuator/health" -TimeoutSec 2
            if ($h.status -eq "UP") { $beReady = $true; break }
        } catch {}
    }

    $feReady = $false
    for ($i = 0; $i -lt 20; $i++) {
        try {
            $res = Invoke-WebRequest "http://localhost:5173" -UseBasicParsing -TimeoutSec 2
            if ($res.StatusCode -eq 200) { $feReady = $true; break }
        } catch {}
        Start-Sleep -Seconds 1
    }

    Write-Host ""
    Write-Host "=====================================================" -ForegroundColor Green
    Write-Host " FoodBridge is running!" -ForegroundColor Green
    Write-Host " Frontend : http://localhost:5173 (Ready: $feReady)"
    Write-Host " Backend  : http://localhost:8080 (Ready: $beReady)"
    Write-Host " AI API   : http://localhost:5001"
    Write-Host " Demo Login (password: FoodBridge@123):"
    Write-Host "   donor@foodbridge.org | ngo@foodbridge.org"
    Write-Host "   volunteer@foodbridge.org | receiver@foodbridge.org | admin@foodbridge.org"
    Write-Host " Press Ctrl+C to stop all services." -ForegroundColor Yellow
    Write-Host "=====================================================" -ForegroundColor Green

    if (-not $NoBrowser -and $feReady) {
        Start-Process "http://localhost:5173"
    }

    while ($true) {
        Start-Sleep -Seconds 2
        if ($beProc.HasExited -or $feProc.HasExited) {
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
    Get-NetTCPConnection -LocalPort 5001,8080,5173 -ErrorAction SilentlyContinue |
        ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}
