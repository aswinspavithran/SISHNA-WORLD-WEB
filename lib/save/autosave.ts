"use client";
import { writeSave } from "./db";
import { useGame } from "@/stores/gameStore";
import { useSettings } from "@/stores/settingsStore";
import { pushSave } from "@/lib/cloud/sync";

let timer: ReturnType<typeof setInterval> | null = null;
let currentSaveId: string | null = null;
let cloudTimer: ReturnType<typeof setTimeout> | null = null;

export async function saveNow(saveId: string): Promise<boolean> {
  const g = useGame.getState();
  if (!g.loaded) return false;
  try {
    await writeSave(saveId, g.save);
    g.markClean(Date.now());
    scheduleCloudPush(saveId);
    return true;
  } catch {
    return false;
  }
}

/** Debounced cloud backup after local writes (never blocks gameplay). */
export function scheduleCloudPush(saveId: string) {
  if (!useSettings.getState().cloudBackup) return;
  if (cloudTimer) clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => {
    const g = useGame.getState();
    if (g.loaded) void pushSave(saveId, g.save);
  }, 4000);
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
  if (cloudTimer) clearTimeout(cloudTimer);
  timer = null;
  cloudTimer = null;
  currentSaveId = null;
}

export function triggerSave() {
  if (currentSaveId && useGame.getState().dirty) void saveNow(currentSaveId);
}

if (typeof window !== "undefined") {
  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") triggerSave();
  });
}
