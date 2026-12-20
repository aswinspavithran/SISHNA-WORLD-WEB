'use client';
// SISHNA WORLD — app shell / state machine
// Flow: Login → Intro → Menu → (Nine Worlds | Paradise Island | Arcade | …)
import React, { useEffect, useState } from 'react';
import { useStore } from '../game/store';
import { audio } from '../game/audio';
import { Toasts, AchievementPopup, LoadingScreen } from '../game/ui/shared';
import { Intro } from '../game/ui/intro';
import { MainMenu, WorldSelect, Arcade, AchievementsScreen, SettingsScreen, DevConsole } from '../game/ui/menus';
import { WorldScreen } from '../game/ui/worldscreen';
import { Login } from '../game/ui/login';
import { SurpriseScreen } from '../game/ui/surprise';
import { PetScreen, MansionScreen } from '../game/ui/rooms';
import { CharacterCreator } from '../game/ui/creator';
import { GameHost } from '../game/ui/gamehost';

export default function Page() {
  const screen = useStore(s => s.screen);
  const loaded = useStore(s => s.loaded);
  const hydrate = useStore(s => s.hydrate);
  const setScreen = useStore(s => s.setScreen);
  const auth = useStore(s => s.auth);
  const activeWorld = useStore(s => s.activeWorld);
  const [bootProgress, setBootProgress] = useState(0);

  useEffect(() => {
    void hydrate();
    // preload key art in background
    const imgs = [
      '/assets/backgrounds/bg_main_menu.webp',
      '/assets/ui/frames/logo_sishna.webp',
      '/assets/ui/buttons/btn_primary.webp',
      '/assets/ui/buttons/btn_secondary.webp',
      '/assets/ui/frames/frame_panel.webp',
      '/assets/ui/icons/icon_coin.webp',
      '/assets/ui/icons/icon_gem.webp'
    ];
    let done = 0;
    imgs.forEach(src => {
      const i = new Image();
      i.onload = i.onerror = () => {
        done++;
        setBootProgress(p => Math.max(p, done / imgs.length));
      };
      i.src = src;
    });
  }, [hydrate]);

  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  if (!loaded) {
    return (
      <main className="app-root">
        <LoadingScreen progress={bootProgress} tip="Opening the gates of Sishna World..." />
        <Toasts />
      </main>
    );
  }

  // Not authenticated → login screen (player flow, plus discreet dev icon)
  if (!auth.role) {
    return (
      <main className="app-root">
        <Login />
        <Toasts />
      </main>
    );
  }

  return (
    <main className="app-root">
      {screen === 'login' && <Login />}
      {screen === 'intro' && (
        <Intro
          onEnter={(mode) => {
            if (mode === 'birthday') setScreen('surprise');
            else setScreen('menu');
          }}
        />
      )}
      {screen === 'menu' && <MainMenu />}
      {screen === 'worldselect' && <WorldSelect />}
      {screen === 'world' && <WorldScreen world={activeWorld} />}
      {screen === 'arcade' && <Arcade />}
      {screen === 'game' && <GameHost />}
      {screen === 'surprise' && <SurpriseScreen />}
      {screen === 'pet' && <PetScreen />}
      {screen === 'mansion' && <MansionScreen />}
      {screen === 'avatar' && <CharacterCreator />}
      {screen === 'achievements' && <AchievementsScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'devtools' && <DevConsole />}

      <Toasts />
      <AchievementPopup />
    </main>
  );
}
