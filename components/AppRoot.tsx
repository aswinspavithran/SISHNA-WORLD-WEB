"use client";
import { useEffect, useRef } from "react";
import { useProfile, type ActiveProfile } from "@/stores/profileStore";
import { useUi } from "@/stores/uiStore";
import { useGame } from "@/stores/gameStore";
import { useSettings, initQuality } from "@/stores/settingsStore";
import { loadSave } from "@/lib/save/db";
import { startAutosave, stopAutosave } from "@/lib/save/autosave";
import ProfileSelect from "@/components/profile/ProfileSelect";
import LoadingScreen from "@/components/intro/LoadingScreen";
import IntroSequence from "@/components/intro/IntroSequence";
import GameShell from "@/components/game/GameShell";
import { PROFILE_LIST } from "@/lib/auth/profiles";

export default function AppRoot() {
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
  const setProfile = useProfile((s) => s.setProfile);
  const setDevAuthorized = useProfile((s) => s.setDevAuthorized);
  const hydrate = useGame((s) => s.hydrate);
  const booted = useRef(false);

  // Boot: restore session (server-signed cookie) or show profile selection
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    initQuality();
    (async () => {
      try {
        const res = await fetch("/api/auth/session");
        const data = (await res.json()) as {
          profile: { key: "sishna" | "aswin"; saveId: string; role: "player" | "developer" } | null;
        };
        if (!data.profile) {
          setView("profile");
          return;
        }
        const p: ActiveProfile = {
          key: data.profile.key,
          saveId: data.profile.saveId,
          displayName: PROFILE_LIST.find((x) => x.key === data.profile!.key)!.displayName,
          role: data.profile.role,
        };
        setProfile(p);
        if (p.role === "developer") {
          // Server-side verification — never trust the cookie alone for dev powers
          try {
            const v = await fetch("/api/dev/verify");
            const vd = (await v.json()) as { ok: boolean };
            setDevAuthorized(vd.ok === true);
          } catch { setDevAuthorized(false); }
        }
        const save = await loadSave(p.saveId);
        hydrate(save);
        startAutosave(p.saveId);
        const skip = useSettings.getState().skipIntro;
        setView(skip ? "world" : "loading");
      } catch {
        setView("profile");
      }
    })();
    return () => stopAutosave();
  }, [setView, setProfile, setDevAuthorized, hydrate]);

  if (view === "profile") return <ProfileSelect />;
  if (view === "loading") return <LoadingScreen />;
  if (view === "intro") return <IntroSequence />;
  return <GameShell />;
}
