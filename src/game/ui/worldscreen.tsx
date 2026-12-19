'use client';
// Explorable 3D world screen — runs any of the nine worlds (or Paradise Island)
// with HUD, joystick, dialogs, schedules (college modes), held cups & interactions
import React, { useEffect, useRef, useState } from 'react';
import { IslandEngine } from '../island';
import { WorldEngine, WorldCallbacks } from '../worldEngine';
import { buildWorldConfig } from '../worlds9';
import { useStore } from '../store';
import { audio } from '../audio';
import { BIRTHDAY_MESSAGE } from '../data/config';
import { worldById, WORLDS, WorldMode } from '../data/worlds';
import { outfitById } from '../data/characters';

interface DialogState { name: string; lines: string[]; idx: number; npcId?: string }

export function WorldScreen({ world, startZone }: { world?: string | null; startZone?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const islandRef = useRef<IslandEngine | null>(null);
  const worldRef = useRef<WorldEngine | null>(null);
  const save = useStore(s => s.save);
  const settings = useStore(s => s.settings);
  const patchSave = useStore(s => s.patchSave);
  const setScreen = useStore(s => s.setScreen);
  const activeWorld = useStore(s => s.activeWorld);
  const setWorld = useStore(s => s.setWorld);
  const award = useStore(s => s.award);
  const showToast = useStore(s => s.showToast);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [zone, setZone] = useState('Sishna World');
  const [minimap, setMinimap] = useState({ x: 0, z: 0, yaw: 0 });
  const [birthdayWin, setBirthdayWin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<WorldMode | null>(null);
  const collectedRef = useRef(new Set<string>(Object.keys(save.collectibles)));
  const talkedRef = useRef(new Set<string>(Object.keys(save.talkedTo)));
  const isParadise = !world || world === 'paradise';
  const wdef = worldById(world ?? '');
  const teaWorld = world === 'huggamug';

  useEffect(() => {
    if (!canvasRef.current) return;
    // mark the visit
    if (!isParadise && world) {
      patchSave(s => {
        s.worldVisits[world] = (s.worldVisits[world] ?? 0) + 1;
        if (Object.keys(s.worldVisits).length >= 9) s.achievements['nine_worlds'] = s.achievements['nine_worlds'] ?? Date.now();
      });
    }

    const onPickup = (kind: string, id: string, value: number) => {
      collectedRef.current.add(id);
      patchSave(s => {
        s.collectibles[id] = true;
        if (kind === 'coin') s.profile.coins += value;
        if (kind === 'gem') s.profile.gems += 1;
        if (kind === 'coin' || kind === 'gem') s.profile.xp += value / 2;
      });
      if (useStore.getState().save.profile.coins >= 100) award('coins_100');
      if (kind === 'gem') award('gem_1');
    };

    let disposed = false;
    if (isParadise) {
      const engine = new IslandEngine(canvasRef.current, {
        collected: collectedRef.current,
        talkedTo: talkedRef.current,
        birthdayMode: true,
        aswinCompanion: save.companionAswin,
        quality: settings.quality,
        sensitivity: settings.sensitivity,
        onPrompt: (p) => setPrompt(p),
        onDialog: (npcId, name, lines) => setDialog({ npcId, name, lines, idx: 0 }),
        onPickup,
        onZone: (name) => { setZone(name); showToast(`Now entering ${name}`, '📍'); },
        onMinimap: (x, z, yaw) => setMinimap({ x, z, yaw })
      });
      islandRef.current = engine;
      setZone('Paradise Island');
      award('first_steps');
      if (startZone) {
        setTimeout(() => setDialog({ name: 'Paradise Island', lines: [`Welcome to your adventure, Sishna!`, 'Walk with the joystick or WASD. Sprint with Shift. Jump with Space.', 'Find all 7 birthday stars hidden across the island!'], idx: 0 }), 600);
      }
      return () => { engine.dispose(); islandRef.current = null; };
    }

    // nine-world path
    if (!world || !worldById(world)) return;
    const cfg = buildWorldConfig(world as never, {
      aswinCompanion: save.companionAswin,
      playerTint: { kurta: outfitById(save.appearance.outfit).kurta, trousers: outfitById(save.appearance.outfit).trousers, hair: save.appearance.hair, skin: save.appearance.skin },
      playerHeight: save.appearance.height,
      mansionItems: world === 'dreammansion' ? Object.keys(save.mansion) : [],
      onAction: (action) => {
        if (action.startsWith('arcade:')) {
          setScreen('game', action.slice(7));
          return;
        }
        if (action === 'lemon_tea_done') {
          patchSave(s2 => { s2.profile.coins += 25; s2.profile.xp += 20; s2.interactions['lemon_tea'] = true; });
          showToast('Lemon tea finished! +25 coins', '🍵');
          audio.reward();
          award('lemon_tea');
        }
      }
    });
    setZone(cfg.name);
    audio.setMood(cfg.mood as never);
    const cbs: WorldCallbacks = {
      onPrompt: (p) => setPrompt(p),
      onDialog: (id, name, lines) => setDialog({ npcId: id, name, lines, idx: 0 }),
      onPickup,
      onZone: (name) => { setZone(name); showToast(`Now entering ${name}`, '📍'); },
      onToast: (text) => showToast(text, '💬'),
      talkedTo: talkedRef.current,
      quality: settings.quality,
      sensitivity: settings.sensitivity,
      aswinCompanion: save.companionAswin
    };
    const engine = new WorldEngine(canvasRef.current, cfg, cbs);
    worldRef.current = engine;
    // default college mode
    if (wdef?.modes?.length) {
      engine.setMode(wdef.modes[0]);
      setMode(wdef.modes[0]);
    }
    setDialog({
      name: wdef.name,
      lines: [wdef.description.slice(0, 120) + (wdef.description.length > 120 ? '…' : ''),
        wdef.modes?.length ? 'Use the MODE button (top right) to change the time of day.'
          : teaWorld ? 'Step to the counter and press E to order lemon tea.'
            : 'Explore! Press E near people and glowing spots.'],
      idx: 0
    });
    return () => { if (!disposed) engine.dispose(); worldRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world]);

  // pause when dialog or menu is open
  useEffect(() => {
    islandRef.current?.setPaused(!!dialog || menuOpen || birthdayWin);
    worldRef.current?.setPaused(!!dialog || menuOpen || birthdayWin);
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
      const eng = islandRef.current ?? worldRef.current;
      eng?.setJoystick?.(Math.cos(ang) * (dist / 46), Math.sin(ang) * (dist / 46), true);
    };
    const end = () => {
      active = false;
      if (knobRef.current) knobRef.current.style.transform = 'translate(-50%,-50%)';
      (islandRef.current ?? worldRef.current)?.setJoystick?.(0, 0, false);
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
    const isLast = dialog.idx >= dialog.lines.length - 1;
    if (isLast) setDialog(null);
    else setDialog({ ...dialog, idx: dialog.idx + 1 });
    if (dialog.npcId?.startsWith('npc_') || dialog.npcId?.match(/^[a-z_]+$/)) {
      patchSave(s => { s.talkedTo[dialog.npcId!] = true; s.npcMet[dialog.npcId!] = true; });
      if (Object.keys(useStore.getState().save.talkedTo).length >= 5) award('social');
    }
  };

  const changeMode = (m: WorldMode) => {
    setMode(m);
    worldRef.current?.setMode(m);
    audio.click();
    showToast(wdef?.modeNames?.[m] ?? m, '🕒');
  };

  return (
    <div className="app-root">
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      {/* HUD */}
      <div className="hud">
        <div className="hud-top">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div className="hud-chip hud-zone">📍 {zone}</div>
            <div className="hud-chip">🪙 {save.profile.coins}</div>
            <div className="hud-chip">💎 {save.profile.gems}</div>
          </div>
        </div>
        <div className="hud-buttons">
          {wdef?.modes?.length && !isParadise && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
              {wdef.modes.map(m => (
                <button key={m} className={`gbtn gbtn-secondary ${mode === m ? 'mode-active' : ''}`}
                  style={{ minHeight: 40, fontSize: 12, minWidth: 120 }}
                  onClick={() => changeMode(m)}>
                  {wdef.modeNames?.[m] ?? m}
                </button>
              ))}
            </div>
          )}
          <button className="gbtn-circle" style={{ width: 52, height: 52, minWidth: 52, minHeight: 52, fontSize: 17 }} aria-label="pause menu" onClick={() => setMenuOpen(true)}>☰</button>
        </div>
        {prompt && (
          <button className="hud-prompt" onClick={() => {
            islandRef.current?.interact();
            worldRef.current?.interact();
          }}>
            {prompt} — press E / tap
          </button>
        )}
        <div className="hud-bottom-right">
          <button className="gbtn-circle" aria-label="jump" onPointerDown={() => { islandRef.current?.jump(); worldRef.current?.jump(); }}>⤒</button>
          <button className="gbtn-circle" aria-label="sprint" style={{ fontSize: 15 }}
            onPointerDown={() => { islandRef.current?.setSprintMobile(true); worldRef.current?.setSprintMobile(true); }}
            onPointerUp={() => { islandRef.current?.setSprintMobile(false); worldRef.current?.setSprintMobile(false); }}>RUN</button>
          <button className="gbtn-circle" aria-label="interact" onPointerDown={() => { islandRef.current?.interact(); worldRef.current?.interact(); }}>E</button>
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
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => { setWorld(null); setScreen('worldselect'); }}>WORLDS</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('arcade')}>ARCADE</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('settings')}>SETTINGS</button>
              <button className="gbtn gbtn-secondary" style={{ width: 260 }} onClick={() => setScreen('menu')}>MAIN MENU</button>
            </div>
          </div>
        </div>
      )}

      {/* birthday complete cinematic (Paradise only) */}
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
