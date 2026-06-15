import { useState, useEffect } from "react";
import { Shield, MonitorDot, LogOut, Lock, Eye, EyeOff, Activity } from "lucide-react";
import StatsCard from "@/components/StatsCard";
import DetectionTable from "@/components/DetectionTable";
import { mockDetections } from "@/components/DetectionRecord";
import LiveDetection from "@/components/LiveDetection";
import TurretCalibration from "@/components/TurretCalibration";

/* ─── Login Gate ─────────────────────────────────────────── */
const LoginScreen = ({ onLogin }: { onLogin: () => void }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState(false);
  const [particles, setParticles] = useState<Array<{ id: number; left: number; delay: number; duration: number; size: number }>>([]);

  useEffect(() => {
    setParticles(
      Array.from({ length: 30 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 12,
        duration: 6 + Math.random() * 12,
        size: 1 + Math.random() * 3,
      }))
    );
  }, []);

  const handleLogin = () => {
    if (username === "admin" && password === "adwin") {
      setError(false);
      onLogin();
    } else {
      setError(true);
    }
  };

  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center p-5 overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, hsl(142,60%,45%), transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full opacity-8"
          style={{ background: 'radial-gradient(circle, hsl(38,90%,55%), transparent 70%)', filter: 'blur(60px)' }} />
      </div>

      {/* Particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {particles.map(p => (
          <div
            key={p.id}
            className="absolute rounded-full bg-primary opacity-0"
            style={{
              left: p.left + '%',
              width: p.size + 'px',
              height: p.size + 'px',
              animation: `floatUp ${p.duration}s ${p.delay}s linear infinite`,
            }}
          />
        ))}
      </div>

      {/* Login Card */}
      <div className="relative w-full max-w-md bg-card border border-border rounded-3xl p-10 shadow-2xl backdrop-blur-sm z-10"
        style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)' }}>
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/15 border border-primary/20 mb-4 text-3xl">
            🐒
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">MonkeyVision</h1>
          <p className="text-sm text-muted-foreground mt-1">Campus Security — Authorized Access Only</p>
        </div>

        {/* Fields */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              placeholder="admin"
              autoComplete="off"
              className="w-full bg-muted/20 border border-border rounded-xl px-4 py-3 text-foreground font-mono placeholder-muted-foreground outline-none transition-colors focus:border-primary/50"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                placeholder="••••••••"
                className="w-full bg-muted/20 border border-border rounded-xl px-4 py-3 pr-12 text-foreground font-mono placeholder-muted-foreground outline-none transition-colors focus:border-primary/50"
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p className="text-destructive text-sm text-center mb-4 font-mono">❌ Invalid credentials, please try again.</p>
        )}

        <button
          id="login-btn"
          onClick={handleLogin}
          className="w-full py-3.5 rounded-xl font-display font-bold text-primary-foreground transition-all hover:-translate-y-0.5 active:scale-[0.98]"
          style={{ background: 'linear-gradient(135deg, hsl(142,60%,35%), hsl(142,60%,50%))' }}
        >
          <Lock className="inline h-4 w-4 mr-2" />
          Sign In
        </button>

        <p className="text-center text-xs text-muted-foreground mt-6 font-mono uppercase tracking-widest">
          Security System v4.2
        </p>
      </div>

      <style>{`
        @keyframes floatUp {
          0%   { transform: translateY(100vh) scale(0); opacity: 0; }
          10%  { opacity: 0.6; }
          90%  { opacity: 0.3; }
          100% { transform: translateY(-10vh) scale(1); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

/* ─── Main Dashboard ─────────────────────────────────────── */
const Dashboard = ({ onLogout }: { onLogout: () => void }) => {
  const confirmed = mockDetections.filter(d => d.status === "confirmed").length;
  const reviewing = mockDetections.filter(d => d.status === "reviewing").length;
  const totalMonkeys = mockDetections.reduce((s, d) => s + d.monkeyCount, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-[600px] h-[300px] opacity-5"
          style={{ background: 'radial-gradient(ellipse, hsl(142,60%,45%), transparent 70%)', filter: 'blur(80px)' }} />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[300px] opacity-4"
          style={{ background: 'radial-gradient(ellipse, hsl(38,90%,55%), transparent 70%)', filter: 'blur(80px)' }} />
      </div>

      {/* Header nav */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/70 backdrop-blur-xl">
        <div className="container mx-auto flex items-center gap-3 px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 border border-primary/20 text-lg flex-shrink-0">
            🐒
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-foreground">MonkeyVision</h1>
            <p className="text-xs text-muted-foreground font-mono">College Campus Security System</p>
          </div>
          <div className="ml-auto flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-primary bg-primary/10 border border-primary/30 px-3 py-1.5 rounded-full">
              <MonitorDot className="h-3.5 w-3.5 animate-pulse" />
              LIVE
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-mono">Administrator</span>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 text-xs font-mono border border-border px-3 py-1.5 rounded-lg text-muted-foreground hover:bg-muted/30 hover:text-foreground transition-all"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 space-y-8 relative z-10">

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatsCard label="Total Detections" value={mockDetections.length} icon="📊" />
          <StatsCard label="Confirmed" value={confirmed} icon="✅" accent="primary" />
          <StatsCard label="Under Review" value={reviewing} icon="🔍" accent="warning" />
          <StatsCard label="Monkeys Spotted" value={totalMonkeys} icon="🐒" accent="danger" />
        </div>

        {/* Main 2-column layout */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Left: Live Camera + Detection (takes 2/3) */}
          <div className="xl:col-span-2 space-y-6">
            {/* Section label */}
            <div className="flex items-center gap-3">
              <div className="h-4 w-1 rounded-full bg-primary" />
              <h2 className="font-display text-lg font-semibold text-foreground">Live Detection</h2>
              <div className="flex-1 h-px bg-border" />
            </div>
            <LiveDetection />

            {/* Species info strip */}
            <div className="rounded-xl border border-primary/15 bg-primary/5 px-5 py-4 text-sm text-muted-foreground leading-relaxed font-mono">
              <strong className="text-primary">Detectable species:</strong> Macaque, Baboon, Langur, Marmoset, Spider Monkey, Howler Monkey, Capuchin, Squirrel Monkey, Patas, Proboscis, Colobus, Gelada, and more.
              &nbsp;&nbsp;Model: <strong className="text-foreground">Online Monkey Dataset (MobileNet Backbone)</strong> streamed via TensorFlow.js.
            </div>
          </div>

          {/* Right: Turret Calibration (takes 1/3) */}
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-4 w-1 rounded-full bg-warning" />
              <h2 className="font-display text-lg font-semibold text-foreground">Turret Control</h2>
              <div className="flex-1 h-px bg-border" />
            </div>
            <TurretCalibration />
          </div>
        </div>

        {/* Detection history table */}
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="h-4 w-1 rounded-full bg-accent" />
            <h2 className="font-display text-xl font-semibold text-foreground">Detection Records</h2>
            <div className="flex-1 h-px bg-border" />
            <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
              <Shield className="h-3.5 w-3.5" />
              {mockDetections.length} events
            </div>
          </div>
          <DetectionTable />
        </div>
      </main>
    </div>
  );
};

/* ─── Root: auth gate ────────────────────────────────────── */
const Index = () => {
  const [loggedIn, setLoggedIn] = useState(false);

  return loggedIn
    ? <Dashboard onLogout={() => setLoggedIn(false)} />
    : <LoginScreen onLogin={() => setLoggedIn(true)} />;
};

export default Index;
