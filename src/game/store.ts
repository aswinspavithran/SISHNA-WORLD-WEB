// SISHNA WORLD — global state (zustand)
import { create } from 'zustand';
import { GameSave, freshSave, saveGame, Settings, defaultSettings, saveSettings, loadSettings, loadGame } from './save';
import { audio } from './audio';
import { ACHIEVEMENTS } from './data/world';

export type Screen =
  | 'intro' | 'avatar' | 'menu' | 'world' | 'worldselect' | 'arcade' | 'game'
  | 'surprise' | 'mansion' | 'pet' | 'achievements' | 'settings';

export interface StoreState {
  screen: Screen;
  activeGame: string | null;
  save: GameSave;
  settings: Settings;
  loaded: boolean;
  toast: { text: string; icon: string; key: number } | null;
  achievementPopup: { name: string; desc: string; icon: string; key: number } | null;
  hud: { zone: string; prompt: string | null; minimap: { x: number; z: number; yaw: number } | null };
  setScreen: (s: Screen, game?: string) => void;
  hydrate: () => Promise<void>;
  patchSave: (fn: (s: GameSave) => void) => void;
  updateSettings: (p: Partial<Settings>) => void;
  showToast: (text: string, icon?: string) => void;
  award: (id: string) => void;
  setHud: (p: Partial<StoreState['hud']>) => void;
  resetSave: () => void;
}

let saveDebounce: number | null = null;
function persist(save: GameSave) {
  if (saveDebounce) window.clearTimeout(saveDebounce);
  saveDebounce = window.setTimeout(() => void saveGame(save), 900);
}

export const useStore = create<StoreState>((set, get) => ({
  screen: 'intro',
  activeGame: null,
  save: freshSave(),
  settings: defaultSettings(),
  loaded: false,
  toast: null,
  achievementPopup: null,
  hud: { zone: 'Paradise Island', prompt: null, minimap: null },

  setScreen: (s, game) => {
    audio.click();
    set({ screen: s, activeGame: game ?? null });
    if (s === 'menu') audio.setMood('menu');
    else if (s === 'world') audio.setMood('island');
    else if (s === 'surprise') audio.setMood('night');
    else if (s === 'arcade' || s === 'game') audio.setMood('arcade');
    else if (s === 'pet' || s === 'mansion') audio.setMood('menu');
  },

  hydrate: async () => {
    const save = (await loadGame()) ?? freshSave();
    const settings = loadSettings();
    audio.musicVolume = settings.music;
    audio.sfxVolume = settings.sfx;
    set({ save, settings, loaded: true });
  },

  patchSave: (fn) => {
    const cur = get().save;
    const next: GameSave = JSON.parse(JSON.stringify(cur));
    fn(next);
    set({ save: next });
    persist(next);
  },

  updateSettings: (p) => {
    const next = { ...get().settings, ...p };
    saveSettings(next);
    audio.setMusicVolume(next.music);
    audio.setSfxVolume(next.sfx);
    set({ settings: next });
  },

  showToast: (text, icon = '✨') => {
    set({ toast: { text, icon, key: Date.now() } });
  },

  award: (id) => {
    const { save } = get();
    if (save.achievements[id]) return;
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (!def) return;
    get().patchSave(s => { s.achievements[id] = Date.now(); });
    audio.achievement();
    set({ achievementPopup: { name: def.name, desc: def.desc, icon: def.icon, key: Date.now() } });
  },

  setHud: (p) => set({ hud: { ...get().hud, ...p } }),

  resetSave: () => {
    const fresh = freshSave();
    set({ save: fresh });
    void saveGame(fresh);
  }
}));
