'use client';
// Main menu + world select + simple sub-screens (settings, achievements, pet, mansion, avatar)
import React from 'react';
import { useStore } from '../store';
import { ZONES, ARCADE_GAMES, ACHIEVEMENTS, MANSION_ITEMS } from '../data/world';
import { GAME } from '../data/config';
import { audio } from '../audio';
import { BackButton } from './shared';

export function MenuBackdrop({ src }: { src: string }) {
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

export function MainMenu() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_main_menu.webp')" }}>
      <MenuBackdrop src="bg_main_menu" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/ui/frames/logo_sishna.webp" alt="SISHNA WORLD" className="menu-title-img" />
      <StatChips />
      <div className="menu-grid">
        <button className="gbtn gbtn-primary" onClick={() => setScreen('world')}>EXPLORE WORLD</button>
        <button className="gbtn gbtn-primary" onClick={() => setScreen('arcade')}>ARCADE</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('surprise')}>ASWIN'S SURPRISE</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('avatar')}>AVATAR STUDIO</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('pet')}>PET WORLD</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('mansion')}>MY MANSION</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('achievements')}>ACHIEVEMENTS</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('settings')}>SETTINGS</button>
      </div>
      <div style={{ marginTop: 16, fontSize: 13, opacity: 0.85, zIndex: 2 }}>
        Birthday stars found: <b className="gold-text">{save.birthdayStars.length} / 7</b>
        {save.birthdayStars.length < 7 && <span style={{ opacity: 0.75 }}> — find them all on the island!</span>}
      </div>
    </div>
  );
}

export function WorldSelect({ onPick }: { onPick: (zoneId: string) => void }) {
  const setScreen = useStore(s => s.setScreen);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_world_select.webp')" }}>
      <MenuBackdrop src="world_select" />
      <h2 style={{ color: 'var(--gold)', letterSpacing: 4, zIndex: 2 }}>PARADISE ISLAND — ZONES</h2>
      <div className="world-grid">
        {ZONES.map(z => (
          <button key={z.id} className="world-card" onClick={() => { audio.click(); onPick(z.id); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={z.card} alt={z.name} loading="lazy" />
            <div className="wc-label">
              <div className="wc-name">{z.name}</div>
              <div className="wc-sub">{z.subtitle}</div>
            </div>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 14, zIndex: 2 }}>
        <BackButton onClick={() => setScreen('menu')} />
      </div>
    </div>
  );
}

export function Arcade() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const setScreenG = useStore(s => s.setScreen);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_arcade.webp')" }}>
      <MenuBackdrop src="arcade" />
      <h2 style={{ color: 'var(--gold)', letterSpacing: 4, zIndex: 2 }}>ISLAND ARCADE</h2>
      <div className="arcade-grid">
        {ARCADE_GAMES.map(g => (
          <button key={g.id} className="arcade-card" onClick={() => { audio.click(); setScreenG('game', g.id); }}>
            <div className="ac-icon">{g.icon}</div>
            <div className="ac-name">{g.name}</div>
            <div className="ac-desc">{g.desc}</div>
            <div className="ac-high">BEST: {save.scores[g.id]?.high ?? 0} · {g.coins} coins</div>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 14, zIndex: 2 }}>
        <BackButton onClick={() => setScreen('menu')} />
      </div>
    </div>
  );
}

export function AchievementsScreen() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const unlocked = Object.keys(save.achievements).length;
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_achievements.webp')" }}>
      <MenuBackdrop src="achievements" />
      <h2 style={{ color: 'var(--gold)', letterSpacing: 4, zIndex: 2 }}>ACHIEVEMENTS ({unlocked}/{ACHIEVEMENTS.length})</h2>
      <div className="ach-list">
        {ACHIEVEMENTS.map(a => {
          const got = !!save.achievements[a.id];
          return (
            <div key={a.id} className={`ach-item ${got ? 'unlocked' : ''}`}>
              <div className="ai-icon">{a.icon}</div>
              <div>
                <div style={{ fontWeight: 800, color: got ? 'var(--gold)' : undefined }}>{a.name}</div>
                <div style={{ fontSize: 13, opacity: 0.85 }}>{a.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 14, zIndex: 2 }}>
        <BackButton onClick={() => setScreen('menu')} />
      </div>
    </div>
  );
}

export function SettingsScreen() {
  const setScreen = useStore(s => s.setScreen);
  const settings = useStore(s => s.settings);
  const updateSettings = useStore(s => s.updateSettings);
  const resetSave = useStore(s => s.resetSave);
  const save = useStore(s => s.save);
  const showToast = useStore(s => s.showToast);
  const [confirmReset, setConfirmReset] = React.useState(false);

  const exportSave = () => {
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sishna_world_save.json';
    a.click();
    showToast('Progress exported', '💾');
  };
  const importSave = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        localStorage.setItem('sishna_world_save_v1', JSON.stringify(data));
        showToast('Progress imported — reloading', '✅');
        setTimeout(() => window.location.reload(), 900);
      } catch { showToast('Import failed — invalid file', '⚠️'); }
    };
    reader.readAsText(file);
  };

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_avatar_studio.webp')" }}>
      <MenuBackdrop src="settings" />
      <div className="panel" style={{ width: 'min(92vw, 560px)' }}>
        <h2>SETTINGS</h2>
        <div className="panel-card">
          <label className="sb-label" htmlFor="vol-music">Music volume</label>
          <input id="vol-music" type="range" min={0} max={1} step={0.05} value={settings.music}
            onChange={e => updateSettings({ music: +e.target.value })} style={{ width: '100%' }} />
        </div>
        <div className="panel-card">
          <label className="sb-label" htmlFor="vol-sfx">Effects volume</label>
          <input id="vol-sfx" type="range" min={0} max={1} step={0.05} value={settings.sfx}
            onChange={e => updateSettings({ sfx: +e.target.value })} style={{ width: '100%' }} />
        </div>
        <div className="panel-card">
          <label className="sb-label" htmlFor="cam-sens">Camera sensitivity</label>
          <input id="cam-sens" type="range" min={0.4} max={2.2} step={0.1} value={settings.sensitivity}
            onChange={e => updateSettings({ sensitivity: +e.target.value })} style={{ width: '100%' }} />
        </div>
        <div className="panel-card">
          <span style={{ marginRight: 10 }}>Graphics quality</span>
          {(['low', 'medium', 'high'] as const).map(q => (
            <button key={q} className={`gbtn gbtn-secondary`} style={{ minWidth: 80, minHeight: 40, fontSize: 12, marginRight: 6 }}
              onClick={() => updateSettings({ quality: q })}>
              {q === settings.quality ? '● ' : ''}{q.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="panel-card">
          <button className="gbtn gbtn-secondary" style={{ marginRight: 8, minHeight: 44, fontSize: 13 }} onClick={() => { document.documentElement.requestFullscreen?.(); }}>FULLSCREEN</button>
          <button className="gbtn gbtn-secondary" style={{ minHeight: 44, fontSize: 13 }} onClick={exportSave}>EXPORT SAVE</button>
          <label className="gbtn gbtn-secondary" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 13, marginLeft: 8 }}>
            IMPORT SAVE
            <input type="file" accept="application/json" className="sr-only" onChange={e => e.target.files?.[0] && importSave(e.target.files[0])} />
          </label>
        </div>
        <div className="panel-card" style={{ textAlign: 'center' }}>
          {confirmReset ? (
            <>
              <p>Really reset ALL progress? This cannot be undone.</p>
              <button className="gbtn gbtn-secondary" style={{ minHeight: 44, fontSize: 13, marginRight: 8 }}
                onClick={() => { resetSave(); setConfirmReset(false); showToast('Progress reset', '🔄'); }}>YES, RESET</button>
              <button className="gbtn gbtn-secondary" style={{ minHeight: 44, fontSize: 13 }} onClick={() => setConfirmReset(false)}>CANCEL</button>
            </>
          ) : (
            <button className="gbtn gbtn-secondary" style={{ minHeight: 44, fontSize: 13 }} onClick={() => setConfirmReset(true)}>RESET PROGRESS</button>
          )}
        </div>
        <div className="surprise-btns">
          <BackButton onClick={() => setScreen('menu')} />
        </div>
      </div>
    </div>
  );
}
