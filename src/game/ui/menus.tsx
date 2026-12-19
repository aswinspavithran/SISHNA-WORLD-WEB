'use client';
// Main menu, nine-world selection, arcade, achievements, settings, dev console
import React, { useMemo } from 'react';
import { useStore } from '../store';
import { ZONES, ARCADE_GAMES, ACHIEVEMENTS, MANSION_ITEMS } from '../data/world';
import { WORLDS, WorldDef } from '../data/worlds';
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

// ---------- procedural world card art (no external assets needed) ----------
const cardCache = new Map<string, string>();
function worldCard(w: WorldDef): string {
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
  // horizon silhouette + emblem glyphs per world
  g.fillStyle = 'rgba(8,14,30,0.55)';
  g.beginPath();
  if (w.emblem === 'college') {
    g.rect(40, 120, 90, 60); g.rect(190, 110, 100, 70);
    g.moveTo(30, 120); g.lineTo(85, 85); g.lineTo(140, 120);
    g.moveTo(180, 110); g.lineTo(240, 70); g.lineTo(300, 110);
  } else if (w.emblem === 'cafe') {
    g.rect(60, 110, 200, 70);
    g.moveTo(60, 110); g.quadraticCurveTo(160, 60, 260, 110);
    g.rect(140, 60, 16, 50); g.rect(120, 60, 60, 12);
  } else if (w.emblem === 'robot') {
    g.rect(130, 90, 60, 80); g.rect(110, 70, 100, 30);
    g.arc(160, 60, 22, 0, Math.PI * 2);
  } else if (w.emblem === 'home') {
    g.rect(70, 120, 180, 60);
    g.moveTo(60, 120); g.lineTo(160, 65); g.lineTo(260, 120);
    g.rect(110, 140, 30, 40); g.rect(180, 140, 30, 40);
  } else if (w.emblem === 'town') {
    for (let i = 0; i < 6; i++) g.rect(30 + i * 48, 100 + (i % 2) * 14, 36, 80);
  } else if (w.emblem === 'leaf') {
    g.arc(160, 190, 90, Math.PI, 0);
    g.arc(100, 190, 50, Math.PI, 0); g.arc(220, 190, 50, Math.PI, 0);
  } else if (w.emblem === 'star') {
    g.arc(160, 95, 34, 0, Math.PI * 2);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      g.rect(160 + Math.cos(a) * 46 - 6, 95 + Math.sin(a) * 46 - 6, 12, 12);
    }
  } else {
    g.rect(80, 100, 160, 80);
    g.moveTo(70, 100); g.lineTo(160, 55); g.lineTo(250, 100);
  }
  g.fill();
  // player silhouette accent
  g.fillStyle = 'rgba(245,196,81,0.85)';
  g.beginPath();
  g.arc(160, 118, 12, 0, Math.PI * 2);
  g.fill();
  g.fillRect(148, 132, 24, 40);
  const url = c.toDataURL('image/webp', 0.8);
  cardCache.set(w.id, url);
  return url;
}

export function MainMenu() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const auth = useStore(s => s.auth);
  const logout = useStore(s => s.logout);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_main_menu.webp')" }}>
      <MenuBackdrop src="bg_main_menu" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/ui/frames/logo_sishna.webp" alt="SISHNA WORLD" className="menu-title-img" />
      <StatChips />
      {auth.role === 'dev' && (
        <button className="gbtn gbtn-secondary" style={{ position: 'absolute', top: 12, right: 12, zIndex: 3, minHeight: 38, fontSize: 12 }}
          onClick={() => setScreen('devtools')}>DEV TOOLS</button>
      )}
      <div style={{ position: 'absolute', top: 12, left: 12, zIndex: 3, fontSize: 12, opacity: 0.85 }}>
        Signed in: <b className="gold-text">{auth.name || 'Guest'}</b> {auth.role === 'dev' && '(dev)'}
        {' · '}<button className="login-back" onClick={logout}>log out</button>
      </div>
      <div className="menu-grid">
        <button className="gbtn gbtn-primary" onClick={() => setScreen('worldselect')}>NINE WORLDS</button>
        <button className="gbtn gbtn-primary" onClick={() => setScreen('world')}>PARADISE ISLAND</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('avatar')}>CHARACTER STUDIO</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('surprise')}>ASWIN'S SURPRISE</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('arcade')}>ARCADE</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('mansion')}>MY MANSION</button>
        <button className="gbtn gbtn-secondary" onClick={() => setScreen('pet')}>PET WORLD</button>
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

export function WorldSelect({ onPick }: { onPick: (worldId: string | null, zoneId?: string) => void }) {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const [picked, setPicked] = React.useState<WorldDef | null>(null);
  const cards = useMemo(() => Object.fromEntries(WORLDS.map(w => [w.id, worldCard(w)])), []);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_world_select.webp')" }}>
      <MenuBackdrop src="world_select" />
      <h2 style={{ color: 'var(--gold)', letterSpacing: 4, zIndex: 2 }}>THE NINE WORLDS</h2>
      {!picked ? (
        <>
          <div className="world-grid">
            {WORLDS.map(w => (
              <button key={w.id} className="world-card" onClick={() => { audio.click(); setPicked(w); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cards[w.id]} alt={w.name} loading="lazy" />
                <div className="wc-label">
                  <div className="wc-name">{w.name}</div>
                  <div className="wc-sub">{w.subtitle}</div>
                </div>
              </button>
            ))}
            <button className="world-card" onClick={() => { audio.click(); onPick(null); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/worlds/world_village.webp" alt="Paradise Island" loading="lazy" />
              <div className="wc-label">
                <div className="wc-name">Paradise Island</div>
                <div className="wc-sub">Bonus world · birthday stars</div>
              </div>
            </button>
          </div>
          <div style={{ marginTop: 14, zIndex: 2 }}>
            <BackButton onClick={() => setScreen('menu')} />
          </div>
        </>
      ) : (
        <div className="panel" style={{ width: 'min(92vw, 560px)', textAlign: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cards[picked.id]} alt={picked.name} style={{ width: '100%', borderRadius: 14 }} />
          <h2 style={{ color: 'var(--gold)' }}>{picked.name}</h2>
          <div className="wc-sub" style={{ marginBottom: 8 }}>{picked.subtitle}</div>
          <p style={{ fontSize: 14, opacity: 0.9 }}>{picked.description}</p>
          {picked.modes?.length && (
            <p style={{ fontSize: 12, opacity: 0.75 }}>Time-of-day modes: {picked.modes.map(m => picked.modeNames?.[m]).join(' · ')}</p>
          )}
          <div className="surprise-btns">
            <button className="gbtn gbtn-primary" onClick={() => onPick(picked.id)}>
              ENTER WORLD
            </button>
            <button className="gbtn gbtn-secondary" onClick={() => setPicked(null)}>BACK</button>
          </div>
          <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>Visits: {save.worldVisits[picked.id] ?? 0}</div>
        </div>
      )}
    </div>
  );
}

// ---------- developer console ----------
export function DevConsole() {
  const setScreen = useStore(s => s.setScreen);
  const patchSave = useStore(s => s.patchSave);
  const showToast = useStore(s => s.showToast);
  const auth = useStore(s => s.auth);
  const save = useStore(s => s.save);
  const settings = useStore(s => s.settings);
  const award = useStore(s => s.award);

  if (auth.role !== 'dev') {
    return (
      <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_avatar_studio.webp')" }}>
        <MenuBackdrop src="dev" />
        <div className="panel"><h2>DEV CONSOLE</h2><p>Developer access only.</p><BackButton onClick={() => setScreen('menu')} /></div>
      </div>
    );
  }
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_avatar_studio.webp')" }}>
      <MenuBackdrop src="dev" />
      <div className="panel" style={{ width: 'min(92vw, 560px)' }}>
        <h2>DEV CONSOLE</h2>
        <div className="panel-card">
          <span>Signed in as <b className="gold-text">{auth.name}</b> (developer)</span>
        </div>
        <div className="panel-card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="gbtn gbtn-secondary" style={{ minHeight: 42, fontSize: 12 }}
            onClick={() => { patchSave(s => { s.profile.coins += 500; }); showToast('+500 coins', '🪙'); }}>+500 COINS</button>
          <button className="gbtn gbtn-secondary" style={{ minHeight: 42, fontSize: 12 }}
            onClick={() => { patchSave(s => { s.profile.gems += 10; }); showToast('+10 gems', '💎'); }}>+10 GEMS</button>
          <button className="gbtn gbtn-secondary" style={{ minHeight: 42, fontSize: 12 }}
            onClick={() => { ACHIEVEMENTS.forEach(a => award(a.id)); showToast('All achievements unlocked', '🏆'); }}>UNLOCK ACHIEVEMENTS</button>
          <button className="gbtn gbtn-secondary" style={{ minHeight: 42, fontSize: 12 }}
            onClick={() => { patchSave(s => { s.companionAswin = !s.companionAswin; }); showToast(`Aswin companion ${save.companionAswin ? 'OFF' : 'ON'} next world visit`, '🧑‍🚀'); }}>TOGGLE ASWIN</button>
          <button className="gbtn gbtn-secondary" style={{ minHeight: 42, fontSize: 12 }}
            onClick={() => { patchSave(s => { s.appearance.outfit = 'gold'; }); showToast('Outfit: Champagne Gold', '👗'); }}>GOLD OUTFIT</button>
        </div>
        <div className="panel-card">
          <div style={{ fontSize: 13, lineHeight: 1.6 }}>
            worlds visited: {Object.keys(save.worldVisits).length}/9 · NPCs met: {Object.keys(save.npcMet).length} ·
            tea rituals: {save.interactions['lemon_tea'] ? 1 : 0} · quality: {settings.quality}
          </div>
        </div>
        <div className="surprise-btns"><BackButton onClick={() => setScreen('menu')} /></div>
      </div>
    </div>
  );
}

export function Arcade() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_arcade.webp')" }}>
      <MenuBackdrop src="arcade" />
      <h2 style={{ color: 'var(--gold)', letterSpacing: 4, zIndex: 2 }}>ISLAND ARCADE</h2>
      <div className="arcade-grid">
        {ARCADE_GAMES.map(g => (
          <button key={g.id} className="arcade-card" onClick={() => { audio.click(); setScreen('game', g.id); }}>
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
