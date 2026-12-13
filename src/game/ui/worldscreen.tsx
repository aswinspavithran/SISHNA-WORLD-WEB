'use client';
// Explorable 3D Paradise Island screen with HUD, joystick, dialogs & birthday stars
import React, { useEffect, useRef, useState } from 'react';
import { IslandEngine } from '../island';
import { useStore } from '../store';
import { audio } from '../audio';
import { BIRTHDAY_MESSAGE } from '../data/config';

interface DialogState { name: string; lines: string[]; idx: number; npcId?: string }

export function WorldScreen({ startZone }: { startZone?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<IslandEngine | null>(null);
  const save = useStore(s => s.save);
  const settings = useStore(s => s.settings);
  const patchSave = useStore(s => s.patchSave);
  const setScreen = useStore(s => s.setScreen);
  const award = useStore(s => s.award);
  const showToast = useStore(s => s.showToast);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [zone, setZone] = useState('Paradise Island');
  const [minimap, setMinimap] = useState({ x: 0, z: 0, yaw: 0 });
  const [birthdayWin, setBirthdayWin] = useState(false);
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const collectedRef = useRef(new Set<string>(Object.keys(save.collectibles)));
  const talkedRef = useRef(new Set(Object.keys(save.talkedTo)));
  const birthdayMode = true;

  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new IslandEngine(canvasRef.current, {
      collected: collectedRef.current,
      talkedTo: talkedRef.current,
      birthdayMode,
      aswinCompanion: save.companionAswin,
      quality: settings.quality,
      sensitivity: settings.sensitivity,
      onPrompt: (p) => setPrompt(p),
      onDialog: (npcId, name, lines) => setDialog({ npcId, name, lines, idx: 0 }),
      onPickup: (kind, id, value) => {
        collectedRef.current.add(id);
        patchSave(s => {
          s.collectibles[id] = true;
          if (kind === 'coin') s.profile.coins += value;
          if (kind === 'gem') s.profile.gems += 1;
          if (kind === 'coin' || kind === 'gem') s.profile.xp += value / 2;
        });
        if (kind === 'birthdayStar') {
          patchSave(s => { if (!s.birthdayStars.includes(id)) s.birthdayStars.push(id); });
          showToast('Birthday star found!', '⭐');
          audio.reward();
          if (Object.keys(useStore.getState().save.collectibles).length === 0) award('star_1');
          award('star_1');
          const count = useStore.getState().save.birthdayStars.length;
          if (count >= 7) {
            patchSave(s => { s.birthdayCompleted = true; });
            award('star_7');
            setBirthdayWin(true);
            audio.achievement();
            engine.celebrate();
            for (let i = 0; i < 6; i++) setTimeout(() => engine.launchFirework([0xff7788, 0xffd166, 0x6bd5ff, 0x9dff6b][i % 4]), i * 700);
          }
        } else if (kind === 'gem') {
          award('gem_1');
        }
        if (useStore.getState().save.profile.coins >= 100) award('coins_100');
      },
      onZone: (name) => { setZone(name); showToast(`Now entering ${name}`, '📍'); },
      onMinimap: (x, z, yaw) => setMinimap({ x, z, yaw })
    });
    engineRef.current = engine;
    setReady(true);
    award('first_steps');
    if (startZone) {
      // teleport near zone start after a moment
      setTimeout(() => setDialog({ name: 'Paradise Island', lines: [`Welcome to your adventure, Sishna!`, 'Walk with the joystick or WASD. Sprint with Shift. Jump with Space.', 'Find all 7 birthday stars hidden across the island!'], idx: 0 }), 600);
    }
    return () => { engine.dispose(); engineRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // pause when dialog or menu is open
  useEffect(() => {
    engineRef.current?.setPaused(!!dialog || menuOpen || birthdayWin);
  }, [dialog, menuOpen, birthdayWin]);

  // joystick
  const joyRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = joyRef.current;
    if (!el) return;
    let active = false;
    let cx = 0, cy = 0;
    const start = (e: PointerEvent) => {
      active = true;
      const r = el.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      move(e);
    };
    const move = (e: PointerEvent) => {
      if (!active) return;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const dist = Math.min(46, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * dist, ky = Math.sin(ang) * dist;
      if (knobRef.current) knobRef.current.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
      engineRef.current?.setJoystick(Math.cos(ang) * (dist / 46), Math.sin(ang) * (dist / 46), true);
    };
    const end = () => {
      active = false;
      if (knobRef.current) knobRef.current.style.transform = 'translate(-50%,-50%)';
      engineRef.current?.setJoystick(0, 0, false);
    };
    el.addEventListener('pointerdown', start);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    return () => {
      el.removeEventListener('pointerdown', start);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
    };
  }, []);

  const advanceDialog = () => {
    audio.click();
    if (!dialog) return;
    if (dialog.idx < dialog.lines.length - 1) setDialog({ ...dialog, idx: dialog.idx + 1 });
    else setDialog(null);
    if (dialog.npcId?.startsWith('npc_')) {
      patchSave(s => { s.talkedTo[dialog.npcId!] = true; });
      if (Object.keys(useStore.getState().save.talkedTo).length >= 5) award('social');
    }
  };

  return (
    <div className="app-root">
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      {/* HUD */}
      <div className="hud">
        <div className="hud-top">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div className="hud-chip hud-zone">📍 {zone}</div>
            <div className="hud-chip">⭐ {save.birthdayStars.length}/7</div>
            <div className="hud-chip">🪙 {save.profile.coins}</div>
            <div className="hud-chip">💎 {save.profile.gems}</div>
          </div>
        </div>
        <div className="hud-buttons">
          {settings.showMinimap && (
            <svg className="minimap" viewBox="-100 -100 200 200" aria-label="minimap">
              <circle r="88" fill="rgba(14,26,56,0.85)" stroke="rgba(245,196,81,0.5)" />
              <circle r="62" fill="rgba(53,208,186,0.28)" />
              {[
                ['village', -34, 26], ['forest', -52, -14], ['beach', 34, 40], ['peak', 8, -56],
                ['waterfall', -18, -30], ['ruins', 22, 6], ['sky', 56, -34], ['lighthouse', 62, 28]
              ].map(([id, zx, zz]) => (
                <circle key={String(id)} cx={Number(zx)} cy={Number(zz)} r="7" fill="rgba(255,214,102,0.9)" />
              ))}
              <g transform={`translate(${minimap.x}, ${minimap.z}) rotate(${(minimap.yaw * 180) / Math.PI})`}>
                <polygon points="0,-9 6,7 -6,7" fill="#ff7a8a" />
              </g>
            </svg>
          )}
          <button className="gbtn-circle" style={{ width: 52, height: 52, minWidth: 52, minHeight: 52, fontSize: 17 }} aria-label="pause menu" onClick={() => setMenuOpen(true)}>☰</button>
        </div>
        {prompt && (
          <button className="hud-prompt" onClick={() => engineRef.current?.interact()}>
            {prompt} — press E / tap
          </button>
        )}
        <div className="hud-bottom-right">
          <button className="gbtn-circle" aria-label="jump" onPointerDown={() => engineRef.current?.jump()}>⤒</button>
          <button className="gbtn-circle" aria-label="sprint" style={{ fontSize: 15 }} onPointerDown={() => engineRef.current?.setSprintMobile(true)} onPointerUp={() => engineRef.current?.setSprintMobile(false)}>RUN</button>
          <button className="gbtn-circle" aria-label="interact" onPointerDown={() => engineRef.current?.interact()}>E</button>
        </div>
        {/* virtual joystick */}
        <div className="joystick" ref={joyRef}>
          <div className="knob" ref={knobRef} />
        </div>
      </div>

      {/* dialog */}
      {dialog && (
        <div className="dialog">
          <div className="panel" style={{ padding: '22px 26px', maxHeight: '44vh' }}>
            <div className="d-name">{dialog.name}</div>
            <div className="d-text">{dialog.lines[dialog.idx]}</div>
            <div className="d-actions">
              <button className="gbtn gbtn-primary" onClick={advanceDialog}>
                {dialog.idx < dialog.lines.length - 1 ? 'NEXT ▶' : 'CLOSE'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* pause menu */}
      {menuOpen && (
        <div className="surprise-veil" onClick={() => setMenuOpen(false)}>
          <div className="panel" onClick={e => e.stopPropagation()}>
            <h2>PAUSED</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
              <button className="gbtn gbtn-primary" style={{ width: 260 }} onClick={() => setMenuOpen(false)}>RESUME</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('menu')}>MAIN MENU</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('arcade')}>ARCADE</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('settings')}>SETTINGS</button>
            </div>
          </div>
        </div>
      )}

      {/* birthday complete cinematic */}
      {birthdayWin && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: 30 }}>🎂 {BIRTHDAY_MESSAGE.title} 🎂</h2>
            <p style={{ whiteSpace: 'pre-line' }}>{BIRTHDAY_MESSAGE.body}</p>
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={() => setBirthdayWin(false)}>KEEP EXPLORING</button>
              <button className="gbtn gbtn-secondary" onClick={() => setScreen('surprise')}>OPEN ASWIN'S SURPRISE</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
