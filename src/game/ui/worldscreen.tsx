'use client';
// Explorable 3D world screen — runs any of the nine worlds (WorldEngine) or
// the original Paradise Island (IslandEngine) with HUD, joystick, dialogs,
// college schedule modes, held cups & interactions.
import React, { useEffect, useRef, useState } from 'react';
import { IslandEngine } from '../island';
import { WorldEngine } from '../worldEngine';
import { buildWorldConfig } from '../worlds9';
import { useStore } from '../store';
import { audio } from '../audio';
import { BIRTHDAY_MESSAGE } from '../data/config';
import { worldById, WorldMode } from '../data/worlds';
import { outfitById } from '../data/characters';

interface DialogState { name: string; lines: string[]; idx: number; npcId?: string }

const MAPS: Record<string, string> = {
  jyothi: '/assets/maps/jyothi_map.png',
  gec: '/assets/maps/gec_map.png',
  huggamug: '/assets/maps/cafe_map.png',
  mansion: '/assets/maps/mansion_map.png'
};

export function WorldScreen({ world }: { world?: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<IslandEngine | WorldEngine | null>(null);
  const save = useStore(s => s.save);
  const settings = useStore(s => s.settings);
  const patchSave = useStore(s => s.patchSave);
  const setScreen = useStore(s => s.setScreen);
  const setWorld = useStore(s => s.setWorld);
  const activeWorld = useStore(s => s.activeWorld);
  const award = useStore(s => s.award);
  const showToast = useStore(s => s.showToast);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [zone, setZone] = useState('Sishna World');
  const [mapOpen, setMapOpen] = useState(false);
  const mapUrl = MAPS[world || ''] || '';
  const [minimap, setMinimap] = useState({ x: 0, z: 0, yaw: 0 });
  const [birthdayWin, setBirthdayWin] = useState(false);
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const collectedRef = useRef(new Set<string>(Object.keys(save.collectibles)));
  const talkedRef = useRef(new Set<string>(Object.keys(save.talkedTo)));

  const worldDef = activeWorld ? worldById(activeWorld) : undefined;
  const isParadise = !activeWorld || (activeWorld as string) === 'paradise';
  const modes = (!isParadise && worldDef?.modes) || null;
  const [mode, setMode] = useState<WorldMode | null>(null);

  // player look URL from saved appearance (custom creator look wins)
  const playerUrl = React.useMemo(() => {
    const custom = (save.appearance as { custom?: import('../data/characters').HumanLook | null }).custom;
    if (custom) {
      return `human:sishna?l=${encodeURIComponent(JSON.stringify(custom))}`;
    }
    const o = outfitById(save.appearance.outfit);
    const q = new URLSearchParams({
      skin: String(save.appearance.skin),
      hair: String(save.appearance.hair),
      top: String(o.top),
      bottom: String(o.bottom),
      footwear: String(o.footwear ?? 0x8a5a3a),
      outfit: o.kind,
      height: String(1.62 * (save.appearance.height || 1))
    });
    return `human:sishna?${q.toString()}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    // WebGL availability check with a useful error message
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      setError('WebGL is not available in this browser, so the 3D world cannot start. Please try Chrome, Edge or Firefox with hardware acceleration enabled.');
      return;
    }

    const onPickup = (kind: string, id: string, value: number) => {
      collectedRef.current.add(id);
      patchSave(s => {
        s.collectibles[id] = true;
        if (kind === 'coin') s.profile.coins += value;
        if (kind === 'gem') s.profile.gems += 1;
        if (kind === 'coin' || kind === 'gem') s.profile.xp += value / 2;
      });
      if (kind === 'gem') award('gem_1');
      if (useStore.getState().save.profile.coins >= 100) award('coins_100');
    };

    let engine: IslandEngine | WorldEngine | null = null;
    try {
      if (isParadise) {
        engine = new IslandEngine(canvasRef.current, {
          collected: collectedRef.current,
          talkedTo: talkedRef.current,
          birthdayMode: true,
          aswinCompanion: save.companionAswin,
          quality: settings.quality,
          sensitivity: settings.sensitivity,
          onPrompt: (p) => setPrompt(p),
          onDialog: (npcId, name, lines) => setDialog({ npcId, name, lines, idx: 0 }),
          onPickup: onPickup as never,
          onZone: (name) => { setZone(name); showToast(`Now entering ${name}`, '📍'); },
          onMinimap: (x, z, yaw) => setMinimap({ x, z, yaw })
        }, {
          playerUrl,
          aswinCompanion: save.companionAswin
        });
        engineRef.current = engine;
        setReady(true);
        setZone('Paradise Island');
        award('first_steps');
        const stars = useStore.getState().save.birthdayStars;
        if (stars.length >= 7) setBirthdayWin(true);
      } else {
        const config = buildWorldConfig(activeWorld as never);
        engine = new WorldEngine(canvasRef.current, config, {
          quality: settings.quality,
          sensitivity: settings.sensitivity,
          startMode: modes ? 'class' : null,
          onPrompt: (p) => setPrompt(p),
          onDialog: (npcId, name, lines) => {
            setDialog({ npcId, name, lines, idx: 0 });
            patchSave(s => {
              s.npcMet[npcId] = true;
              s.talkedTo[npcId] = true;
            });
          },
          onPickup: onPickup as never,
          onZone: (name) => { setZone(name); showToast(`Now entering ${name}`, '📍'); },
          onMinimap: (x, z, yaw) => setMinimap({ x, z, yaw }),
          onAction: (action) => {
            if (action === 'lemon_tea') {
              showToast('Lemon tea! Warm and perfect. ☕', '🍵');
              patchSave(s => { s.profile.coins -= 0; s.interactions['lemon_tea'] = true; });
              award('social');
            } else if (action === 'dance_on_stage') {
              engine?.celebrate();
              showToast('What a performance! The crowd loves you!', '🎭');
              patchSave(s => { s.profile.xp += 10; s.interactions['stage'] = true; });
            } else if (action === 'make_a_wish') {
              showToast('Your wish floats up with the stars ✨', '🌟');
              patchSave(s => { s.interactions['wish'] = true; s.profile.xp += 5; });
            }
          },
          onModeChanged: (m) => setMode(m)
        }, {
          collected: collectedRef.current,
          talkedTo: talkedRef.current,
          playerUrl,
          aswinCompanion: save.companionAswin
        });
        engineRef.current = engine;
        setReady(true);
        setZone(config.name);
        patchSave(s => { s.worldVisits[activeWorld!] = (s.worldVisits[activeWorld!] || 0) + 1; });
        showToast(`Welcome to ${config.name}`, '🗺️');
      }
    } catch (err) {
      console.error('[worldscreen] engine failed to start', err);
      setError('Something went wrong while starting this world. Please refresh the page and try again.');
      return;
    }
    return () => {
      (engine as { dispose?: () => void } | null)?.dispose?.();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorld]);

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

  const changeMode = (m: WorldMode) => {
    audio.click();
    const e = engineRef.current as unknown as { setMode?: (m: WorldMode) => void } | null;
    e?.setMode?.(m);
    setMode(m);
    const label = worldDef?.modeNames?.[m] || m;
    showToast(`Time: ${label}`, '🕰️');
  };

  if (error) {
    return (
      <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_loading.webp')" }}>
        <div className="screen-veil" />
        <div className="panel" style={{ padding: 26, maxWidth: 460, textAlign: 'center' }}>
          <h2>Cannot start this world</h2>
          <p style={{ opacity: 0.9 }}>{error}</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="gbtn gbtn-primary" onClick={() => window.location.reload()}>RETRY</button>
            <button className="gbtn gbtn-secondary" onClick={() => { setWorld(null); setScreen('worldselect'); }}>WORLDS</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-root">
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      {!ready && (
        <div className="loading-screen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/ui/frames/logo_sishna.webp" alt="Loading" className="loading-logo" />
          <div className="loading-bar"><div className="fill" style={{ width: '70%' }} /></div>
          <div className="loading-tip">Building {worldDef?.name || 'Paradise Island'}…</div>
        </div>
      )}
      {/* MAP VIEWER */}
      {mapOpen && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 40, background: 'rgba(8,10,24,0.82)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }} onClick={() => setMapOpen(false)}>
          <div style={{ color: '#ffd9f0', fontWeight: 800, letterSpacing: 2 }}>MAP — {(world || '').toUpperCase()}</div>
          {mapUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mapUrl} alt="world map" style={{ maxWidth: '92vw', maxHeight: '72vh', borderRadius: 14, border: '2px solid rgba(255,217,240,0.4)' }} />
          ) : (
            <div style={{ color: '#ffd9f0' }}>No map available for this world yet.</div>
          )}
          <button className="gbtn gbtn-primary" onClick={() => setMapOpen(false)}>CLOSE MAP</button>
        </div>
      )}
      {/* HUD */}
      <div className="hud">
        <div className="hud-top">
          <button className="hud-chip" aria-label="world map" onClick={() => setMapOpen(true)}>🗺️</button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="hud-chip hud-back" aria-label="back to worlds" onClick={() => { setWorld(null); setScreen('worldselect'); }}>◀</button>
            <div className="hud-chip hud-zone">📍 {zone}</div>
            <div className="hud-chip">🪙 {save.profile.coins}</div>
            <div className="hud-chip">💎 {save.profile.gems}</div>
            {isParadise && <div className="hud-chip">⭐ {save.birthdayStars.length}/7</div>}
          </div>
          {modes && (
            <div className="mode-chips" role="tablist" aria-label="college time of day">
              {modes.map(m => (
                <button key={m} role="tab" aria-selected={mode === m}
                  className={`mode-chip ${mode === m ? 'mode-active' : ''}`}
                  onClick={() => changeMode(m)}>
                  {worldDef?.modeNames?.[m] || m}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="hud-buttons">
          {settings.showMinimap && (
            <svg className="minimap" viewBox="-100 -100 200 200" aria-label="minimap">
              <circle r="88" fill="rgba(14,26,56,0.85)" stroke="rgba(245,196,81,0.5)" />
              <circle r="62" fill="rgba(53,208,186,0.28)" />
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
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => { setWorld(null); setScreen('menu'); }}>MAIN MENU</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('arcade')}>ARCADE</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('settings')}>SETTINGS</button>
            </div>
          </div>
        </div>
      )}

      {/* birthday complete cinematic (Paradise Island) */}
      {birthdayWin && isParadise && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: 30 }}>🎂 {BIRTHDAY_MESSAGE.title} 🎂</h2>
            <p style={{ whiteSpace: 'pre-line' }}>{BIRTHDAY_MESSAGE.body}</p>
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={() => setBirthdayWin(false)}>KEEP EXPLORING</button>
              <button className="gbtn gbtn-secondary" onClick={() => setScreen('surprise')}>OPEN ASWIN&apos;S SURPRISE</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
