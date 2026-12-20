'use client';
// Pet World, My Mansion, Avatar Studio
import React, { useState } from 'react';
import { useStore } from '../store';
import { MANSION_ITEMS, SURPRISE_PET_NAMES } from '../data/world';
import { OUTFIT_LIB, SKIN_TONES, HAIR_COLORS, outfitById } from '../data/characters';
import { CharPreview } from './login';
import { audio } from '../audio';
import { MenuBackdrop, StatChips } from './menus';
import { BackButton } from './shared';

// ================= PET WORLD =================
export function PetScreen() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const patchSave = useStore(s => s.patchSave);
  const award = useStore(s => s.award);
  const showToast = useStore(s => s.showToast);
  const [nameInput, setNameInput] = useState('');

  const pet = save.pet;
  const now = Date.now();
  const hunger = pet ? Math.max(0, Math.min(100, pet.hunger - Math.floor((now - pet.lastCare) / 600000) * 4)) : 0;
  const happiness = pet ? Math.max(0, Math.min(100, pet.happiness - Math.floor((now - pet.lastCare) / 600000) * 3)) : 0;

  const adopt = () => {
    const name = (nameInput.trim() || SURPRISE_PET_NAMES[Math.floor(Math.random() * SURPRISE_PET_NAMES.length)]);
    patchSave(s => { s.pet = { adopted: true, name, happiness: 80, hunger: 70, level: 1, lastCare: Date.now() }; });
    award('pet_parent');
    audio.reward();
    showToast(`${name} joined your family!`, '🐾');
  };

  const care = (kind: 'feed' | 'play' | 'groom') => {
    if (!pet) return;
    audio.pickup();
    patchSave(s => {
      if (!s.pet) return;
      s.pet.lastCare = Date.now();
      if (kind === 'feed') s.pet.hunger = Math.min(100, s.pet.hunger + 22);
      if (kind === 'play') s.pet.happiness = Math.min(100, s.pet.happiness + 20);
      if (kind === 'groom') s.pet.happiness = Math.min(100, s.pet.happiness + 12);
    });
    showToast(kind === 'feed' ? 'Yummy! Pet is eating happily.' : kind === 'play' ? 'So much fun! Your pet is delighted.' : 'Squeaky clean and fluffy!', '🐾');
  };

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_pet_world.webp')" }}>
      <MenuBackdrop />
      <h2 style={{ color: 'var(--gold)', letterSpacing: 4, zIndex: 2 }}>PET WORLD</h2>
      {!pet ? (
        <div className="panel" style={{ textAlign: 'center' }}>
          <h2>ADOPT A FRIEND</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/collectibles/pet_mochi.webp" alt="your future pet" className="pet-portrait" style={{ margin: '0 auto 14px' }} />
          <p style={{ textAlign: 'center' }}>This little cloud-fox is looking for a friend to call its own. What will you name it?</p>
          <input value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="Pet name (optional)"
            style={{
              width: 'min(80vw, 320px)', padding: '12px 16px', borderRadius: 12,
              border: '1px solid rgba(245,196,81,0.5)', background: 'rgba(255,243,217,0.08)',
              color: 'var(--cream)', fontSize: 15, textAlign: 'center', marginBottom: 14
            }} />
          <div className="surprise-btns">
            <button className="gbtn gbtn-primary" onClick={adopt}>ADOPT ME!</button>
            <BackButton onClick={() => setScreen('menu')} />
          </div>
        </div>
      ) : (
        <div className="center-col">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/collectibles/pet_mochi.webp" alt={pet.name} className="pet-portrait" />
          <div style={{ fontWeight: 800, fontSize: 22, color: 'var(--gold)' }}>{pet.name} · Lv {pet.level}</div>
          <div className="pet-stats">
            <div className="stat-bar">
              <div className="sb-label"><span>🍖 Hunger</span><span>{hunger}%</span></div>
              <div className="sb-track"><div className="sb-fill" style={{ width: `${hunger}%` }} /></div>
            </div>
            <div className="stat-bar">
              <div className="sb-label"><span>💖 Happiness</span><span>{happiness}%</span></div>
              <div className="sb-track"><div className="sb-fill" style={{ width: `${happiness}%` }} /></div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="gbtn gbtn-primary" style={{ minWidth: 130 }} onClick={() => care('feed')}>FEED</button>
            <button className="gbtn gbtn-primary" style={{ minWidth: 130 }} onClick={() => care('play')}>PLAY</button>
            <button className="gbtn gbtn-primary" style={{ minWidth: 130 }} onClick={() => care('groom')}>GROOM</button>
          </div>
          <BackButton onClick={() => setScreen('menu')} />
        </div>
      )}
    </div>
  );
}

// ================= MY MANSION =================
export function MansionScreen() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const patchSave = useStore(s => s.patchSave);
  const award = useStore(s => s.award);
  const showToast = useStore(s => s.showToast);

  const buy = (id: string, cost: number) => {
    if (save.mansion[id]) return;
    if (save.profile.coins < cost) { showToast('Not enough coins yet — explore the island!', '🪙'); audio.wrong(); return; }
    audio.reward();
    patchSave(s => {
      s.profile.coins -= cost;
      s.mansion[id] = 'placed';
    });
    showToast('Purchased and placed in your mansion!', '🏡');
    if (Object.keys(save.mansion).length + 1 >= 3) award('mansion');
  };

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_mansion.webp')" }}>
      <MenuBackdrop />
      <h2 style={{ color: 'var(--gold)', letterSpacing: 4, zIndex: 2 }}>SISHNA'S DREAM MANSION</h2>
      <div style={{ zIndex: 2, marginBottom: 8 }}><StatChips /></div>
      <p style={{ zIndex: 2, opacity: 0.85, margin: '0 0 10px' }}>Decorate your dream home. Items you buy appear in your mansion.</p>
      <div className="mansion-grid">
        {MANSION_ITEMS.map(item => {
          const owned = !!save.mansion[item.id];
          return (
            <button key={item.id} className={`mansion-item ${owned ? 'owned' : ''}`} onClick={() => buy(item.id, item.cost)}>
              <span className="mi-icon">{item.icon}</span>
              <span style={{ fontWeight: 700 }}>{item.name}</span>
              <span className={owned ? 'teal-text' : 'gold-text'}>{owned ? 'OWNED ✓' : `${item.cost} coins`}</span>
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 14, zIndex: 2 }}>
        <BackButton onClick={() => setScreen('menu')} />
      </div>
    </div>
  );
}

// ================= AVATAR STUDIO =================
const OUTFIT_COST = 40;

export function AvatarScreen() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const patchSave = useStore(s => s.patchSave);
  const showToast = useStore(s => s.showToast);
  const appearance = save.appearance;

  const unlockOrEquip = (id: string) => {
    const o = outfitById(id);
    if (save.wardrobe[id]) {
      patchSave(s => { s.appearance.outfit = id; });
      audio.pickup();
      showToast(`${o.name} equipped`, '👗');
      return;
    }
    if (save.profile.coins < OUTFIT_COST) {
      showToast(`Earn ${OUTFIT_COST} coins to unlock this outfit`, '🪙');
      audio.wrong();
      return;
    }
    audio.reward();
    patchSave(s => {
      s.profile.coins -= OUTFIT_COST;
      s.wardrobe[id] = true;
      s.appearance.outfit = id;
    });
    showToast(`${o.name} unlocked!`, '✨');
  };

  const setSkin = (c: number) => {
    patchSave(s => { s.appearance.skin = c; });
    audio.pickup();
  };
  const setHair = (c: number) => {
    patchSave(s => { s.appearance.hair = c; });
    audio.pickup();
  };
  const setHeight = (h: number) => {
    patchSave(s => { s.appearance.height = h; });
  };

  const previewUrl = React.useMemo(() => {
    const o = outfitById(appearance.outfit);
    const q = new URLSearchParams({
      skin: String(appearance.skin),
      hair: String(appearance.hair),
      top: String(o.top),
      bottom: String(o.bottom),
      footwear: String(o.footwear ?? 0x8a5a3a),
      outfit: o.kind,
      height: String(1.62 * (appearance.height || 1))
    });
    return `human:sishna?${q.toString()}`;
  }, [appearance]);

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_avatar_studio.webp')" }}>
      <MenuBackdrop />
      <BackButton onClick={() => setScreen('menu')} />
      <h1 className="screen-title">AVATAR STUDIO</h1>
      <div className="avatar-studio">
        <div className="avatar-preview-wrap">
          <CharPreview url={previewUrl} className="avatar-preview" height={1.62} framing="head" />
          <div className="avatar-preview-note">Live 3D preview — Sishna wears this look in every world</div>
        </div>
        <div className="avatar-options">
          <div className="opt-section">
            <div className="opt-title">Outfits <span className="opt-cost">unlock · {OUTFIT_COST}🪙</span></div>
            <div className="opt-grid">
              {OUTFIT_LIB.map(o => {
                const owned = !!save.wardrobe[o.id];
                const active = appearance.outfit === o.id;
                return (
                  <button key={o.id} className={`opt-chip ${active ? 'opt-active' : ''}`} onClick={() => unlockOrEquip(o.id)}>
                    <span className="opt-swatch" style={{ background: `#${o.top.toString(16).padStart(6, '0')}` }} />
                    {o.name}{owned ? '' : ` · ${OUTFIT_COST}🪙`}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="opt-section">
            <div className="opt-title">Skin tone</div>
            <div className="opt-grid">
              {SKIN_TONES.map(t => (
                <button key={t.id} className={`opt-chip ${appearance.skin === t.color ? 'opt-active' : ''}`} onClick={() => setSkin(t.color)}>
                  <span className="opt-swatch" style={{ background: `#${t.color.toString(16).padStart(6, '0')}` }} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          <div className="opt-section">
            <div className="opt-title">Hair color</div>
            <div className="opt-grid">
              {HAIR_COLORS.map(hc => (
                <button key={hc.id} className={`opt-chip ${appearance.hair === hc.color ? 'opt-active' : ''}`} onClick={() => setHair(hc.color)}>
                  <span className="opt-swatch" style={{ background: `#${hc.color.toString(16).padStart(6, '0')}` }} />
                  {hc.name}
                </button>
              ))}
            </div>
          </div>
          <div className="opt-section">
            <div className="opt-title">Height <span className="opt-cost">{Math.round(appearance.height * 100)}%</span></div>
            <input type="range" min={0.92} max={1.08} step={0.02} value={appearance.height}
              onChange={e => setHeight(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
