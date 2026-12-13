"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUi } from "@/stores/uiStore";
import { useProfile } from "@/stores/profileStore";
import { useGame } from "@/stores/gameStore";
import { useSettings } from "@/stores/settingsStore";
import { persistAvatar, loadAvatar } from "@/stores/profileStore";
import AvatarPicker from "./AvatarPicker";
import type { AvatarConfig } from "@/lib/save/types";
import { defaultSave } from "@/lib/save/types";

type Step = "cinematic" | "avatar" | "birthday-note";

export default function IntroSequence() {
  const setView = useUi((s) => s.setView);
  const openPanel = useUi((s) => s.openPanel);
  const toast = useUi((s) => s.toast);
  const profile = useProfile((s) => s.profile);
  const save = useGame((s) => s.save);
  const patch = useGame((s) => s.patch);
  const skipIntro = useSettings((s) => s.skipIntro);
  const setSkip = useSettings((s) => s.set);
  const [step, setStep] = useState<Step>("cinematic");
  const [visited, setVisited] = useState(false);
  const [avatar, setAvatar] = useState<AvatarConfig>(defaultSave().avatar);

  useEffect(() => {
    if (!profile) return;
    const v = localStorage.getItem(`sishna_world_visited__${profile.saveId}`) === "1";
    setVisited(v);
    const stored = loadAvatar(profile.saveId);
    if (stored) setAvatar(stored);
    else if (save.avatar) setAvatar(save.avatar);
    // mark visited for next time
    localStorage.setItem(`sishna_world_visited__${profile.saveId}`, "1");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  function enterWorld() {
    persistAvatar(profile!.saveId, avatar);
    patch({ avatar });
    setView("world");
    toast(`Welcome, ${profile!.displayName}!`, "✦");
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-5 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-violet-950/40 via-transparent to-fuchsia-950/40 pointer-events-none" />
      <AnimatePresence mode="wait">
        {step === "cinematic" && (
          <motion.div key="cine" exit={{ opacity: 0, y: -30 }} className="relative text-center max-w-xl">
            <motion.div
              initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", bounce: 0.45, duration: 1.1 }}
              className="text-7xl sm:text-8xl font-black text-title tracking-tighter"
            >
              SISHNA<span className="text-amber-300">WORLD</span>
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }} className="mt-6 text-2xl sm:text-3xl font-bold text-white"
            >
              Welcome to Sishna World
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ delay: 1.3 }} className="mt-3 text-white/70 italic"
            >
              A special little universe created by Aswin.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.8 }} className="mt-9 flex flex-col sm:flex-row gap-3 justify-center"
            >
              <button onClick={() => setStep("avatar")} className="btn-primary px-8 py-4 text-sm">
                ENTER WORLD
              </button>
              <button onClick={() => setStep("birthday-note")} className="btn-ghost px-8 py-4 text-sm">
                🎂 EXPLORE THE BIRTHDAY SURPRISE
              </button>
            </motion.div>

            <div className="mt-6 flex items-center justify-center gap-4 text-xs text-white/50">
              {visited && (
                <button onClick={() => { setSkip("skipIntro", true); setView("world"); }}
                  className="underline hover:text-white">
                  Skip intro next time
                </button>
              )}
              <button onClick={() => { setView("world"); }} className="underline hover:text-white">
                Skip cinematic
              </button>
            </div>
          </motion.div>
        )}

        {step === "avatar" && (
          <motion.div key="avatar" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }} className="relative flex flex-col items-center gap-5">
            <h2 className="text-2xl font-black text-title">Choose your look</h2>
            <p className="text-sm text-white/60 -mt-3">Your avatar appears in the 3D world.</p>
            <AvatarPicker value={avatar} onChange={setAvatar} />
            <div className="flex gap-3">
              <button onClick={() => setStep("cinematic")} className="btn-ghost px-6 py-3 text-sm">← Back</button>
              <button onClick={enterWorld} className="btn-primary px-8 py-3 text-sm">LET&apos;S GO ✨</button>
            </div>
          </motion.div>
        )}

        {step === "birthday-note" && (
          <motion.div key="bday" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }} className="relative glass rounded-3xl p-8 max-w-md text-center">
            <div className="text-5xl mb-3">🎂</div>
            <h2 className="text-xl font-black text-title">The Birthday Adventure</h2>
            <p className="mt-3 text-sm text-white/70 leading-relaxed">
              Seven magical stars are hidden across the world — find them all to unlock the
              Secret Birthday Treasure Room. You can start any time from the menu.
            </p>
            <p className="mt-2 text-xs text-amber-300/90">
              Status: arriving in a future development stage (TASK-013). The main world is fully
              playable right now.
            </p>
            <div className="mt-5 flex gap-3 justify-center">
              <button onClick={() => setStep("cinematic")} className="btn-ghost px-5 py-2.5 text-sm">← Back</button>
              <button onClick={() => { setView("world"); openPanel("birthday"); }}
                className="btn-primary px-6 py-2.5 text-sm">OPEN MENU</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute bottom-5 text-[11px] text-white/40">Created with care by Aswin.</div>
    </div>
  );
}
