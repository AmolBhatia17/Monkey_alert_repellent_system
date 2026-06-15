"""
MonkeyVision — Flask Server  (Complete Rewrite)
================================================

PURPOSE:
  Bridge between the React dashboard (browser) and the Arduino laser turret.
  The browser calls HTTP endpoints → this server translates them into serial
  commands → Arduino moves the servos.

WHAT THIS SERVER DOES:
  1. Auto-detects the Arduino COM port (no more hard-coding COM5/COM3).
  2. Sends newline-terminated ASCII commands over serial at 9600 baud.
  3. Reads back the Arduino's response to confirm it executed the command.
  4. Exposes a clean REST API for the React dashboard.

SERIAL PROTOCOL (must match arduino_servo_laser.ino):
  Command           Example          Meaning
  ─────────────────────────────────────────────────────
  S<pan>,<tilt>     S1500,2000       Set both servos (µs)
  SP<pan>           SP1300           Set pan only (µs)
  ST<tilt>          ST2050           Set tilt only (µs)
  NP<delta>         NP+50 / NP-50   Nudge pan ± µs
  NT<delta>         NT+30 / NT-30   Nudge tilt ± µs
  Q<1-4>            Q1               Jump to quadrant preset
  L1 / L0           L1               Laser ON / OFF
  R                 R                Reset to centre
  C                 C                Report current state

  Arduino always replies:  PAN:<µs>,TILT:<µs>,LASER:<ON|OFF>

REST API:
  POST /monkey-detected   → move turret to quadrant
  POST /calibrate         → set absolute µs positions
  POST /nudge             → relative µs adjustment
  POST /laser             → laser on/off
  POST /reset             → centre + laser off
  GET  /state             → current positions + connection info
  GET  /health            → quick alive check
  POST /test              → send any raw serial command (for debugging)

INSTALL:  pip install flask flask-cors pyserial
RUN:      python server.py
"""

import re
import threading
import time
import serial
import serial.tools.list_ports
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)


# ══════════════════════════════════════════════════════════════
#  CONFIGURATION
# ══════════════════════════════════════════════════════════════

BAUD_RATE = 9600

# Servo limits (microseconds) — must match the Arduino sketch
PAN_CENTER  = 1500
PAN_MIN     = 600
PAN_MAX     = 2400

TILT_CENTER = 2000
TILT_LIMIT  = 165        # ±15° × 11 µs/° = 165 µs
TILT_MIN    = TILT_CENTER - TILT_LIMIT   # 1835
TILT_MAX    = TILT_CENTER + TILT_LIMIT   # 2165

# Where each quadrant should aim (µs)
QUADRANT_PRESETS = {
    1: {"pan": 1100, "tilt": min(TILT_CENTER + 100, TILT_MAX), "label": "↖ Top-Left"},
    2: {"pan": 1900, "tilt": min(TILT_CENTER + 100, TILT_MAX), "label": "↗ Top-Right"},
    3: {"pan": 1100, "tilt": max(TILT_CENTER - 100, TILT_MIN), "label": "↙ Bottom-Left"},
    4: {"pan": 1900, "tilt": max(TILT_CENTER - 100, TILT_MIN), "label": "↘ Bottom-Right"},
}


# ══════════════════════════════════════════════════════════════
#  SERIAL CONNECTION
# ══════════════════════════════════════════════════════════════

_ser: serial.Serial = None       # the open serial connection
_lock = threading.Lock()          # thread safety for serial access
_port_name = "NONE"               # which COM port we connected to

# Mirror of what we believe the Arduino's current state is
state = {
    "pan":         PAN_CENTER,
    "tilt":        TILT_CENTER,
    "laser":       False,
    "buzzer":      False,
    "distance_cm": -1,          # real sensor reading (-1 = no sensor / error)
    "connected":   False,
    "port":        "NONE",
}


def find_arduino_port() -> str:
    """
    Scan all COM ports and pick the most likely Arduino.
    Looks for common USB-serial chip descriptions (CH340, FTDI, Arduino).
    Falls back to the first available port if nothing matches.
    """
    ports = list(serial.tools.list_ports.comports())
    if not ports:
        return None

    # Print everything we find so the user can debug
    print("🔍 Scanning COM ports:")
    for p in ports:
        print(f"   {p.device:8s}  {p.description}")

    # Prefer ports whose description mentions Arduino/CH340/USB-SERIAL
    keywords = ["arduino", "ch340", "ch341", "ftdi", "usb-serial", "usb serial",
                "cp210", "cp2102", "prolific", "silabs", "genuino"]
    for p in ports:
        desc = (p.description or "").lower()
        for kw in keywords:
            if kw in desc:
                print(f"   ✓ Matched '{kw}' → using {p.device}")
                return p.device

    # Nothing matched by name — just use the first one
    print(f"   ⚠ No keyword match, defaulting to {ports[0].device}")
    return ports[0].device


def connect() -> bool:
    """
    Open the serial connection to the Arduino.

    WHAT HAPPENS HERE:
      1. We scan all COM ports to find which one is the Arduino.
      2. We open the port at 9600 baud.
      3. We wait 2.5 seconds — the Arduino reboots when serial opens,
         and the bootloader needs time before it starts our sketch.
      4. We drain any startup messages the Arduino printed (like "READY").
      5. We send "C" (report state) to confirm two-way communication.
    """
    global _ser, _port_name

    port = find_arduino_port()
    if port is None:
        print("❌ No COM ports found. Is the Arduino plugged in?")
        state["connected"] = False
        state["port"] = "NONE"
        return False

    try:
        _ser = serial.Serial(port, BAUD_RATE, timeout=1)
        _port_name = port
        print(f"⏳ Opened {port} — waiting for Arduino bootloader...")
        time.sleep(2.5)       # Arduino resets on serial open; wait for it

        # Drain any startup junk (READY, TILT_LIMIT, initial ack)
        _ser.reset_input_buffer()
        startup = _drain_lines(timeout_s=1.0)
        if startup:
            print(f"   Arduino startup: {startup}")

        # Verify two-way communication
        _ser.write(b"C\n")
        _ser.flush()
        time.sleep(0.1)
        reply = _drain_lines(timeout_s=0.5)
        print(f"   Handshake reply: {reply}")

        if reply:
            _parse_state_line(reply[-1])   # parse the last line (the ack)

        state["connected"] = True
        state["port"] = port
        print(f"✅ Serial connected on {port} @ {BAUD_RATE} baud")
        return True

    except serial.SerialException as e:
        print(f"❌ Serial error on {port}: {e}")
        state["connected"] = False
        state["port"] = "NONE"
        return False


def _drain_lines(timeout_s=0.3) -> list:
    """
    Read all available lines from the serial buffer within the timeout.
    Returns a list of decoded strings (stripped).
    """
    lines = []
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        if _ser and _ser.in_waiting > 0:
            raw = _ser.readline()
            line = raw.decode(errors="ignore").strip()
            if line:
                lines.append(line)
        else:
            time.sleep(0.02)   # small sleep to avoid busy-waiting
    return lines


def send(cmd: str) -> str:
    """
    Send a command to the Arduino and return the response.

    WHAT HAPPENS HERE:
      1. We acquire a lock (so two web requests don't talk to serial at once).
      2. If the connection is dead, we try to reconnect once.
      3. We clear any stale data sitting in the serial input buffer.
      4. We send the command with a newline terminator.
      5. We wait briefly, then read all response lines.
      6. We parse the response to update our state mirror.
      7. We return the response string so it can be included in the API reply.
    """
    global _ser

    with _lock:
        # Reconnect if needed
        if _ser is None or not _ser.is_open:
            if not connect():
                return "ERR:NOT_CONNECTED"

        try:
            # Clear stale input
            _ser.reset_input_buffer()

            # Send the command
            cmd_clean = cmd.strip()
            _ser.write((cmd_clean + "\n").encode())
            _ser.flush()

            print(f"   📤 SENT: {cmd_clean}")

            # Wait for Arduino to process and reply
            time.sleep(0.08)

            # Read all reply lines
            lines = _drain_lines(timeout_s=0.3)
            for line in lines:
                print(f"   📥 RECV: {line}")
                _parse_state_line(line)

            return " | ".join(lines) if lines else "OK (no reply)"

        except serial.SerialException as e:
            print(f"   ❌ Serial write error: {e}")
            state["connected"] = False
            try:
                _ser.close()
            except Exception:
                pass
            _ser = None
            return f"ERR:{e}"


def _parse_state_line(line: str):
    """
    Parse an Arduino response like
    'PAN:1500,TILT:2000,LASER:OFF,BUZZER:OFF,DIST:135'
    and update our in-memory state mirror.
    """
    try:
        parts = {}
        for kv in line.split(","):
            if ":" in kv:
                k, v = kv.split(":", 1)
                parts[k.strip()] = v.strip()
        if "PAN"    in parts: state["pan"]    = int(parts["PAN"])
        if "TILT"   in parts: state["tilt"]   = int(parts["TILT"])
        if "LASER"  in parts: state["laser"]  = parts["LASER"].upper() == "ON"
        if "BUZZER" in parts: state["buzzer"] = parts["BUZZER"].upper() == "ON"
        if "DIST"   in parts:
            raw = parts["DIST"].upper()
            state["distance_cm"] = int(raw) if raw.isdigit() else -1
    except Exception:
        pass   # non-state lines like "READY" or "RESET" are fine to ignore


def clamp_pan(v):  return max(PAN_MIN, min(PAN_MAX, int(v)))
def clamp_tilt(v): return max(TILT_MIN, min(TILT_MAX, int(v)))


# ══════════════════════════════════════════════════════════════
#  REST API ENDPOINTS
# ══════════════════════════════════════════════════════════════

@app.route("/monkey-detected", methods=["POST"])
def monkey_detected():
    """
    Called by the browser when the AI detects a monkey.

    Uses PROPORTIONAL AIMING:
      The browser sends normalized x (0-1) and y (0-1) coordinates.
      We map x → pan servo range (600-2400 µs)
      We map y → tilt servo range (1835-2165 µs)

      This gives smooth, precise tracking — the servo follows the
      monkey's exact position instead of jumping to 4 fixed spots.
    """
    data = request.get_json(silent=True) or {}
    q = data.get("quadrant", 0)
    px = data.get("px", "?")
    py = data.get("py", "?")
    nx = data.get("x")       # normalized X (0.0 = left, 1.0 = right)
    ny = data.get("y")       # normalized Y (0.0 = top,  1.0 = bottom)

    # Proportional aiming: map normalized coords to servo µs range
    if nx is not None and ny is not None:
        nx = float(nx)
        ny = float(ny)
        # Pan: nx=0 (left of frame) → PAN_MAX (servo left), nx=1 → PAN_MIN
        pan_us = clamp_pan(int(PAN_MAX - nx * (PAN_MAX - PAN_MIN)))
        # Tilt: ny=0 (top) → TILT_MAX (up), ny=1 (bottom) → TILT_MIN (down)
        tilt_us = clamp_tilt(int(TILT_MAX - ny * (TILT_MAX - TILT_MIN)))
    elif q in QUADRANT_PRESETS:
        # Fallback to quadrant presets if no normalized coords
        preset = QUADRANT_PRESETS[q]
        pan_us = preset["pan"]
        tilt_us = preset["tilt"]
    else:
        return jsonify({"status": "error", "msg": "Need x,y or valid quadrant"}), 400

    label = QUADRANT_PRESETS.get(q, {}).get("label", f"Q{q}")
    print(f"\n🐒 MONKEY @ pixel ({px},{py}) nx={nx:.2f} ny={ny:.2f} → Pan={pan_us}µs Tilt={tilt_us}µs")

    distance = data.get("distance", "")
    resp = send(f"S{pan_us},{tilt_us}")

    # Buzzer logic: trigger if distance lower bound is in 100-200 cm range
    buzzer_triggered = False
    if distance:
        nums = re.findall(r"\d+", distance)
        if nums:
            dist_cm = int(nums[0])
            if 100 <= dist_cm <= 200:
                send("B1")
                buzzer_triggered = True
                print(f"   BUZZER ON - monkey at {distance} (100-200 cm zone)")
            else:
                send("B0")
                print(f"   Buzzer OFF - monkey at {distance} (outside zone)")

    return jsonify({
        "status":           "success",
        "quadrant":         q,
        "label":            label,
        "pan_us":           state["pan"],
        "tilt_us":          state["tilt"],
        "arduino":          resp,
        "buzzer_triggered": buzzer_triggered,
        "distance":         distance,
    })


@app.route("/calibrate", methods=["POST"])
def calibrate():
    """Set absolute servo positions in microseconds."""
    data = request.get_json(silent=True) or {}
    pan_us  = data.get("pan_us")
    tilt_us = data.get("tilt_us")

    if pan_us is None and tilt_us is None:
        return jsonify({"status": "error", "msg": "Need pan_us or tilt_us"}), 400

    if pan_us is not None and tilt_us is not None:
        resp = send(f"S{clamp_pan(pan_us)},{clamp_tilt(tilt_us)}")
    elif pan_us is not None:
        resp = send(f"SP{clamp_pan(pan_us)}")
    else:
        resp = send(f"ST{clamp_tilt(tilt_us)}")

    print(f"🎯 Calibrate → pan={state['pan']}µs  tilt={state['tilt']}µs")
    return jsonify({
        "status":  "success",
        "pan_us":  state["pan"],
        "tilt_us": state["tilt"],
        "laser":   state["laser"],
        "arduino": resp,
    })


@app.route("/nudge", methods=["POST"])
def nudge():
    """Move servos by a relative ± delta in microseconds."""
    data = request.get_json(silent=True) or {}
    pd = int(data.get("pan_delta",  0))
    td = int(data.get("tilt_delta", 0))

    if pd != 0 and td != 0:
        resp = send(f"S{clamp_pan(state['pan'] + pd)},{clamp_tilt(state['tilt'] + td)}")
    elif pd != 0:
        resp = send(f"NP{pd}")
    elif td != 0:
        resp = send(f"NT{td}")
    else:
        resp = send("C")

    print(f"↕  Nudge Δpan={pd:+}µs Δtilt={td:+}µs → pan={state['pan']}µs tilt={state['tilt']}µs")
    return jsonify({
        "status":  "success",
        "pan_us":  state["pan"],
        "tilt_us": state["tilt"],
        "laser":   state["laser"],
        "arduino": resp,
    })


@app.route("/laser", methods=["POST"])
def laser():
    """Turn the laser on or off."""
    data = request.get_json(silent=True) or {}
    on = data.get("on", False)
    resp = send("L1" if on else "L0")
    print(f"🔴 Laser {'ON' if on else 'OFF'}")
    return jsonify({
        "status": "success",
        "laser":  state["laser"],
        "arduino": resp,
    })


@app.route("/buzzer", methods=["POST"])
def buzzer_ctrl():
    """Turn the buzzer (Pin 6) on or off manually."""
    data = request.get_json(silent=True) or {}
    on = data.get("on", False)
    resp = send("B1" if on else "B0")
    print(f"Buzzer: {'ON' if on else 'OFF'}")
    return jsonify({
        "status":  "success",
        "buzzer":  state["buzzer"],
        "arduino": resp,
    })


@app.route("/reset", methods=["POST"])
def reset():
    """Reset servos to centre, turn laser off, and buzzer off."""
    resp = send("R")
    print(f"🔄 Reset → centre")
    return jsonify({
        "status":  "success",
        "pan_us":  state["pan"],
        "tilt_us": state["tilt"],
        "laser":   state["laser"],
        "buzzer":  state["buzzer"],
        "arduino": resp,
    })


@app.route("/state", methods=["GET"])
def get_state():
    """Return current state (positions, connection info, limits)."""
    resp = send("C")
    return jsonify({
        "status":     "ok",
        "connected":  state["connected"],
        "port":       state["port"],
        "pan_us":        state["pan"],
        "tilt_us":       state["tilt"],
        "laser":         state["laser"],
        "buzzer":        state["buzzer"],
        "distance_cm":   state["distance_cm"],
        "pan_center":    PAN_CENTER,
        "pan_min":       PAN_MIN,
        "pan_max":       PAN_MAX,
        "tilt_center":   TILT_CENTER,
        "tilt_min":      TILT_MIN,
        "tilt_max":      TILT_MAX,
        "arduino":       resp,
    })


@app.route("/health", methods=["GET"])
def health():
    """Quick alive check — does NOT touch serial."""
    return jsonify({
        "status":    "ok",
        "connected": state["connected"],
        "port":      state["port"],
    })


@app.route("/test", methods=["POST"])
def test_cmd():
    """
    DEBUG ENDPOINT — send any raw serial command.
    Usage:  POST /test  { "cmd": "SP1200" }

    This lets you test from the browser or Postman without
    touching the Arduino IDE's serial monitor.
    """
    data = request.get_json(silent=True) or {}
    cmd = data.get("cmd", "C")
    print(f"\n🧪 TEST command: '{cmd}'")
    resp = send(cmd)
    return jsonify({
        "status":  "success",
        "command": cmd,
        "reply":   resp,
        "pan_us":  state["pan"],
        "tilt_us": state["tilt"],
        "laser":   state["laser"],
    })


# ══════════════════════════════════════════════════════════════
#  STARTUP
# ══════════════════════════════════════════════════════════════

if __name__ == "__main__":
    print("=" * 60)
    print("🚀 MonkeyVision Flask Server")
    print("=" * 60)
    print(f"  Pan  → Centre={PAN_CENTER}µs  Range={PAN_MIN}–{PAN_MAX}µs")
    print(f"  Tilt → Centre={TILT_CENTER}µs  Range={TILT_MIN}–{TILT_MAX}µs  (±15°)")
    print(f"  Quadrants:")
    for q, p in QUADRANT_PRESETS.items():
        print(f"    Q{q} {p['label']:20s}  Pan={p['pan']}µs  Tilt={p['tilt']}µs")
    print("-" * 60)

    # Connect to Arduino
    connect()

    # Start Flask — try port 5000, fall back to 5001 if busy
    import socket
    port = 5000
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", 5000)) == 0:
            port = 5001
            print(f"⚠ Port 5000 busy, using {port} instead")

    print(f"\n🌐 Server starting on http://127.0.0.1:{port}")
    print("=" * 60)
    app.run(host="0.0.0.0", port=port, debug=False)
