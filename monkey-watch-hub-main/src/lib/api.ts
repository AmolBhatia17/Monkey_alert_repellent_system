const BASE_URL = 'http://localhost:5000';

export interface QuadrantResult {
  quadrant: 1 | 2 | 3 | 4;
  px: number;
  py: number;
  nx: number;
  ny: number;
  frameW: number;
  frameH: number;
  distance?: string;   // e.g. "~120-200 cm" — triggers buzzer on server
}

export interface TurretState {
  pan_us?: number;
  tilt_us?: number;
  pan?: number;
  tilt?: number;
  laser?: boolean;
  connected?: boolean;
  pan_min?: number;
  pan_max?: number;
  tilt_min?: number;
  tilt_max?: number;
}

export const TURRET_CONST = {
  PAN_CENTER: 1500,
  TILT_CENTER: 2000,
  PAN_MIN: 600,
  PAN_MAX: 2400,
  TILT_MIN: 1835,
  TILT_MAX: 2165,
};

async function apiFetch(path: string, body: Record<string, unknown> = {}): Promise<TurretState | null> {
  try {
    const r = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return await r.json();
  } catch {
    return null;
  }
}

export async function fetchState(): Promise<TurretState | null> {
  try {
    const r = await fetch(`${BASE_URL}/state`);
    return await r.json();
  } catch {
    return null;
  }
}

export async function sendMonkeyDetected(result: QuadrantResult): Promise<unknown> {
  return apiFetch('/monkey-detected', {
    quadrant: result.quadrant,
    x: result.nx,
    y: result.ny,
    px: result.px,
    py: result.py,
    distance: result.distance ?? '',   // forward distance for buzzer logic
  });
}

export async function sendBuzzer(on: boolean): Promise<TurretState | null> {
  return apiFetch('/buzzer', { on });
}

export async function sendNudge(panDelta: number, tiltDelta: number): Promise<TurretState | null> {
  return apiFetch('/nudge', { pan_delta: panDelta, tilt_delta: tiltDelta });
}

export async function sendCalibrate(panUs?: number, tiltUs?: number): Promise<TurretState | null> {
  const body: Record<string, number> = {};
  if (panUs !== undefined) body.pan_us = panUs;
  if (tiltUs !== undefined) body.tilt_us = tiltUs;
  return apiFetch('/calibrate', body);
}

export async function sendLaser(on: boolean): Promise<TurretState | null> {
  return apiFetch('/laser', { on });
}

export async function sendReset(): Promise<TurretState | null> {
  return apiFetch('/reset', {});
}
