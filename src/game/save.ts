// SISHNA WORLD — save system
// IndexedDB for the main save blob, localStorage for settings, optional
// Firestore cloud backup (fails silently — the game works fully offline).
import { STORAGE_KEYS, FIREBASE_CONFIG } from './data/config';
import type { HumanLook } from './data/characters';

export interface SavedLook { id: string; name: string; look: HumanLook }

export interface GameSave {
  version: number;
  updatedAt: number;
  profile: {
    name: string;
    coins: number;
    gems: number;
    level: number;
    xp: number;
  };
  collectibles: Record<string, true>;
  talkedTo: Record<string, true>;
  birthdayStars: string[];
  birthdayCompleted: boolean;
  surprise: { started: boolean; phase: number; discoveries: Record<string, true>; completed: boolean; wish: string };
  pet: { adopted: boolean; name: string; happiness: number; hunger: number; level: number; lastCare: number } | null;
  mansion: Record<string, string>;
  scores: Record<string, { high: number; plays: number }>;
  achievements: Record<string, number>;
  companionAswin: boolean;
  playerPos: [number, number] | null;
  playSeconds: number;
  appearance: { outfit: string; skin: number; hair: number; height: number; custom?: HumanLook | null; looks?: SavedLook[] };
  wardrobe: Record<string, true>;
  worldVisits: Record<string, number>;
  npcMet: Record<string, true>;
  interactions: Record<string, true>;
}

export function freshSave(): GameSave {
  return {
    version: 1,
    updatedAt: 0,
    profile: { name: 'Sishna', coins: 0, gems: 0, level: 1, xp: 0 },
    collectibles: {},
    talkedTo: {},
    birthdayStars: [],
    birthdayCompleted: false,
    surprise: { started: false, phase: 0, discoveries: {}, completed: false, wish: '' },
    pet: null,
    mansion: {},
    scores: {},
    achievements: {},
    companionAswin: false,
    playerPos: null,
    playSeconds: 0,
    appearance: { outfit: 'classic', skin: 0xd9a678, hair: 0x18120e, height: 1 },
    wardrobe: { classic: true, teal: true },
    worldVisits: {},
    npcMet: {},
    interactions: {}
  };
}

export function mergeSave(raw: Partial<GameSave> | null | undefined): GameSave {
  const base = freshSave();
  if (!raw || typeof raw !== 'object') return base;
  const merged: GameSave = {
    ...base,
    ...raw,
    profile: { ...base.profile, ...(raw.profile || {}) },
    surprise: { ...base.surprise, ...(raw.surprise || {}) },
    appearance: { ...base.appearance, ...(raw.appearance || {}) }
  };
  return merged;
}

// ---------- IndexedDB helper (tiny) ----------
function idb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open('sishna_world', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveGame(save: GameSave): Promise<void> {
  save.updatedAt = Date.now();
  try {
    const db = await idb();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction('saves', 'readwrite');
        tx.objectStore('saves').put(save, 'main');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    // localStorage mirror (instant hydration + robustness)
    try { localStorage.setItem(STORAGE_KEYS.save, JSON.stringify(save)); } catch { /* quota */ }
    void cloudPush(save);
  } catch { /* never break gameplay on save errors */ }
}

export async function loadGame(): Promise<GameSave | null> {
  try {
    const db = await idb();
    if (db) {
      const v = await new Promise<GameSave | null>((resolve) => {
        const tx = db.transaction('saves', 'readonly');
        const req = tx.objectStore('saves').get('main');
        req.onsuccess = () => resolve((req.result as GameSave) || null);
        req.onerror = () => resolve(null);
      });
      if (v) return mergeSave(v);
    }
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.save) : null;
    if (raw) return mergeSave(JSON.parse(raw));
  } catch { /* ignore */ }
  return null;
}

// ---------- optional Firestore cloud backup ----------
let cloudBusy = false;
async function cloudPush(save: GameSave): Promise<void> {
  if (cloudBusy) return;
  cloudBusy = true;
  try {
    const { initializeApp } = await import('firebase/app');
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const app = initializeApp(FIREBASE_CONFIG);
    const db = getFirestore(app);
    await setDoc(doc(db, 'saves', 'main'), JSON.parse(JSON.stringify(save)));
  } catch { /* offline / rules deny / not configured — fine */ }
  finally { cloudBusy = false; }
}

// ---------- settings ----------
export interface Settings {
  music: number;
  sfx: number;
  quality: 'low' | 'medium' | 'high';
  sensitivity: number;
  showMinimap: boolean;
}

export function defaultSettings(): Settings {
  return { music: 0.5, sfx: 0.7, quality: 'high', sensitivity: 1, showMinimap: true };
}

export function saveSettings(s: Settings) {
  try { localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(s)); } catch { /* ignore */ }
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (raw) return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return defaultSettings();
}
