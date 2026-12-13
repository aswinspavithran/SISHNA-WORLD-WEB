"use client";
import { writeSave } from "./db";
import { useGame } from "@/stores/gameStore";

let timer: ReturnType<typeof setInterval> | null = null;
let currentSaveId: string | null = null;

export async function saveNow(saveId: string): Promise<boolean> {
  const g = useGame.getState();
  if (!g.loaded) return false;
  try {
    await writeSave(saveId, g.save);
    g.markClean(Date.now());
    return true;
  } catch {
    return false;
  }
}

/** Autosave every 12s when dirty, plus explicit calls on events. */
export function startAutosave(saveId: string) {
  stopAutosave();
  currentSaveId = saveId;
  timer = setInterval(() => {
    if (useGame.getState().dirty && currentSaveId) void saveNow(currentSaveId);
  }, 12_000);
}

export function stopAutosave() {
  if (timer) clearInterval(timer);
  timer = null;
  currentSaveId = null;
}

export function triggerSave() {
  if (currentSaveId && useGame.getState().dirty) void saveNow(currentSaveId);
}

// Save when the tab is hidden/closed
if (typeof window !== "undefined") {
  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") triggerSave();
  });
}
