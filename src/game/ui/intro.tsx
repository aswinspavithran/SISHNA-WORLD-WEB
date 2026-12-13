'use client';
// Cinematic intro — first visit experience
import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { GAME, BIRTHDAY_MESSAGE } from '../data/config';
import { audio } from '../audio';

export function Intro({ onEnter }: { onEnter: (mode: 'world' | 'birthday') => void }) {
  const setScreen = useStore(s => s.setScreen);
  const [stage, setStage] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    audio.setMood('menu');
    const t1 = setTimeout(() => setStage(1), 1600);
    const t2 = setTimeout(() => setStage(2), 3400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const enter = (mode: 'world' | 'birthday') => {
    audio.unlock();
    try { localStorage.setItem('sishna_world_intro_seen_v1', '1'); } catch { /* ignore */ }
    setVisible(false);
    onEnter(mode);
  };

  if (!visible) return null;

  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_main_menu.webp')" }}>
      <div className="screen-veil" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/ui/frames/logo_sishna.webp" alt={`${GAME.name} logo`} className="logo-img" />
      {stage >= 1 && (
        <div className="intro-tagline" style={{ marginTop: 10 }}>{GAME.tagline}</div>
      )}
      {stage >= 2 && (
        <>
          <div className="intro-welcome" style={{ marginTop: 26 }}>Welcome to Sishna World</div>
          <div className="intro-tagline" style={{ fontSize: 'clamp(13px, 2vw, 18px)', marginTop: 8, letterSpacing: 2 }}>
            A special little universe created by {GAME.creator}.
          </div>
          <div className="intro-btns">
            <button className="gbtn gbtn-primary" onClick={() => enter('world')}>ENTER WORLD</button>
            <button className="gbtn gbtn-secondary" onClick={() => enter('birthday')}>
              EXPLORE THE BIRTHDAY SURPRISE
            </button>
          </div>
        </>
      )}
      <div className="credit-line">{GAME.credit}</div>
    </div>
  );
}

// Quick replay version used from the menu ("Replay intro")
export function IntroShortcut() {
  const setScreen = useStore(s => s.setScreen);
  return (
    <div className="screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_loading.webp')" }}>
      <div className="screen-veil" />
      <div className="panel">
        <h2>{BIRTHDAY_MESSAGE.title}</h2>
        <p style={{ whiteSpace: 'pre-line', textAlign: 'center' }}>{BIRTHDAY_MESSAGE.body}</p>
        <div className="surprise-btns">
          <button className="gbtn gbtn-primary" onClick={() => setScreen('menu')}>BACK TO WORLD</button>
        </div>
      </div>
    </div>
  );
}
