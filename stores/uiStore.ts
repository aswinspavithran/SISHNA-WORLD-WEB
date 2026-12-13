"use client";
import { create } from "zustand";

export type View = "profile" | "loading" | "intro" | "world";
export type PanelId =
  | "home" | "explore" | "worldmap" | "arcade" | "adventures"
  | "avatar" | "pets" | "mansion" | "achievements" | "birthday"
  | "settings" | "menu" | "devtools";

export interface Toast { id: number; text: string; icon?: string }

interface UiState {
  view: View;
  panel: PanelId | null;
  paused: boolean;
  toasts: Toast[];
  interactPrompt: string | null;
  pointerLocked: boolean;
  setPointerLocked: (v: boolean) => void;
  setView: (v: View) => void;
  openPanel: (p: PanelId | null) => void;
  setPaused: (p: boolean) => void;
  toast: (text: string, icon?: string) => void;
  dismissToast: (id: number) => void;
  setInteractPrompt: (t: string | null) => void;
}

let toastId = 0;

export const useUi = create<UiState>((set, get) => ({
  view: "profile",
  panel: null,
  paused: false,
  toasts: [],
  interactPrompt: null,
  pointerLocked: false,
  setPointerLocked: (v) => set({ pointerLocked: v }),
  setView: (v) => set({ view: v }),
  openPanel: (p) => set({ panel: p, paused: p !== null }),
  setPaused: (p) => set({ paused: p }),
  toast: (text, icon) => {
    const id = ++toastId;
    set({ toasts: [...get().toasts, { id, text, icon }] });
    setTimeout(() => get().dismissToast(id), 3200);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setInteractPrompt: (t) => set({ interactPrompt: t }),
}));
