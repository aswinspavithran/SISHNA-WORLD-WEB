'use client';
// SISHNA WORLD — app shell / state machine
import React, { useEffect, useState } from 'react';
import { useStore } from '../game/store';
import { audio } from '../game/audio';
import { Toasts, AchievementPopup, LoadingScreen } from '../game/ui/shared';
import { Intro } from '../game/ui/intro';
import { MainMenu, WorldSelect } from '../game/ui/menus';
import { WorldScreen } from '../game/ui/worldscreen';
import { Arcade, AchievementsScreen, SettingsScreen } from '../game/ui/menus';
import { SurpriseScreen } from '../game/ui/surprise';
import { PetScreen, MansionScreen, AvatarScreen } from '../game/ui/rooms';
import { GameHost } from '../game/ui/gamehost';

export default function Page() {
  const screen = useStore(s => s.screen);
  const loaded = useStore(s => s.loaded);
  const hydrate = useStore(s => s.hydrate);
  const setScreen = useStore(s => s.setScreen);
  const [bootProgress, setBootProgress] = useState(0);
  const [startZone, setStartZone] = useState<string | undefined>(undefined);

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

  return (
    <main className="app-root">
      {screen === 'intro' && (
        <Intro
          onEnter={(mode) => {
            if (mode === 'birthday') setScreen('surprise');
            else setScreen('avatar');
          }}
        />
      )}
      {screen === 'avatar' && <AvatarScreen />}
      {screen === 'menu' && <MainMenu />}
      {screen === 'worldselect' && (
        <WorldSelect onPick={zoneId => { setStartZone(zoneId); setScreen('world'); }} />
      )}
      {screen === 'world' && <WorldScreen startZone={startZone} />}
      {screen === 'arcade' && <Arcade />}
      {screen === 'game' && <GameHost />}
      {screen === 'surprise' && <SurpriseScreen />}
      {screen === 'pet' && <PetScreen />}
      {screen === 'mansion' && <MansionScreen />}
      {screen === 'achievements' && <AchievementsScreen />}
      {screen === 'settings' && <SettingsScreen />}

      <Toasts />
      <AchievementPopup />
    </main>
  );
}
