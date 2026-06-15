# ============================================================
#  MonkeyVision — Full System Launcher
#  Run this script to start all components at once:
#    1. Flask Backend Server  (Python)
#    2. React Dashboard Frontend  (Node / Vite)
#    3. Legacy Frontend  (opens index.html in browser)
# ============================================================

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "   MonkeyVision System Launcher" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan

# ── Paths ────────────────────────────────────────────────────────────
$flaskDir    = "C:\Users\aarya\Desktop\hostel"
$reactDir    = "C:\Users\aarya\Desktop\hostel\monkey-watch-hub-main"
$venvActivate = "$flaskDir\venv\Scripts\Activate.ps1"
$legacyHtml   = "$flaskDir\index.html"

# ── 1. Flask Backend Server ──────────────────────────────────────────
Write-Host ""
Write-Host "[1/3] Starting Flask Backend Server..." -ForegroundColor Yellow
Write-Host "      Directory : $flaskDir" -ForegroundColor DarkGray
Write-Host "      Command   : python server.py" -ForegroundColor DarkGray

Start-Process powershell -ArgumentList `
    "-NoExit", `
    "-Command", `
    "Write-Host 'MonkeyVision Flask Server' -ForegroundColor Cyan; `
     cd '$flaskDir'; `
     & '$venvActivate'; `
     python server.py" `
    -WindowStyle Normal

Write-Host "      [OK] Flask server window opened." -ForegroundColor Green

# Wait for Flask to initialize before starting the frontend
Write-Host "      Waiting 4s for Flask to initialize..." -ForegroundColor DarkGray
Start-Sleep -Seconds 4

# ── 2. React Dashboard Frontend ──────────────────────────────────────
Write-Host ""
Write-Host "[2/3] Starting React Dashboard Frontend..." -ForegroundColor Yellow
Write-Host "      Directory : $reactDir" -ForegroundColor DarkGray
Write-Host "      Command   : npm run dev" -ForegroundColor DarkGray

Start-Process powershell -ArgumentList `
    "-NoExit", `
    "-Command", `
    "Write-Host 'MonkeyVision React Frontend' -ForegroundColor Cyan; `
     cd '$reactDir'; `
     npm run dev" `
    -WindowStyle Normal

Write-Host "      [OK] React dev server window opened." -ForegroundColor Green

# Wait briefly then open browser
Start-Sleep -Seconds 3

# ── 3. Legacy Standalone Frontend ────────────────────────────────────
Write-Host ""
Write-Host "[3/3] Opening Legacy Frontend in browser..." -ForegroundColor Yellow
Write-Host "      File: $legacyHtml" -ForegroundColor DarkGray

Start-Process $legacyHtml

Write-Host "      [OK] Legacy frontend opened in browser." -ForegroundColor Green

# ── Summary ──────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "   All components launched!" -ForegroundColor Green
Write-Host ""
Write-Host "   Flask API   ->  http://127.0.0.1:5000" -ForegroundColor White
Write-Host "   React UI    ->  http://localhost:8080" -ForegroundColor White
Write-Host "                   (or http://localhost:5173)" -ForegroundColor DarkGray
Write-Host "   Legacy UI   ->  hostel\index.html (browser)" -ForegroundColor White
Write-Host ""
Write-Host "   Arduino: upload arduino_servo_laser.ino" -ForegroundColor Yellow
Write-Host "            via Arduino IDE before running!" -ForegroundColor Yellow
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""
