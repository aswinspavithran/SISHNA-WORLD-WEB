'use client';
// SISHNA WORLD — login screen + live 3D character preview
// Player login is the primary flow. Developer access is a small, discreet
// icon in the extreme top-right corner (PHASE 4) with a tooltip and a
// protected panel — never a large button.
import React, { useEffect, useRef, useState } from 'react';
import type * as ThreeNS from 'three';
import { GameCharacter } from '../character';
import { useStore } from '../store';

// ---------- reusable 3D character preview ----------
export function CharPreview({ url, className, spin = false, height = 1.62, framing = 'full' }: {
  url: string; className?: string; spin?: boolean; height?: number; framing?: 'full' | 'head';
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{ stop: () => void; dispose: () => void } | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    let raf = 0;
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      try {
      const THREE = await import('three');
      const canvas = ref.current;
      if (!canvas || disposed) return;
      let renderer: ThreeNS.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch {
        return; // WebGL unavailable — preview simply stays blank
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      const scene = new THREE.Scene();
      try {
        const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.4;
        pmrem.dispose();
      } catch { /* environment lighting is optional polish */ }
      const cam = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
      if (framing === 'head') {
        // head center sits at ≈0.785 × height on the parametric rig
        cam.position.set(0, height * 0.92, 0.62);
        cam.lookAt(0, height * 0.92, 0);
      } else {
        cam.position.set(0, height * 0.64, 2.2);
        cam.lookAt(0, height * 0.55, 0);
      }
      const key = new THREE.DirectionalLight(0xfff2d8, 2.2);
      key.position.set(2, 3, 4);
      const fill = new THREE.DirectionalLight(0xa8c8ff, 0.9);
      fill.position.set(-3, 2, 2);
      const rim = new THREE.DirectionalLight(0xffd0a0, 1.2);
      rim.position.set(0, 3, -4);
      scene.add(key, fill, rim, new THREE.AmbientLight(0xffffff, 0.35));
      const char = new GameCharacter('Sishna', url, () => { char.play('Idle', 0.1); });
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
      const clock = new THREE.Clock();
      const loop = () => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        const dt = clock.getDelta();
        if (spin) char.root.rotation.y += dt * 0.5;
        char.update(dt);
        renderer.render(scene, cam);
      };
      // draw one frame immediately so the canvas is never blank if rAF is
      // throttled (background tab), then continue the live loop
      resize();
      renderer.render(scene, cam);
      const dbg = canvas as HTMLCanvasElement & { dataset: DOMStringMap };
      dbg.dataset.ok = '1';
      dbg.dataset.rootChildren = String(char.root.children.length);
      const bbox = new THREE.Box3().setFromObject(char.root);
      dbg.dataset.h = `${bbox.min.y.toFixed(2)}..${bbox.max.y.toFixed(2)}`;
      dbg.dataset.cam = cam.position.toArray().map(v => v.toFixed(2)).join(',');
      loop();
      cleanup = () => { ro.disconnect(); char.dispose(); renderer.dispose(); };
      } catch (err) {
        const canvas = ref.current;
        if (canvas) (canvas as HTMLCanvasElement & { dataset: DOMStringMap }).dataset.err = String(err);
      }
    })();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup();
    };
  }, [url, spin, height, framing]);

  return <canvas ref={ref} className={className} aria-label="3D character preview" />;
}

// ---------- tiny top-right developer icon (PHASE 4) ----------
function DevIcon({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="dev-icon"
      onClick={onClick}
      aria-label="Developer Access"
      data-tooltip="Developer Access"
      type="button"
    >
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="8 6 3 12 8 18" />
        <polyline points="16 6 21 12 16 18" />
        <line x1="13.5" y1="5" x2="10.5" y2="19" />
      </svg>
    </button>
  );
}

function DevPanel({ onClose }: { onClose: () => void }) {
  const login = useStore(s => s.login);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'dev', password })
      });
      const data = await res.json() as { ok: boolean; token?: string; error?: string };
      if (data.ok && data.token) {
        login('dev', 'Aswin', data.token);
      } else {
        setError(data.error || 'Wrong password');
        setPassword('');
      }
    } catch {
      setError('Could not reach the server. Check your connection.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dev-veil" onClick={onClose}>
      <form className="dev-panel" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <div className="dev-title">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <polyline points="8 6 3 12 8 18" /><polyline points="16 6 21 12 16 18" />
          </svg>
          Developer Access
        </div>
        <input
          ref={inputRef}
          type="password"
          className="login-input"
          placeholder="Developer password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          autoComplete="off"
        />
        {error && <div className="login-error" role="alert">{error}</div>}
        <div className="dev-actions">
          <button className="gbtn gbtn-secondary dev-btn" type="button" onClick={onClose}>Cancel</button>
          <button className="gbtn gbtn-primary dev-btn" type="submit" disabled={busy}>
            {busy ? 'Checking…' : 'Unlock'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------- main login screen: cinematic fantasy + five-digit glass keypad ----------
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function Login() {
  const login = useStore(s => s.login);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [shake, setShake] = useState(false);
  const [bgOk, setBgOk] = useState(true);
  const [fireflies, setFireflies] = useState<{ l: number; t: number; d: number; s: number }[]>([]);

  useEffect(() => {
    const n = Array.from({ length: 26 }, () => ({
      l: Math.random() * 100,
      t: 8 + Math.random() * 88,
      d: 5 + Math.random() * 9,
      s: 1.6 + Math.random() * 2.6
    }));
    setFireflies(n);
  }, []);

  const submit = async (pass?: string) => {
    const pw = pass ?? code;
    if (pw.length !== 5 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'player', password: pw })
      });
      const data = await res.json() as { ok: boolean; token?: string; error?: string };
      if (data.ok && data.token) {
        login('player', 'Sishna', data.token);
      } else {
        setError(data.error || 'That code did not open the gate. Try again.');
        setCode('');
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
    } catch {
      setError('Could not reach the server. Check your connection.');
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const press = (d: string) => {
    if (busy) return;
    setError(null);
    const next = (code + d).slice(0, 5);
    setCode(next);
    if (next.length === 5) setTimeout(() => submit(next), 260);
  };

  return (
    <div className="screen login-screen">
      {bgOk && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/assets/art/login_bg.png"
          alt=""
          className="login-bg"
          onError={() => setBgOk(false)}
        />
      )}
      <div className="login-tint" />
      <div className="fireflies" aria-hidden="true">
        {fireflies.map((f, i) => (
          <span key={i} style={{ left: `${f.l}%`, top: `${f.t}%`, animationDuration: `${f.d}s`, width: f.s, height: f.s }} />
        ))}
      </div>
      {/* discreet developer access — extreme top-right corner */}
      <DevIcon onClick={() => setDevOpen(true)} />
      {devOpen && <DevPanel onClose={() => setDevOpen(false)} />}

      <div className="login-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/ui/frames/logo_sishna.webp" alt="SISHNA WORLD" className="logo-img" />
        <div className="login-tagline">A World of Endless Little Adventures</div>
        <CharPreview url="/assets/characters/Sishna_HD.glb" className="login-preview" height={1.62} />

        <div className={`login-glass${shake ? ' shake' : ''}`}>
          <div className="login-label">Enter the world, Sishna</div>
          <div className={`code-slots${code.length === 5 ? ' full' : ''}`} aria-label="access code">
            {[0, 1, 2, 3, 4].map(i => (
              <span key={i} className={`code-slot${i < code.length ? ' on' : ''}`}>
                {i < code.length ? '•' : ''}
              </span>
            ))}
          </div>
          {error && <div className="login-error" role="alert">{error}</div>}
          <div className="keypad">
            {DIGITS.map(d => (
              <button key={d} className="key" type="button" onClick={() => press(d)} disabled={busy}>
                {d}
              </button>
            ))}
            <button className="key key-fn" type="button" onClick={() => { setCode(''); setError(null); }} disabled={busy} aria-label="clear">
              C
            </button>
            <button className="key" type="button" onClick={() => press('0')} disabled={busy}>0</button>
            <button className="key key-fn" type="button" onClick={() => { setCode(code.slice(0, -1)); setError(null); }} disabled={busy} aria-label="backspace">
              ⌫
            </button>
          </div>
          <button
            className="gbtn gbtn-primary login-btn"
            type="button"
            disabled={code.length !== 5 || busy}
            onClick={() => submit()}
          >
            {busy ? 'OPENING…' : 'ENTER WORLD'}
          </button>
        </div>
        <div className="login-hint">Five-digit access code · Created with care by Aswin</div>
      </div>
    </div>
  );
}
