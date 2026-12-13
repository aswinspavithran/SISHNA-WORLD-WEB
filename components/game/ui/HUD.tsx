"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUi } from "@/stores/uiStore";
import { useGame } from "@/stores/gameStore";
import { useProfile } from "@/stores/profileStore";
import { isTouchDevice } from "./MobileControls";

function Ago({ ts }: { ts: number | null }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 5000);
    return () => clearInterval(t);
  }, []);
  if (!ts) return <span className="text-white/45">not saved yet</span>;
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  return <span className="text-emerald-300/90">saved {s < 5 ? "just now" : `${s}s ago`}</span>;
}

export default function HUD() {
  const ui = useUi();
  const coins = useGame((s) => s.save.coins);
  const gems = useGame((s) => s.save.gems);
  const tickets = useGame((s) => s.save.tickets);
  const lastSavedAt = useGame((s) => s.lastSavedAt);
  const profile = useProfile((s) => s.profile);
  const devAuthorized = useProfile((s) => s.devAuthorized);
  const [showHint, setShowHint] = useState(true);
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(isTouchDevice()), []);

  return (
    <div className="absolute inset-0 pointer-events-none z-20">
      {/* top-left: profile + save status */}
      <div className="absolute top-3 left-3 flex items-center gap-2">
        <div className="glass rounded-2xl px-3 py-2 flex items-center gap-2.5 pointer-events-auto">
          <div className="w-8 h-8 rounded-xl bg-violet-500/40 border border-violet-400/60 flex items-center justify-center font-black text-sm">
            {profile?.displayName[0] ?? "?"}
          </div>
          <div className="leading-tight">
            <div className="text-sm font-extrabold tracking-wide">
              {profile?.displayName}
              {profile?.role === "developer" && (
                <span className="ml-1.5 text-[9px] font-bold text-amber-300 border border-amber-400/50 rounded px-1 py-px align-middle">
                  DEV
                </span>
              )}
            </div>
            <div className="text-[10px] font-mono"><Ago ts={lastSavedAt} /></div>
          </div>
        </div>
      </div>

      {/* top-right: currencies + buttons */}
      <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-auto">
        <div className="glass rounded-2xl px-3 py-2 flex gap-3 text-sm font-bold">
          <span className="text-amber-300">🪙 {coins}</span>
          <span className="text-fuchsia-300">💎 {gems}</span>
          <span className="text-cyan-300">🎟 {tickets}</span>
        </div>
        <button onClick={() => ui.openPanel("settings")} className="glass w-10 h-10 rounded-2xl text-lg hover:bg-white/10" aria-label="settings">⚙️</button>
        <button onClick={() => ui.openPanel("menu")} className="glass w-10 h-10 rounded-2xl text-lg hover:bg-white/10" aria-label="menu">🏠</button>
        {devAuthorized && (
          <button
            onClick={() => ui.openPanel("devtools" as never)}
            className="glass w-10 h-10 rounded-2xl text-lg hover:bg-white/10 opacity-70 hover:opacity-100"
            title="Developer tools"
            aria-label="developer tools"
          >
            🔧
          </button>
        )}
      </div>

      {/* desktop lock hint */}
      {!touch && !ui.pointerLocked && !ui.panel && showHint && (
        <button
          onClick={() => setShowHint(false)}
          className="absolute left-1/2 -translate-x-1/2 top-16 glass rounded-full px-4 py-2 text-xs text-white/80 pointer-events-auto"
        >
          Click the world to look around · WASD move · Space jump · Shift sprint · E interact · Esc pause
        </button>
      )}

      {/* interact prompt */}
      <AnimatePresence>
        {ui.interactPrompt && !ui.panel && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            className="absolute bottom-24 left-1/2 -translate-x-1/2 glass rounded-full px-5 py-2.5 text-sm font-bold tracking-wide"
          >
            {ui.interactPrompt}
          </motion.div>
        )}
      </AnimatePresence>

      {/* toasts */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col gap-2 items-center">
        <AnimatePresence>
          {ui.toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-full px-5 py-2.5 text-sm font-semibold shadow-xl"
            >
              {t.icon && <span className="mr-1.5">{t.icon}</span>}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* credit */}
      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] text-white/35">
        Created with care by Aswin.
      </div>
    </div>
  );
}
