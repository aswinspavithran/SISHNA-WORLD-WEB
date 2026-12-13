"use client";
import { create } from "zustand";
import type { AvatarConfig } from "@/lib/save/types";

export interface ActiveProfile {
  key: "sishna" | "aswin";
  saveId: string;
  displayName: string;
  role: "player" | "developer";
}

interface ProfileState {
  profile: ActiveProfile | null;
  devAuthorized: boolean; // server-verified (never client-assumed)
  setProfile: (p: ActiveProfile | null) => void;
  setDevAuthorized: (v: boolean) => void;
  clear: () => void;
}

export const useProfile = create<ProfileState>((set) => ({
  profile: null,
  devAuthorized: false,
  setProfile: (p) => set({ profile: p }),
  setDevAuthorized: (v) => set({ devAuthorized: v }),
  clear: () => set({ profile: null, devAuthorized: false }),
}));

// Avatar persisted per profile in localStorage (visual prefs; full save in IndexedDB)
export function avatarKey(saveId: string) {
  return `sishna_world_avatar__${saveId}`;
}
export function loadAvatar(saveId: string): AvatarConfig | null {
  try {
    const raw = localStorage.getItem(avatarKey(saveId));
    return raw ? (JSON.parse(raw) as AvatarConfig) : null;
  } catch { return null; }
}
export function persistAvatar(saveId: string, a: AvatarConfig) {
  try { localStorage.setItem(avatarKey(saveId), JSON.stringify(a)); } catch { /* ignore */ }
}
