"use client";
import { create } from "zustand";
import type { SaveData, AvatarConfig } from "@/lib/save/types";
import { defaultSave } from "@/lib/save/types";

interface GameState {
  save: SaveData;
  loaded: boolean;
  dirty: boolean;
  lastSavedAt: number | null;
  hydrate: (s: SaveData) => void;
  patch: (p: Partial<SaveData>) => void;
  markClean: (ts: number) => void;
  addCoins: (n: number) => void;
  addCollectible: (id: string) => void;
  setAvatar: (a: AvatarConfig) => void;
  resetLocal: () => void;
}

export const useGame = create<GameState>((set, get) => ({
  save: defaultSave(),
  loaded: false,
  dirty: false,
  lastSavedAt: null,
  hydrate: (s) => set({ save: s, loaded: true, dirty: false, lastSavedAt: s.lastSaved || null }),
  patch: (p) => set({ save: { ...get().save, ...p }, dirty: true }),
  markClean: (ts) => set({ dirty: false, lastSavedAt: ts }),
  addCoins: (n) => {
    const s = get().save;
    set({ save: { ...s, coins: Math.max(0, s.coins + n) }, dirty: true });
  },
  addCollectible: (id) => {
    const s = get().save;
    if (s.collectibles.includes(id)) return;
    set({ save: { ...s, collectibles: [...s.collectibles, id] }, dirty: true });
  },
  setAvatar: (a) => set({ save: { ...get().save, avatar: a }, dirty: true }),
  resetLocal: () => set({ save: defaultSave(), dirty: true }),
}));
