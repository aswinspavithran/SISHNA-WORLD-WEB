'use client';
// Main menu, nine-world selection, arcade, achievements, settings, dev console
import React, { useMemo, useState } from 'react';
import { useStore } from '../store';
import { ARCADE_GAMES, ACHIEVEMENTS } from '../data/world';
import { WORLDS, WorldDef, worldById } from '../data/worlds';
import { GAME } from '../data/config';
import { audio } from '../audio';
import { BackButton } from './shared';

export function MenuBackdrop() {
  return (
    <>
      <div className="screen-veil" />
      <div style={{
        position: 'absolute', bottom: 12, right: 16, fontSize: 12, opacity: 0.85, letterSpacing: 1, zIndex: 2
      }}>{GAME.credit}</div>
    </>
  );
}

export function StatChips() {
  const save = useStore(s => s.save);
  return (
    <div className="menu-stats">
      <div className="stat-chip" title="Coins">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/ui/icons/icon_coin.webp" alt="" />
        <span>{save.profile.coins}</span>
      </div>
      <div className="stat-chip" title="Gems">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/ui/icons/icon_gem.webp" alt="" />
        <span>{save.profile.gems}</span>
      </div>
      <div className="stat-chip" title="Level">
        <span className="gold-text">Lv {save.profile.level}</span>
        <span style={{ opacity: 0.7 }}>{save.profile.xp} XP</span>
      </div>
    </div>
  );
}

function LogoutButton() {
  const logout = useStore(s => s.logout);
  return (
    <button className="gbtn gbtn-secondary logout-btn" onClick={logout} title="Sign out">LOG OUT</button>
  );
}

// ---------- procedural world card art (no external assets needed) ----------
const cardCache = new Map<string, string>();
function worldCard(w: WorldDef): string {
  if (w.art) return w.art;
  if (cardCache.has(w.id)) return cardCache.get(w.id)!;
  const c = document.createElement('canvas');
  c.width = 320; c.height = 200;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 200);
  grad.addColorStop(0, w.gradient[0]);
  grad.addColorStop(0.55, w.gradient[1]);
  grad.addColorStop(1, w.gradient[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 320, 200);
  // emblem glyph
  g.globalAlpha = 0.85;
  g.fillStyle = '#fff3d9';
  g.beginPath();
  if (w.emblem === 'college') { g.rect(60, 90, 200, 14); g.rect(70, 110, 40, 70); g.rect(210, 110, 40, 70); g.rect(130, 30, 60, 50); }
  else if (w.emblem === 'cafe') { g.arc(160, 110, 55, 0, Math.PI, false); g.rect(105, 110, 110, 12); g.rect(215, 60, 12, 50); }
  else if (w.emblem === 'tech') { g.rect(80, 70, 160, 70); g.rect(100, 50, 120, 20); g.rect(130, 140, 60, 20); }
  else if (w.emblem === 'home') { g.moveTo(60, 130); g.lineTo(160, 60); g.lineTo(260, 130); g.lineTo(60, 130); g.rect(120, 130, 80, 60); }
  else if (w.emblem === 'town') { for (let i = 0; i < 4; i++) g.rect(60 + i * 55, 100 + (i % 2) * 20, 40, 80); }
  else if (w.emblem === 'nature') { g.moveTo(50, 170); g.lineTo(140, 70); g.lineTo(230, 170); g.closePath(); }
  else if (w.emblem === 'plaza') { g.arc(160, 110, 60, 0, Math.PI * 2); g.rect(150, 40, 20, 30); }
  else if (w.emblem === 'dream') { g.arc(160, 110, 55, 0, Math.PI * 2); g.rect(120, 120, 80, 60); }
  else { g.arc(160, 110, 65, 0, Math.PI * 2); g.rect(152, 45, 16, 130); }
  g.fill();
  g.globalAlpha = 1;
  const url = c.toDataURL('image/png');
  cardCache.set(w.id, url);
  return url;
}

// ---------- main menu ----------
export function MainMenu() {
  const setScreen = useStore(s => s.setScreen);
  const auth = useStore(s => s.auth);
  const save = useStore(s => s.save);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_main_menu.webp')" }}>
      <MenuBackdrop />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/ui/frames/logo_sishna.webp" alt="SISHNA WORLD" className="menu-title-img" />
      <StatChips />
      {auth.role === 'dev' && <div className="dev-badge">DEVELOPER MODE</div>}
      <div className="menu-grid">
        <button className="gbtn gbtn-primary" onClick={() => setScreen('worldselect')}>THE NINE WORLDS</button>
        <button className="gbtn gbtn-primary" onClick={() => setScreen('world')} >PARADISE ISLAND</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('arcade')}>ARCADE</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('surprise')}>ASWIN&apos;S SURPRISE</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('avatar')}>CHARACTER CREATOR</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('pet')}>PET WORLD</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('mansion')}>MY MANSION</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('achievements')}>ACHIEVEMENTS</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('settings')}>SETTINGS</button>
        {auth.role === 'dev' && (
          <button className="gbtn gbtn-secondary" onClick={() => setScreen('devtools')}>DEV CONSOLE</button>
        )}
      </div>
      <div className="menu-welcome">Welcome back, {save.profile.name || 'Sishna'} ✨</div>
      <LogoutButton />
    </div>
  );
}

// ---------- world selection ----------
export function WorldSelect() {
  const setScreen = useStore(s => s.setScreen);
  const setWorld = useStore(s => s.setWorld);
  const save = useStore(s => s.save);
  const patchSave = useStore(s => s.patchSave);
  const showToast = useStore(s => s.showToast);

  const enter = (w: WorldDef) => {
    if (w.id === 'paradise') {
      setWorld(null);
      setScreen('world');
      return;
    }
    patchSave(s => {
      s.worldVisits[w.id] = (s.worldVisits[w.id] || 0) + 1;
      s.profile.xp += 2;
    });
    showToast(`Travelling to ${w.name}…`, '🗺️');
    setWorld(w.id as never);
    setScreen('world');
  };

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_world_select.webp')" }}>
      <MenuBackdrop />
      <BackButton onClick={() => setScreen('menu')} />
      <h1 className="screen-title">CHOOSE A WORLD</h1>
      <div className="world-grid">
        {WORLDS.map(w => (
          <button key={w.id} className="world-card" onClick={() => enter(w)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={worldCard(w)} alt="" className="world-card-img" />
            <div className="world-card-body">
              <div className="world-card-name">{w.name}</div>
              <div className="world-card-sub">{w.subtitle}</div>
              {w.modes && <div className="world-card-modes">{w.modes.length} modes · college life</div>}
              {!!save.worldVisits[w.id] && <div className="world-card-visits">visited ×{save.worldVisits[w.id]}</div>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- arcade ----------
export function Arcade() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_arcade.webp')" }}>
      <MenuBackdrop />
      <BackButton onClick={() => setScreen('menu')} />
      <h1 className="screen-title">ARCADE</h1>
      <div className="arcade-grid">
        {ARCADE_GAMES.map(g => (
          <button key={g.id} className="arcade-card" onClick={() => setScreen('game', g.id)}>
            <div className="arcade-icon">{g.icon}</div>
            <div className="arcade-name">{g.name}</div>
            <div className="arcade-desc">{g.desc}</div>
            <div className="arcade-score">
              {save.scores[g.id]?.high ? `best ${save.scores[g.id].high}` : 'unplayed'} · +{g.coins}🪙
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- achievements ----------
export function AchievementsScreen() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const unlocked = Object.keys(save.achievements).length;
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_achievements.webp')" }}>
      <MenuBackdrop />
      <BackButton onClick={() => setScreen('menu')} />
      <h1 className="screen-title">ACHIEVEMENTS · {unlocked}/{ACHIEVEMENTS.length}</h1>
      <div className="ach-list">
        {ACHIEVEMENTS.map(a => {
          const got = !!save.achievements[a.id];
          return (
            <div key={a.id} className={`ach-item ${got ? 'ach-got' : ''}`}>
              <span className="ach-icon">{got ? a.icon : '🔒'}</span>
              <div>
                <div className="ach-name">{a.name}</div>
                <div className="ach-desc">{a.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- settings ----------
export function SettingsScreen() {
  const setScreen = useStore(s => s.setScreen);
  const settings = useStore(s => s.settings);
  const updateSettings = useStore(s => s.updateSettings);
  const resetSave = useStore(s => s.resetSave);
  const showToast = useStore(s => s.showToast);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_main_menu.webp')" }}>
      <MenuBackdrop />
      <BackButton onClick={() => setScreen('menu')} />
      <h1 className="screen-title">SETTINGS</h1>
      <div className="settings-panel">
        <div className="settings-row">
          <label htmlFor="set-music">Music</label>
          <input id="set-music" type="range" min={0} max={1} step={0.05} value={settings.music}
            onChange={e => updateSettings({ music: Number(e.target.value) })} />
        </div>
        <div className="settings-row">
          <label htmlFor="set-sfx">Sound effects</label>
          <input id="set-sfx" type="range" min={0} max={1} step={0.05} value={settings.sfx}
            onChange={e => { updateSettings({ sfx: Number(e.target.value) }); audio.pickup(); }} />
        </div>
        <div className="settings-row">
          <label htmlFor="set-quality">Graphics quality</label>
          <select id="set-quality" value={settings.quality}
            onChange={e => updateSettings({ quality: e.target.value as 'low' | 'medium' | 'high' })}>
            <option value="low">Low (fastest)</option>
            <option value="medium">Medium</option>
            <option value="high">High (shadows)</option>
          </select>
        </div>
        <div className="settings-row">
          <label htmlFor="set-sens">Camera sensitivity</label>
          <input id="set-sens" type="range" min={0.4} max={2} step={0.1} value={settings.sensitivity}
            onChange={e => updateSettings({ sensitivity: Number(e.target.value) })} />
        </div>
        <div className="settings-row">
          <label htmlFor="set-map">Show minimap</label>
          <input id="set-map" type="checkbox" checked={settings.showMinimap}
            onChange={e => updateSettings({ showMinimap: e.target.checked })} />
        </div>
        <div className="settings-danger">
          {!confirmReset ? (
            <button className="gbtn gbtn-secondary" onClick={() => setConfirmReset(true)}>RESET SAVE DATA</button>
          ) : (
            <>
              <span>Erase all progress? This cannot be undone.</span>
              <button className="gbtn gbtn-primary" onClick={() => {
                resetSave();
                setConfirmReset(false);
                showToast('Save data reset', '🧹');
              }}>YES, RESET</button>
              <button className="gbtn gbtn-secondary" onClick={() => setConfirmReset(false)}>CANCEL</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- developer console (role-gated) ----------
export function DevConsole() {
  const setScreen = useStore(s => s.setScreen);
  const auth = useStore(s => s.auth);
  const save = useStore(s => s.save);
  const patchSave = useStore(s => s.patchSave);
  const showToast = useStore(s => s.showToast);

  if (auth.role !== 'dev') {
    return (
      <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_main_menu.webp')" }}>
        <MenuBackdrop />
        <div className="panel" style={{ padding: 26, textAlign: 'center' }}>
          <h2>RESTRICTED</h2>
          <p>Developer tools require developer authentication.</p>
          <button className="gbtn gbtn-primary" onClick={() => setScreen('menu')}>BACK</button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_main_menu.webp')" }}>
      <MenuBackdrop />
      <BackButton onClick={() => setScreen('menu')} />
      <h1 className="screen-title">DEVELOPER CONSOLE</h1>
      <div className="settings-panel">
        <div className="dev-stats">
          <div>Save version: {save.version}</div>
          <div>Coins: {save.profile.coins} · Gems: {save.profile.gems} · XP: {save.profile.xp}</div>
          <div>World visits: {Object.keys(save.worldVisits).length} · NPCs met: {Object.keys(save.npcMet).length}</div>
          <div>Achievements: {Object.keys(save.achievements).length}/{ACHIEVEMENTS.length}</div>
          <div>Aswin companion: {save.companionAswin ? 'on' : 'off'}</div>
        </div>
        <div className="settings-row">
          <button className="gbtn gbtn-secondary" onClick={() => {
            patchSave(s => { s.companionAswin = !s.companionAswin; });
            showToast(`Aswin companion ${!save.companionAswin ? 'enabled' : 'disabled'}`, '🧑‍💻');
          }}>TOGGLE ASWIN COMPANION</button>
          <button className="gbtn gbtn-secondary" onClick={() => {
            patchSave(s => { s.profile.coins += 100; });
            showToast('+100 test coins', '🪙');
          }}>+100 TEST COINS</button>
          <button className="gbtn gbtn-secondary" onClick={() => {
            patchSave(s => { s.birthdayCompleted = true; });
            showToast('Birthday flow marked complete (testing)', '🎂');
          }}>UNLOCK SURPRISE FLOW</button>
        </div>
        <div className="login-hint">These tools exist only for the developer account and never appear for players.</div>
      </div>
    </div>
  );
}
