// SISHNA WORLD — global state (zustand)
import { create } from 'zustand';
import { GameSave, freshSave, saveGame, Settings, defaultSettings, saveSettings, loadSettings, loadGame } from './save';
import { audio } from './audio';
import { ACHIEVEMENTS } from './data/world';
import { WorldId } from './data/worlds';

export type Screen =
  | 'login' | 'intro' | 'avatar' | 'menu' | 'world' | 'worldselect' | 'arcade' | 'game'
  | 'surprise' | 'mansion' | 'pet' | 'achievements' | 'settings' | 'devtools';

export type AuthRole = 'player' | 'dev' | null;

export interface AuthState { role: AuthRole; name: string; token: string | null }

const AUTH_KEY = 'sishna_world_auth_v1';

function loadSession(): AuthState {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) {
      const s = JSON.parse(raw) as AuthState;
      if ((s.role === 'player' || s.role === 'dev') && s.token) return s;
    }
  } catch { /* ignore */ }
  return { role: null, name: '', token: null };
}

function persistSession(a: AuthState) {
  try {
    if (a.role && a.token) localStorage.setItem(AUTH_KEY, JSON.stringify(a));
    else localStorage.removeItem(AUTH_KEY);
  } catch { /* ignore */ }
}

export interface StoreState {
  screen: Screen;
  activeGame: string | null;
  activeWorld: WorldId | null;
  auth: AuthState;
  save: GameSave;
  settings: Settings;
  loaded: boolean;
  toast: { text: string; icon: string; key: number } | null;
  achievementPopup: { name: string; desc: string; icon: string; key: number } | null;
  hud: { zone: string; prompt: string | null; minimap: { x: number; z: number; yaw: number } | null };
  setScreen: (s: Screen, game?: string) => void;
  setWorld: (w: WorldId | null) => void;
  login: (role: 'player' | 'dev', name: string, token: string) => void;
  logout: () => void;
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
  screen: 'login',
  activeGame: null,
  activeWorld: null,
  auth: { role: null, name: '', token: null },
  save: freshSave(),
  settings: defaultSettings(),
  loaded: false,
  toast: null,
  achievementPopup: null,
  hud: { zone: 'Sishna World', prompt: null, minimap: null },

  setScreen: (s, game) => {
    audio.click();
    set({ screen: s, activeGame: game ?? null });
    if (s === 'menu' || s === 'worldselect' || s === 'achievements' || s === 'settings' || s === 'devtools') audio.setMood('menu');
    else if (s === 'world') audio.setMood('island');
    else if (s === 'surprise') audio.setMood('night');
    else if (s === 'arcade' || s === 'game') audio.setMood('arcade');
    else if (s === 'pet' || s === 'mansion' || s === 'avatar') audio.setMood('menu');
  },

  setWorld: (w) => set({ activeWorld: w }),

  login: (role, name, token) => {
    const auth: AuthState = { role, name, token };
    persistSession(auth);
    audio.unlock();
    audio.setMood('menu');
    set({ auth, screen: 'intro' });
  },

  logout: () => {
    persistSession({ role: null, name: '', token: null });
    set({ auth: { role: null, name: '', token: null }, screen: 'login', activeWorld: null });
  },

  hydrate: async () => {
    const save = (await loadGame()) ?? freshSave();
    const settings = loadSettings();
    audio.musicVolume = settings.music;
    audio.sfxVolume = settings.sfx;
    set({ save, settings, loaded: true });

    // restore persisted login (verify the token with the server)
    const session = loadSession();
    if (session.role && session.token) {
      try {
        const res = await fetch('/api/auth', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: session.role, token: session.token })
        });
        const data = await res.json() as { ok: boolean };
        if (data.ok) {
          set({ auth: session, screen: 'intro' });
        } else {
          persistSession({ role: null, name: '', token: null });
        }
      } catch { /* network hiccup — keep session, page still gated client-side */ }
    }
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
    const key = Date.now();
    set({ toast: { text, icon, key } });
    // auto-clear so the element cannot linger over the UI
    window.setTimeout(() => {
      if (get().toast?.key === key) set({ toast: null });
    }, 2800);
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
