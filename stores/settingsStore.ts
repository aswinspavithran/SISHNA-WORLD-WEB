"use client";
import { create } from "zustand";

export type Quality = "LOW" | "MEDIUM" | "HIGH" | "ULTRA";

export interface Settings {
  quality: Quality;
  resolutionScale: number;
  musicVolume: number;
  fxVolume: number;
  sensitivity: number;
  cameraSensitivity: number;
  skipIntro: boolean;
  performanceMode: boolean;
  cloudBackup: boolean;
}

const LS_KEY = "sishna_world_settings_v1";

const defaults: Settings = {
  quality: "MEDIUM",
  resolutionScale: 1,
  musicVolume: 0.7,
  fxVolume: 0.8,
  sensitivity: 1,
  cameraSensitivity: 1,
  skipIntro: false,
  performanceMode: false,
  cloudBackup: true,
};

function load(): Settings {
  if (typeof window === "undefined") return defaults;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...defaults, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch { /* ignore */ }
  return defaults;
}

function persist(s: Settings) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

/** Auto-detect a sensible preset once per device. */
export function detectQuality(): Quality {
  if (typeof navigator === "undefined") return "MEDIUM";
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  if (mobile && (mem <= 3 || cores <= 4)) return "LOW";
  if (mobile) return "MEDIUM";
  if (mem >= 8 && cores >= 8) return "HIGH";
  return "MEDIUM";
}

interface SettingsState extends Settings {
  set: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  reset: () => void;
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...load(),
  set: (k, v) => {
    const next = { ...get(), [k]: v } as SettingsState;
    const { set: _s, reset: _r, ...persistable } = next;
    persist(persistable);
    set({ [k]: v } as Partial<SettingsState>);
  },
  reset: () => {
    persist(defaults);
    set({ ...defaults });
  },
}));

export function initQuality() {
  const s = useSettings.getState();
  if (!localStorage.getItem(LS_KEY)) {
    s.set("quality", detectQuality());
  }
}
