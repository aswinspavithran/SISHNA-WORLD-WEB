'use client';
// SISHNA WORLD — login screen + live 3D character preview component
import React, { useEffect, useRef, useState } from 'react';
import { GameCharacter } from '../character';
import { GAME } from '../data/config';

// ---------- reusable 3D character preview ----------
export function CharPreview({ url, className, spin = true, height = 1.62 }: {
  url: string; className?: string; spin?: boolean; height?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{ stop: () => void; dispose: () => void } | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    let raf = 0;
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const THREE = await import('three');
      const canvas = ref.current;
      if (!canvas || disposed) return;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
      cam.position.set(0, height * 0.62, 3.4);
      cam.lookAt(0, height * 0.52, 0);
      const key = new THREE.DirectionalLight(0xfff2d8, 2.2);
      key.position.set(2, 3, 4);
      const fill = new THREE.DirectionalLight(0xa8c8ff, 0.9);
      fill.position.set(-3, 2, 2);
      const rim = new THREE.DirectionalLight(0xffd0a0, 1.2);
      rim.position.set(0, 3, -4);
      scene.add(key, fill, rim, new THREE.AmbientLight(0xffffff, 0.35));
      const char = new GameCharacter('preview', url, () => { char.play('Idle', 0.1); });
      scene.add(char.root);
      const resize = () => {
        const r = canvas.getBoundingClientRect();
        if (r.width === 0) return;
        renderer.setSize(r.width, r.height, false);
        cam.aspect = r.width / Math.max(1, r.height);
        cam.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      let last = performance.now();
      const loop = () => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        const now = performance.now();
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (spin) char.root.rotation.y += dt * 0.6;
        char.update(dt);
        renderer.render(scene, cam);
      };
      loop();
      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        renderer.dispose();
      };
      stateRef.current = { stop: () => { disposed = true; }, dispose: cleanup };
    })();
    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  return <canvas ref={ref} className={className} style={{ width: '100%', height: '100%', display: 'block' }} />;
}

// ---------- login screen ----------
type Role = 'player' | 'dev' | null;

export function Login({ onDone }: { onDone: (role: 'player' | 'dev', name: string) => void }) {
  const [role, setRole] = useState<Role>(null);
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devDot, setDevDot] = useState(false);
  const [stars] = useState(() =>
    Array.from({ length: 34 }, (_, i) => ({
      left: `${(i * 37 + 13) % 100}%`, top: `${(i * 53 + 7) % 100}%`,
      d: 3 + (i % 5), delay: (i % 7) * 0.6
    })));

  const submit = async (r: 'player' | 'dev') => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: r, password })
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || 'Login failed');
        setBusy(false);
        return;
      }
      sessionStorage.setItem('sishna_session', data.token);
      sessionStorage.setItem('sishna_role', data.role);
      onDone(data.role, name.trim() || (data.role === 'dev' ? 'Developer' : 'Sishna'));
    } catch {
      setError('Could not reach the server. Try again.');
    }
    setBusy(false);
  };

  return (
    <div className="login-screen">
      {stars.map((s, i) => (
        <span key={i} className="login-star" style={{ left: s.left, top: s.top, animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }} />
      ))}
      {/* discreet developer access — top right */}
      <button
        aria-label="developer access"
        onClick={() => { setDevDot(v => !v); setRole('dev'); }}
        style={{
          position: 'absolute', top: 10, right: 12, width: 14, height: 14, borderRadius: '50%',
          background: devDot ? 'rgba(107,213,255,0.9)' : 'rgba(255,255,255,0.14)',
          border: '1px solid rgba(255,255,255,0.25)', cursor: 'pointer', zIndex: 5
        }}
        title="Developer access"
      />
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">{GAME.name}</div>
          <div className="login-tag">{GAME.tagline}</div>
        </div>
        <div className="login-body">
          <div className="login-char-wrap">
            <CharPreview url="/assets/characters/Sishna_V2.glb?v=3" />
            <div className="login-char-name">Sishna</div>
          </div>
          <div className="login-form">
            {role === null ? (
              <>
                <p className="login-hello">Who is entering the world today?</p>
                <button className="gbtn gbtn-primary" style={{ width: '100%' }}
                  onClick={() => { setRole('player'); setError(null); }}>
                  PLAYER ACCESS
                </button>
                <button className="gbtn gbtn-secondary" style={{ width: '100%' }}
                  onClick={() => { setRole('dev'); setError(null); }}>
                  DEVELOPER ACCESS
                </button>
              </>
            ) : (
              <>
                <p className="login-hello">{role === 'player' ? 'Player access — enter your password' : 'Developer console — enter the dev password'}</p>
                <input
                  className="login-input" type="password" placeholder="Password"
                  value={password} autoFocus
                  onChange={e => setPassword(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && password) void submit(role); }}
                />
                {role === 'player' && (
                  <input
                    className="login-input" placeholder="Your name (optional — Sishna is fine)"
                    value={name} onChange={e => setName(e.target.value)}
                  />
                )}
                {error && <div className="login-error">{error}</div>}
                <button className="gbtn gbtn-primary" style={{ width: '100%' }}
                  disabled={busy || !password}
                  onClick={() => void submit(role)}>
                  {busy ? 'CHECKING…' : 'ENTER SISHNA WORLD'}
                </button>
                <button className="login-back" onClick={() => { setRole(null); setError(null); }}>
                  ← back
                </button>
              </>
            )}
          </div>
        </div>
        <div className="login-foot">{GAME.credit}</div>
      </div>
    </div>
  );
}
