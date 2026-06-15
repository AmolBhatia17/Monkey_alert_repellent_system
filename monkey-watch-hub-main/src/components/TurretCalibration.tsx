import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  fetchState,
  sendNudge,
  sendCalibrate,
  sendLaser,
  sendReset,
  TURRET_CONST,
  type TurretState,
} from '@/lib/api';
import { Crosshair, Zap, RotateCcw, RefreshCw } from 'lucide-react';

interface Turret {
  pan: number;
  tilt: number;
  laser: boolean;
  connected: boolean;
}

const STEP_OPTIONS = [10, 25, 50, 100] as const;
type StepOption = typeof STEP_OPTIONS[number];

const TurretCalibration = () => {
  const [turret, setTurret] = useState<Turret>({
    pan: TURRET_CONST.PAN_CENTER,
    tilt: TURRET_CONST.TILT_CENTER,
    laser: false,
    connected: false,
  });
  const [stepSize, setStepSize] = useState<StepOption>(25);
  const [panInput, setPanInput] = useState('');
  const [tiltInput, setTiltInput] = useState('');
  const syncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const parseTurretResponse = useCallback((data: TurretState) => {
    setTurret(prev => ({
      pan: data.pan_us ?? data.pan ?? prev.pan,
      tilt: data.tilt_us ?? data.tilt ?? prev.tilt,
      laser: data.laser ?? prev.laser,
      connected: data.connected ?? true,
    }));
  }, []);

  const doRefresh = useCallback(async () => {
    const data = await fetchState();
    if (data) {
      parseTurretResponse({ ...data, connected: true });
    } else {
      setTurret(prev => ({ ...prev, connected: false }));
    }
  }, [parseTurretResponse]);

  useEffect(() => {
    setTimeout(doRefresh, 1500);
    syncIntervalRef.current = setInterval(doRefresh, 5000);
    return () => { if (syncIntervalRef.current) clearInterval(syncIntervalRef.current); };
  }, [doRefresh]);

  const handleNudge = useCallback(async (panDelta: number, tiltDelta: number) => {
    const data = await sendNudge(panDelta, tiltDelta);
    if (data) parseTurretResponse(data);
  }, [parseTurretResponse]);

  const handleCalibrate = useCallback(async () => {
    const pv = panInput !== '' ? Math.max(TURRET_CONST.PAN_MIN, Math.min(TURRET_CONST.PAN_MAX, parseInt(panInput))) : undefined;
    const tv = tiltInput !== '' ? Math.max(TURRET_CONST.TILT_MIN, Math.min(TURRET_CONST.TILT_MAX, parseInt(tiltInput))) : undefined;
    if (pv === undefined && tv === undefined) return;
    const data = await sendCalibrate(pv, tv);
    if (data) parseTurretResponse(data);
    setPanInput(''); setTiltInput('');
  }, [panInput, tiltInput, parseTurretResponse]);

  const handleLaser = useCallback(async () => {
    const newState = !turret.laser;
    const data = await sendLaser(newState);
    if (data) parseTurretResponse(data);
    else setTurret(prev => ({ ...prev, laser: newState }));
  }, [turret.laser, parseTurretResponse]);

  const handleReset = useCallback(async () => {
    const data = await sendReset();
    if (data) parseTurretResponse(data);
    else setTurret(prev => ({ ...prev, pan: TURRET_CONST.PAN_CENTER, tilt: TURRET_CONST.TILT_CENTER, laser: false }));
  }, [parseTurretResponse]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      switch (e.key) {
        case 'ArrowLeft': e.preventDefault(); handleNudge(-stepSize, 0); break;
        case 'ArrowRight': e.preventDefault(); handleNudge(+stepSize, 0); break;
        case 'ArrowUp': e.preventDefault(); handleNudge(0, +stepSize); break;
        case 'ArrowDown': e.preventDefault(); handleNudge(0, -stepSize); break;
        case 'l': case 'L': handleLaser(); break;
        case 'r': case 'R': handleReset(); break;
        case '[': setStepSize(prev => (STEP_OPTIONS.filter(v => v < prev).pop() ?? 10) as StepOption); break;
        case ']': setStepSize(prev => (STEP_OPTIONS.filter(v => v > prev).shift() ?? 100) as StepOption); break;
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [stepSize, handleNudge, handleLaser, handleReset]);

  const tiltPct = ((turret.tilt - TURRET_CONST.TILT_MIN) / (TURRET_CONST.TILT_MAX - TURRET_CONST.TILT_MIN)) * 100;
  const panPct = ((turret.pan - TURRET_CONST.PAN_MIN) / (TURRET_CONST.PAN_MAX - TURRET_CONST.PAN_MIN)) * 100;

  return (
    <div className="rounded-2xl border bg-card overflow-hidden" style={{ borderColor: 'rgba(250,204,21,0.25)' }}>
      {/* Header */}
      <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'rgba(250,204,21,0.15)', background: 'rgba(250,204,21,0.04)' }}>
        <div className="flex items-center gap-2.5">
          <Crosshair className="h-4 w-4" style={{ color: '#facc15' }} />
          <span className="font-display font-bold text-sm" style={{ color: '#facc15' }}>Laser Turret Calibration</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className={`h-2 w-2 rounded-full flex-shrink-0 ${turret.connected ? 'bg-primary animate-pulse' : 'bg-destructive'}`} />
          <span style={{ color: turret.connected ? 'rgba(74,222,128,0.7)' : 'rgba(248,113,113,0.7)' }}>
            {turret.connected ? 'COM5 Connected' : 'Not connected'}
          </span>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Readout */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Pan µs (Pin 5)', val: turret.pan + 'µs', sub: '600–2400 · Center=1500', accent: '#facc15' },
            { label: 'Tilt µs (Pin 3)', val: turret.tilt + 'µs', sub: '±15° · 1835–2165', accent: '#facc15' },
            { label: 'Laser', val: turret.laser ? 'ON' : 'OFF', sub: 'Pin 7', accent: turret.laser ? '#f87171' : '#475569' },
          ].map(b => (
            <div key={b.label} className="rounded-xl border border-border bg-muted/20 text-center p-3">
              <div className="text-[0.6rem] uppercase tracking-widest text-muted-foreground mb-1">{b.label}</div>
              <div className="text-xl font-bold font-mono" style={{ color: b.accent }}>{b.val}</div>
              <div className="text-[0.6rem] text-muted-foreground mt-1">{b.sub}</div>
            </div>
          ))}
        </div>

        {/* Progress bars */}
        <div className="space-y-2 text-xs font-mono">
          <div>
            <div className="flex justify-between mb-1 text-muted-foreground">
              <span>Pan</span><span>{turret.pan}µs</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${panPct}%`, background: 'linear-gradient(90deg,#854d0e,#facc15)' }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1 text-muted-foreground">
              <span>Tilt</span><span>{turret.tilt}µs</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${tiltPct}%`, background: 'linear-gradient(90deg,#854d0e,#facc15)' }} />
            </div>
          </div>
        </div>

        {/* Step size selector */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground font-mono">Step (µs):</span>
          {STEP_OPTIONS.map(v => (
            <button
              key={v}
              onClick={() => setStepSize(v)}
              className="px-3 py-1 rounded-lg text-xs font-bold transition-all duration-200 border font-mono"
              style={stepSize === v
                ? { background: 'rgba(250,204,21,0.12)', borderColor: 'rgba(250,204,21,0.5)', color: '#facc15' }
                : { background: 'transparent', borderColor: 'rgba(250,204,21,0.2)', color: 'hsl(var(--muted-foreground))' }
              }
            >{v}</button>
          ))}
        </div>

        {/* Nudge controls */}
        <div className="grid grid-cols-2 gap-4">
          {/* Pan */}
          <div className="rounded-xl border border-border bg-muted/10 p-3">
            <div className="text-center text-xs font-mono text-muted-foreground mb-3 uppercase tracking-wider">⟷ Pan — Pin 5</div>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => handleNudge(-stepSize, 0)}
                title="Pan Left"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold transition-all hover:scale-110 active:scale-95"
                style={{ background: 'rgba(250,204,21,0.06)', border: '1px solid rgba(250,204,21,0.25)', color: '#facc15' }}
              >◀</button>
              <div className="text-sm font-bold font-mono min-w-[60px] text-center" style={{ color: '#facc15' }}>{turret.pan}µs</div>
              <button
                onClick={() => handleNudge(+stepSize, 0)}
                title="Pan Right"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold transition-all hover:scale-110 active:scale-95"
                style={{ background: 'rgba(250,204,21,0.06)', border: '1px solid rgba(250,204,21,0.25)', color: '#facc15' }}
              >▶</button>
            </div>
          </div>

          {/* Tilt */}
          <div className="rounded-xl border border-border bg-muted/10 p-3">
            <div className="text-center text-xs font-mono text-muted-foreground mb-3 uppercase tracking-wider">↕ Tilt — Pin 3 · ±15°</div>
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={() => handleNudge(0, +stepSize)}
                title="Tilt Up"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold transition-all hover:scale-110 active:scale-95"
                style={{ background: 'rgba(250,204,21,0.06)', border: '1px solid rgba(250,204,21,0.25)', color: '#facc15' }}
              >▲</button>
              <div className="text-sm font-bold font-mono min-w-[60px] text-center" style={{ color: '#facc15' }}>{turret.tilt}µs</div>
              <button
                onClick={() => handleNudge(0, -stepSize)}
                title="Tilt Down"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold transition-all hover:scale-110 active:scale-95"
                style={{ background: 'rgba(250,204,21,0.06)', border: '1px solid rgba(250,204,21,0.25)', color: '#facc15' }}
              >▼</button>
            </div>
          </div>
        </div>

        {/* Direct µs input */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-mono text-muted-foreground w-12 flex-shrink-0">Pan µs</label>
            <input
              type="number"
              min={600} max={2400}
              placeholder="600–2400"
              value={panInput}
              onChange={e => setPanInput(e.target.value)}
              className="flex-1 min-w-0 bg-muted/20 border border-border rounded-lg px-3 py-1.5 text-sm font-mono text-foreground outline-none focus:border-warning/50 transition-colors"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-mono text-muted-foreground w-12 flex-shrink-0">Tilt µs</label>
            <input
              type="number"
              min={1835} max={2165}
              placeholder="1835–2165"
              value={tiltInput}
              onChange={e => setTiltInput(e.target.value)}
              className="flex-1 min-w-0 bg-muted/20 border border-border rounded-lg px-3 py-1.5 text-sm font-mono text-foreground outline-none focus:border-warning/50 transition-colors"
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={handleCalibrate}
            className="flex-1 min-w-[80px] font-bold text-xs"
            style={{ background: 'linear-gradient(135deg,#854d0e,#facc15)', color: '#0a0f1e' }}
          >
            <Crosshair className="h-3.5 w-3.5 mr-1.5" />
            Set µs
          </Button>
          <Button
            size="sm"
            onClick={handleLaser}
            variant="outline"
            className={`flex-1 min-w-[80px] font-bold text-xs transition-all ${turret.laser ? 'border-red-500/70 bg-red-500/25 text-red-400' : 'border-red-500/30 bg-red-500/10 text-red-400'}`}
          >
            <Zap className="h-3.5 w-3.5 mr-1.5" />
            {turret.laser ? '🔴 Laser ON' : '⚫ Laser OFF'}
          </Button>
          <Button size="sm" variant="outline" onClick={handleReset} className="flex-1 min-w-[80px] font-bold text-xs gap-1">
            <RotateCcw className="h-3.5 w-3.5" /> Centre
          </Button>
          <Button size="sm" variant="outline" onClick={doRefresh} className="flex-1 min-w-[80px] font-bold text-xs gap-1 border-blue-500/30 text-blue-400 hover:bg-blue-500/10">
            <RefreshCw className="h-3.5 w-3.5" /> Sync
          </Button>
        </div>

        {/* Keyboard hint */}
        <div className="text-center text-[0.65rem] text-muted-foreground leading-relaxed font-mono">
          Keyboard:&nbsp;
          {['←', '→'].map(k => <kbd key={k} className="px-1.5 py-0.5 rounded bg-muted border border-border mx-0.5">{k}</kbd>)}&nbsp;Pan&nbsp;&nbsp;
          {['↑', '↓'].map(k => <kbd key={k} className="px-1.5 py-0.5 rounded bg-muted border border-border mx-0.5">{k}</kbd>)}&nbsp;Tilt&nbsp;&nbsp;
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border mx-0.5">L</kbd>&nbsp;Laser&nbsp;&nbsp;
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border mx-0.5">R</kbd>&nbsp;Reset&nbsp;&nbsp;
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border mx-0.5">[</kbd>
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border mx-0.5">]</kbd>&nbsp;Step
        </div>
      </div>
    </div>
  );
};

export default TurretCalibration;
