"use client";
import type { ActiveProfile } from "@/stores/profileStore";
import { useProfile } from "@/stores/profileStore";
import { useGame } from "@/stores/gameStore";
import { useSettings } from "@/stores/settingsStore";
import { useUi } from "@/stores/uiStore";
import { loadSave, writeSave } from "@/lib/save/db";
import { startAutosave } from "@/lib/save/autosave";
import { pullSave } from "@/lib/cloud/sync";

/**
 * Shared entry flow used by both session-restore and PIN login:
 * verify dev role server-side → load local save → merge newer cloud save →
 * hydrate store → start autosave → route to loading/intro/world.
 */
export async function enterProfile(p: ActiveProfile): Promise<void> {
  const setProfile = useProfile.getState().setProfile;
  const setDevAuthorized = useProfile.getState().setDevAuthorized;
  const hydrate = useGame.getState().hydrate;
  const setView = useUi.getState().setView;

  setProfile(p);

  if (p.role === "developer") {
    try {
      const v = await fetch("/api/dev/verify");
      const vd = (await v.json()) as { ok: boolean };
      setDevAuthorized(vd.ok === true);
    } catch {
      setDevAuthorized(false);
    }
  } else {
    setDevAuthorized(false);
  }

  let save = await loadSave(p.saveId);

  if (useSettings.getState().cloudBackup) {
    try {
      const timeout = new Promise<null>((r) => setTimeout(() => r(null), 4000));
      const cloud = await Promise.race([pullSave(p.saveId, save.lastSaved || 0), timeout]);
      if (cloud) {
        save = cloud;
        await writeSave(p.saveId, save);
      }
    } catch {
      /* offline: keep local */
    }
  }

  hydrate(save);
  startAutosave(p.saveId);
  setView(useSettings.getState().skipIntro ? "world" : "loading");
}
