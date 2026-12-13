import type { SaveData } from "./types";
import { defaultSave, SAVE_VERSION } from "./types";

// Separate IndexedDB namespace per profile (strict save independence).
const DB_PREFIX = "sishna_world__";
const STORE = "kv";
const KEY = "progress";

function dbName(saveId: string) {
  return `${DB_PREFIX}${saveId}`;
}

function open(saveId: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(dbName(saveId), 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

function tx<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error("IndexedDB request failed"));
  });
}

export async function loadSave(saveId: string): Promise<SaveData> {
  try {
    const db = await open(saveId);
    const raw = await tx<SaveData | undefined>(db, "readonly", (s) => s.get(KEY) as IDBRequest<SaveData | undefined>);
    db.close();
    if (raw && raw.version === SAVE_VERSION) return { ...defaultSave(saveId), ...raw };
    if (raw) return migrate(raw, saveId);
    return defaultSave(saveId);
  } catch {
    return defaultSave(saveId); // offline/unavailable -> fresh default, never crash
  }
}

function migrate(old: SaveData, saveId = ""): SaveData {
  // Future migrations land here. v1 is current.
  return { ...defaultSave(saveId), ...old, version: SAVE_VERSION };
}

export async function writeSave(saveId: string, data: SaveData): Promise<void> {
  const db = await open(saveId);
  await tx(db, "readwrite", (s) => s.put({ ...data, lastSaved: Date.now() }, KEY));
  db.close();
}

export async function resetSave(saveId: string): Promise<SaveData> {
  const fresh = defaultSave(saveId);
  await writeSave(saveId, fresh);
  return fresh;
}

export async function exportSave(saveId: string): Promise<string> {
  const data = await loadSave(saveId);
  return JSON.stringify(data, null, 2);
}

export async function importSave(saveId: string, json: string): Promise<SaveData> {
  const parsed = JSON.parse(json) as SaveData;
  if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid save file");
  const merged = { ...defaultSave(saveId), ...parsed, version: SAVE_VERSION };
  await writeSave(saveId, merged);
  return merged;
}
