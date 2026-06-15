# 🐒 MonkeyVision — AI Monkey Detection & Laser Turret System

A real-time AI-powered monkey detection system that controls a physical Arduino laser turret.  
The browser runs MobileNet inference → detects monkeys → Flask server translates coordinates → Arduino moves the servo-mounted laser.

---

## 📁 Project Structure

```
Desktop/
│
├── hostel/                          ← Backend + Legacy Frontend
│   ├── server.py                    ← Flask REST API server (main backend)
│   ├── patch_server.py              ← One-time patch script (already applied)
│   ├── arduino_servo_laser.ino      ← Arduino firmware (upload via Arduino IDE)
│   ├── index.html                   ← Legacy standalone frontend (open in browser)
│   ├── run_all.ps1                  ← One-shot launcher script
│   ├── server_log.txt               ← Server log output
│   └── venv/                        ← Python virtual environment
│
└── monkey-watch-hub-main/           ← React Dashboard Frontend
    ├── src/
    │   └── pages/Index.tsx          ← Main dashboard page
    ├── index.html
    ├── package.json
    └── vite.config.ts
```

---

## ⚙️ Hardware Wiring

| Component               | Arduino Pin |
|-------------------------|-------------|
| Pan Servo (Horizontal)  | Pin 5       |
| Tilt Servo (Vertical)   | Pin 3       |
| Laser Diode (+) via 100Ω| Pin 4       |
| Buzzer (+)              | Pin 6       |
| HC-SR04 TRIG            | Pin 7       |
| HC-SR04 ECHO            | Pin 8       |

> ⚠ Power the servos from an **external 5V supply**, not the Arduino's 5V pin.

---

## 🚀 Quick Start — Run All Components

### Step 1 — Upload Arduino Firmware

1. Open **Arduino IDE**
2. Open `hostel/arduino_servo_laser.ino`
3. Select your board: `Tools → Board → Arduino Uno`
4. Select your COM port: `Tools → Port → COMx`
5. Click **Upload** (→)

---

### Step 2 — Start the Flask Backend Server

Open a terminal and run:

```powershell
# Navigate to the hostel directory
cd C:\Users\aarya\Desktop\hostel

# Activate the Python virtual environment
.\venv\Scripts\activate

# Install dependencies (first time only)
pip install flask flask-cors pyserial

# Start the Flask server
python server.py
```

The server will:
- Auto-detect the Arduino COM port
- Start on `http://127.0.0.1:5000` (falls back to `5001` if port busy)
- Print connection status and servo limits

---

### Step 3A — Open the Legacy Frontend (Simple, No Install)

Just open the file directly in your browser:

```powershell
# Open index.html in your default browser
start C:\Users\aarya\Desktop\hostel\index.html
```

Or right-click `index.html` → **Open with** → **Chrome / Edge**

---

### Step 3B — Start the React Dashboard Frontend

Open a **second terminal**:

```powershell
# Navigate to the React dashboard directory
cd "C:\Users\aarya\Downloads\monkey-watch-hub-main\monkey-watch-hub-main"

# Install Node dependencies (first time only)
npm install

# Start the Vite dev server
npm run dev
```

Then open the URL shown in your terminal (usually `http://localhost:8080` or `http://localhost:5173`)

---

## 🖥️ One-Shot Run Script (PowerShell)

Save this as `run_all.ps1` in `C:\Users\aarya\Desktop\hostel\` and run it:

```powershell
# ============================================================
#  MonkeyVision — Full System Launcher
#  Starts: Flask Backend + React Frontend
# ============================================================

Write-Host "=======================================" -ForegroundColor Cyan
Write-Host " MonkeyVision System Launcher" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan

# --- 1. Flask Backend Server ---
Write-Host "`n[1/2] Starting Flask Backend Server..." -ForegroundColor Yellow

$flaskDir = "C:\Users\aarya\Desktop\hostel"
$venvActivate = "$flaskDir\venv\Scripts\activate.ps1"

Start-Process powershell -ArgumentList `
    "-NoExit", `
    "-Command", `
    "cd '$flaskDir'; & '$venvActivate'; python server.py" `
    -WindowStyle Normal

Write-Host "      Flask server window opened." -ForegroundColor Green

# Wait a moment before starting frontend
Start-Sleep -Seconds 3

# --- 2. React Frontend ---
Write-Host "`n[2/2] Starting React Dashboard Frontend..." -ForegroundColor Yellow

$reactDir = "C:\Users\aarya\Downloads\monkey-watch-hub-main\monkey-watch-hub-main"

Start-Process powershell -ArgumentList `
    "-NoExit", `
    "-Command", `
    "cd '$reactDir'; npm run dev" `
    -WindowStyle Normal

Write-Host "      React dev server window opened." -ForegroundColor Green

# --- 3. Open Legacy Frontend in Browser ---
Write-Host "`n[3/3] Opening Legacy Frontend in browser..." -ForegroundColor Yellow
Start-Sleep -Seconds 2
Start-Process "$flaskDir\index.html"

Write-Host "`n=======================================" -ForegroundColor Cyan
Write-Host " All components launched!" -ForegroundColor Green
Write-Host "   Flask API  → http://127.0.0.1:5000" -ForegroundColor White
Write-Host "   React UI   → http://localhost:8080" -ForegroundColor White
Write-Host "   Legacy UI  → hostel/index.html" -ForegroundColor White
Write-Host "=======================================" -ForegroundColor Cyan
```

---

## 🧩 Flask API Reference

The Flask server runs on `http://127.0.0.1:5000`

| Method | Endpoint          | Description                          |
|--------|-------------------|--------------------------------------|
| `POST` | `/monkey-detected`| Move turret to monkey coordinates    |
| `POST` | `/calibrate`      | Set absolute servo positions (µs)    |
| `POST` | `/nudge`          | Relative servo movement (±µs delta)  |
| `POST` | `/laser`          | Turn laser ON / OFF                  |
| `POST` | `/buzzer`         | Turn buzzer ON / OFF                 |
| `POST` | `/reset`          | Reset servos to centre, laser off    |
| `GET`  | `/state`          | Current positions + connection info  |
| `GET`  | `/health`         | Quick alive check                    |
| `POST` | `/test`           | Send raw serial command (debug)      |

### Example API calls

```bash
# Check server health
curl http://127.0.0.1:5000/health

# Get current turret state
curl http://127.0.0.1:5000/state

# Turn laser ON
curl -X POST http://127.0.0.1:5000/laser -H "Content-Type: application/json" -d "{\"on\": true}"

# Move to monkey at normalized position x=0.6, y=0.4
curl -X POST http://127.0.0.1:5000/monkey-detected `
     -H "Content-Type: application/json" `
     -d "{\"x\": 0.6, \"y\": 0.4, \"quadrant\": 2}"

# Calibrate pan to 1500µs and tilt to 2000µs
curl -X POST http://127.0.0.1:5000/calibrate `
     -H "Content-Type: application/json" `
     -d "{\"pan_us\": 1500, \"tilt_us\": 2000}"

# Nudge pan right by 100µs
curl -X POST http://127.0.0.1:5000/nudge `
     -H "Content-Type: application/json" `
     -d "{\"pan_delta\": 100}"

# Reset everything
curl -X POST http://127.0.0.1:5000/reset
```

---

## 🔌 Arduino Serial Protocol

The firmware communicates at **9600 baud** with newline-terminated ASCII commands.

| Command          | Example       | Action                         |
|------------------|---------------|--------------------------------|
| `S<pan>,<tilt>`  | `S1500,2000`  | Set both servos (µs)           |
| `SP<µs>`         | `SP1300`      | Set pan only                   |
| `ST<µs>`         | `ST2050`      | Set tilt only                  |
| `NP<delta>`      | `NP+50`       | Nudge pan ± µs                 |
| `NT<delta>`      | `NT-30`       | Nudge tilt ± µs                |
| `Q<1-4>`         | `Q2`          | Jump to quadrant preset        |
| `L1` / `L0`      | `L1`          | Laser ON / OFF                 |
| `B1` / `B0`      | `B1`          | Buzzer ON / OFF (manual)       |
| `BA`             | `BA`          | Buzzer AUTO mode (sensor)      |
| `C`              | `C`           | Report current state           |
| `R`              | `R`           | Reset all to centre            |

**Response format:**
```
PAN:1500,TILT:2000,LASER:OFF,BUZZER:OFF,DIST:135
```

### Servo Limits

| Servo | Centre | Min  | Max  |
|-------|--------|------|------|
| Pan   | 1500µs | 600µs| 2400µs|
| Tilt  | 2000µs | 1835µs| 2165µs|

### Buzzer Auto-Zone
The buzzer fires automatically when the HC-SR04 reads **100–200 cm**.

---

## 🐍 Python Dependencies

```
flask
flask-cors
pyserial
```

Install with:
```powershell
pip install flask flask-cors pyserial
```

---

## 📦 Node / React Dependencies

The React dashboard uses **Vite + React + TailwindCSS + TensorFlow.js**.

```powershell
npm install
npm run dev      # Development server
npm run build    # Production build
npm run preview  # Preview production build
```

---

## 🔧 Troubleshooting

| Problem | Fix |
|---|---|
| `❌ No COM ports found` | Plug in the Arduino and check Device Manager |
| `Port 5000 busy` | Server auto-switches to port 5001 |
| `Serial error` | Close Arduino IDE Serial Monitor before starting server |
| Frontend can't reach server | Ensure Flask is running and CORS is enabled |
| Servo not moving | Check external 5V power supply for servos |
| Distance sensor always `-1` | Verify HC-SR04 wiring (TRIG→Pin7, ECHO→Pin8) |

---

## 👤 Credentials (Dashboard Login)

```
Username: admin
Password: adwin
```

---

## 📝 Executable Files Summary

| File | Type | Purpose |
|------|------|---------|
| `server.py` | Python | Main Flask REST API — run with `python server.py` |
| `patch_server.py` | Python | One-time patch script (already applied, do not re-run) |
| `arduino_servo_laser.ino` | C++ (Arduino) | Upload to Arduino Uno via Arduino IDE |
| `index.html` (hostel/) | HTML | Legacy standalone frontend — open directly in browser |
| `venv/Scripts/activate.ps1` | PowerShell | Activates the Python virtual environment |
| `monkey-watch-hub-main/` | React/Vite | Modern dashboard — run with `npm run dev` |
