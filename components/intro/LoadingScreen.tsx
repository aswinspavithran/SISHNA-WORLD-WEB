"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useUi } from "@/stores/uiStore";
import { useSettings } from "@/stores/settingsStore";

const STEPS = [
  "Waking the ocean…",
  "Growing palm trees…",
  "Painting the sky…",
  "Polishing the coins…",
  "Teaching characters to wave…",
  "Hiding seven birthday stars…",
  "Almost there…",
];

export default function LoadingScreen() {
  const setView = useUi((s) => s.setView);
  const skipIntro = useSettings((s) => s.skipIntro);
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let p = 0;
    const t = setInterval(() => {
      p = Math.min(100, p + Math.random() * 9 + 3);
      setProgress(p);
      setStep(Math.min(STEPS.length - 1, Math.floor((p / 100) * STEPS.length)));
      if (p >= 100) {
        clearInterval(t);
        window.setTimeout(() => setView(skipIntro ? "world" : "intro"), 450);
      }
    }, 160);
    return () => clearInterval(t);
  }, [setView, skipIntro]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-6 px-6 relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(/assets/backgrounds/bg_loading.webp)" }}
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#0b0e2a]/70 via-[#0b0e2a]/40 to-[#0b0e2a]/80"
        aria-hidden
      />
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
        className="w-20 h-20 rounded-full border-4 border-white/10 border-t-amber-400 border-r-violet-500"
      />
      <div className="text-center">
        <div className="text-3xl font-black text-title">SISHNA WORLD</div>
        <div className="text-sm text-white/60 mt-1 h-5">{STEPS[step]}</div>
      </div>
      <div className="w-72 max-w-[80vw] h-3 rounded-full bg-white/10 overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: "linear-gradient(90deg,#8b5cf6,#f5c542)" }}
          animate={{ width: `${progress}%` }}
          transition={{ ease: "easeOut", duration: 0.2 }}
        />
      </div>
      <div className="text-xs text-white/45 font-mono">{Math.floor(progress)}%</div>
    </div>
  );
}
