"use client";
import { useEffect, useRef } from "react";
import { useProfile, type ActiveProfile } from "@/stores/profileStore";
import { useUi } from "@/stores/uiStore";
import { useSettings, initQuality } from "@/stores/settingsStore";
import { enterProfile } from "@/lib/sessionFlow";
import ProfileSelect from "@/components/profile/ProfileSelect";
import LoadingScreen from "@/components/intro/LoadingScreen";
import IntroSequence from "@/components/intro/IntroSequence";
import GameShell from "@/components/game/GameShell";
import { PROFILE_LIST } from "@/lib/auth/profiles";

export default function AppRoot() {
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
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
        const def = PROFILE_LIST.find((x) => x.key === data.profile!.key)!;
        const p: ActiveProfile = {
          key: data.profile.key,
          saveId: data.profile.saveId,
          displayName: def.displayName,
          role: data.profile.role,
        };
        await enterProfile(p);
      } catch {
        setView("profile");
      }
    })();
  }, [setView]);

  if (view === "profile") return <ProfileSelect />;
  if (view === "loading") return <LoadingScreen />;
  if (view === "intro") return <IntroSequence />;
  return <GameShell />;
}
