// SISHNA WORLD — save system
// IndexedDB for the main save blob, localStorage for settings, optional Firestore cloud backup.
import { STORAGE_KEYS, FIREBASE_CONFIG } from './data/config';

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
  appearance: { outfit: string; skin: number; hair: number; height: number };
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
    appearance: { outfit: 'classic', skin: 0xffffff, hair: 0x1a1414, height: 1 },
    wardrobe: { classic: true, teal: true },
    worldVisits: {},
    npcMet: {},
    interactions: {}
  };
}

// ---------- IndexedDB helper (tiny) ----------
function idb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open('sishna_world_db', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

export async function putIDB(key: string, value: unknown): Promise<void> {
  const db = await idb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch { resolve(); }
  });
}

export async function getIDB<T>(key: string): Promise<T | null> {
  const db = await idb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('saves', 'readonly');
      const req = tx.objectStore('saves').get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

// ---------- Main save (IndexedDB with localStorage mirror) ----------
export async function saveGame(data: GameSave): Promise<void> {
  data.updatedAt = Date.now();
  try {
    await putIDB('main', data);
    localStorage.setItem(STORAGE_KEYS.save, JSON.stringify(data));
  } catch { /* storage full or blocked — keep playing */ }
  void cloudBackup(data);
}

export async function loadGame(): Promise<GameSave | null> {
  const idbSave = await getIDB<GameSave>('main');
  if (idbSave && idbSave.version) return migrate(idbSave);
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.save);
    if (raw) return migrate(JSON.parse(raw) as GameSave);
  } catch { /* ignore */ }
  return null;
}

/** Fill fields added after v1 so old saves keep working. */
function migrate(s: GameSave): GameSave {
  const fresh = freshSave();
  return {
    ...fresh,
    ...s,
    appearance: { ...fresh.appearance, ...(s.appearance ?? {}) },
    wardrobe: { ...fresh.wardrobe, ...(s.wardrobe ?? {}) },
    worldVisits: s.worldVisits ?? {},
    npcMet: s.npcMet ?? {},
    interactions: s.interactions ?? {}
  };
}

// ---------- Settings (localStorage) ----------
export interface Settings {
  music: number;         // 0..1
  sfx: number;           // 0..1
  quality: 'low' | 'medium' | 'high';
  sensitivity: number;   // camera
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

// ---------- Firebase cloud backup (optional, fails silently) ----------
let fbAttempted = false;
export async function cloudBackup(data: GameSave): Promise<void> {
  if (fbAttempted) return; // try only once per session; local saves are primary
  fbAttempted = true;
  try {
    const { initializeApp } = await import('firebase/app');
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const app = initializeApp(FIREBASE_CONFIG);
    const db = getFirestore(app);
    await setDoc(doc(db, 'saves', 'sishna_local'), JSON.parse(JSON.stringify(data)));
  } catch {
    // Cloud rules may not allow writes; offline-friendly local save is the primary system.
  }
}
