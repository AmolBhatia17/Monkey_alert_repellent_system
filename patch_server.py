import re

with open(r'c:\Users\aarya\Desktop\hostel\server.py', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add import re at top if not already there
if 'import re\n' not in content:
    content = content.replace('import threading', 'import re\nimport threading', 1)

# 2. Find and replace the monkey_detected response section
old_return = (
    '    resp = send(f"S{pan_us},{tilt_us}")\n'
    '\n'
    '    return jsonify({\n'
    '        "status":   "success",\n'
    '        "quadrant": q,\n'
    '        "label":    label,\n'
    '        "pan_us":   state["pan"],\n'
    '        "tilt_us":  state["tilt"],\n'
    '        "arduino":  resp,\n'
    '    })\n'
    '\n'
    '\n'
    '@app.route("/calibrate"'
)
new_return = (
    '    distance = data.get("distance", "")\n'
    '    resp = send(f"S{pan_us},{tilt_us}")\n'
    '\n'
    '    # Buzzer logic: trigger if distance lower bound is in 100-200 cm range\n'
    '    buzzer_triggered = False\n'
    '    if distance:\n'
    '        nums = re.findall(r"\\d+", distance)\n'
    '        if nums:\n'
    '            dist_cm = int(nums[0])\n'
    '            if 100 <= dist_cm <= 200:\n'
    '                send("B1")\n'
    '                buzzer_triggered = True\n'
    '                print(f"   BUZZER ON - monkey at {distance} (100-200 cm zone)")\n'
    '            else:\n'
    '                send("B0")\n'
    '                print(f"   Buzzer OFF - monkey at {distance} (outside zone)")\n'
    '\n'
    '    return jsonify({\n'
    '        "status":           "success",\n'
    '        "quadrant":         q,\n'
    '        "label":            label,\n'
    '        "pan_us":           state["pan"],\n'
    '        "tilt_us":          state["tilt"],\n'
    '        "arduino":          resp,\n'
    '        "buzzer_triggered": buzzer_triggered,\n'
    '        "distance":         distance,\n'
    '    })\n'
    '\n'
    '\n'
    '@app.route("/calibrate"'
)
content = content.replace(old_return, new_return, 1)

# 3. Add /buzzer endpoint before /reset
buzzer_route = (
    '\n'
    '\n'
    '@app.route("/buzzer", methods=["POST"])\n'
    'def buzzer_ctrl():\n'
    '    """Turn the buzzer (Pin 6) on or off manually."""\n'
    '    data = request.get_json(silent=True) or {}\n'
    '    on = data.get("on", False)\n'
    '    resp = send("B1" if on else "B0")\n'
    '    print(f"Buzzer: {\'ON\' if on else \'OFF\'}")\n'
    '    return jsonify({\n'
    '        "status":  "success",\n'
    '        "buzzer":  state["buzzer"],\n'
    '        "arduino": resp,\n'
    '    })\n'
)
content = content.replace('\n\n@app.route("/reset"', buzzer_route + '\n\n@app.route("/reset"', 1)

# 4. Update /reset docstring
content = content.replace(
    '    """Reset servos to centre and turn laser off."""',
    '    """Reset servos to centre, turn laser off, and buzzer off."""',
    1
)

# 5. Add buzzer to /reset response
content = content.replace(
    '        "laser":   state["laser"],\n        "arduino": resp,\n    })\n\n\n@app.route("/state"',
    '        "laser":   state["laser"],\n        "buzzer":  state["buzzer"],\n        "arduino": resp,\n    })\n\n\n@app.route("/state"',
    1
)

with open(r'c:\Users\aarya\Desktop\hostel\server.py', 'w', encoding='utf-8') as f:
    f.write(content)

print('Patch applied. Total lines:', content.count('\n') + 1)
# Quick sanity check
assert 'B1' in content, 'B1 command not found!'
assert 'buzzer_triggered' in content, 'buzzer_triggered not found!'
assert '/buzzer' in content, '/buzzer route not found!'
print('All checks passed!')
