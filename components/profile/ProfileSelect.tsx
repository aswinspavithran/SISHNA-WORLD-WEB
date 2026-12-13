"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence, type MotionStyle } from "framer-motion";
import { PROFILE_LIST, type ProfileDef } from "@/lib/auth/profiles";
import { type ActiveProfile } from "@/stores/profileStore";
import { enterProfile } from "@/lib/sessionFlow";
import GameButton from "@/components/ui/GameButton";

/** Deterministic sparkle field (seeded — SSR/hydration safe). */
function makeSparkles(count: number) {
  let s = 42;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: count }, () => ({
    left: `${rnd() * 100}%`,
    top: `${rnd() * 100}%`,
    size: `${3 + rnd() * 5}px`,
    d: `${2.4 + rnd() * 3.6}s`,
    d2: `${6 + rnd() * 8}s`,
    dl: `${-rnd() * 6}s`,
  }));
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];
const KEY_LETTERS: Record<string, string> = {
  "1": "", "2": "ABC", "3": "DEF", "4": "GHI", "5": "JKL",
  "6": "MNO", "7": "PQRS", "8": "TUV", "9": "WXYZ", "0": "",
};

export default function ProfileSelect() {
  const [selected, setSelected] = useState<ProfileDef | null>(null);
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sparkles = useMemo(() => makeSparkles(28), []);
  const bgRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPin("");
    setError(null);
  }, [selected]);

  async function login(pinOverride?: string) {
    if (!selected || busy) return;
    const value = pinOverride ?? pin;
    if (value.length !== 5) {
      setError("Enter all 5 digits.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileKey: selected.key, pin: value }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Login failed. Try again.");
        setPin("");
        return;
      }
      const p: ActiveProfile = {
        key: selected.key,
        saveId: selected.saveId,
        displayName: selected.displayName,
        role: selected.role,
      };
      await enterProfile(p); // routes to loading → intro → world
    } catch {
      setError("Could not enter the world. Check your connection and try again.");
      setPin("");
    } finally {
      setBusy(false);
    }
  }

  function press(d: string) {
    if (busy || pin.length >= 5) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 5) {
      // pass the COMPLETE pin — the old closure bug sent only 4 digits
      window.setTimeout(() => void login(next), 200);
    }
  }

  const ready = pin.length === 5 && !busy;

  /** Mouse parallax — mutates refs directly (no re-render). */
  function onMove(e: React.MouseEvent) {
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    if (bgRef.current)
      bgRef.current.style.transform = `scale(1.1) translate3d(${-x * 26}px, ${-y * 16}px, 0)`;
    if (circleRef.current)
      circleRef.current.style.transform = `translate3d(${-x * 44}px, ${-y * 30}px, 0)`;
  }

  const accent = selected?.accent ?? "#8b5cf6";

  return (
    <div
      className="min-h-dvh flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
      onMouseMove={onMove}
    >
      {/* ── L0: parallax fantasy backdrop ── */}
      <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden>
        <div
          className="absolute inset-[-4%]"
          style={{ animation: "lb-drift 22s ease-in-out infinite" }}
        >
          <div
            ref={bgRef}
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: "url(/assets/backgrounds/bg_main_menu.webp)",
              transition: "transform 0.7s cubic-bezier(.22,.61,.36,1)",
            }}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0e2a]/70 via-[#0b0e2a]/40 to-[#0b0e2a]/85" />
        {/* drifting glow orbs */}
        <div className="lb-orb" style={{ left: "8%", top: "18%", width: 220, height: 220, background: "rgba(139,92,246,0.35)", "--d": "17s" } as React.CSSProperties} />
        <div className="lb-orb" style={{ right: "6%", top: "55%", width: 260, height: 260, background: "rgba(245,197,66,0.22)", "--d": "21s" } as React.CSSProperties} />
        <div className="lb-orb" style={{ left: "55%", bottom: "4%", width: 180, height: 180, background: "rgba(34,211,238,0.2)", "--d": "14s" } as React.CSSProperties} />
        {/* twinkling stars */}
        {sparkles.map((sp, i) => (
          <span
            key={i}
            className="lb-star"
            style={{
              left: sp.left,
              top: sp.top,
              "--s": sp.size,
              "--d": sp.d,
              "--d2": sp.d2,
              "--dl": sp.dl,
            } as React.CSSProperties}
          />
        ))}
        {/* shooting star */}
        <div className="lb-shooting" />
      </div>

      {/* ── L1: rotating magic circle behind content ── */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2"
        aria-hidden
      >
        <div
          ref={circleRef}
          style={{ transition: "transform 0.9s cubic-bezier(.22,.61,.36,1)" }}
          className="relative w-[min(88vw,640px)] aspect-square"
        >
          <div className="magic-ring magic-spin inset-0 border border-dashed border-violet-300/30" />
          <div className="magic-ring magic-spin-rev inset-[8%] border-2 border-dotted border-amber-200/25" />
          <div className="magic-ring magic-spin inset-[16%] border border-violet-400/20" style={{ boxShadow: "0 0 70px rgba(139,92,246,0.22) inset" }} />
          {/* rune marks (static layer) */}
          <div className="absolute inset-0">
            {["✦", "❖", "✧", "❋", "✦", "❖", "✧", "❋"].map((r, i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <span
                  key={i}
                  className="absolute text-violet-200/50 text-lg"
                  style={{
                    left: `calc(50% + ${Math.cos(a) * 46}% - 0.7em)`,
                    top: `calc(50% + ${Math.sin(a) * 46}% - 0.7em)`,
                  }}
                >
                  {r}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── L2: content (z-10 — always above backdrop) ── */}
      <div className="relative z-10 flex flex-col items-center w-full max-w-2xl">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", bounce: 0.45, duration: 0.9 }}
          className="text-center mb-7"
        >
          <div className="text-[10px] sm:text-[11px] tracking-[0.55em] text-amber-200/85 uppercase font-semibold mb-2.5">
            ✦ Welcome, traveler ✦
          </div>
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-black text-title title-glow leading-tight">
            SISHNA WORLD
          </h1>
          <div className="mt-3 flex items-center justify-center gap-3">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-300/80" />
            <p className="text-white/75 italic font-medium text-sm sm:text-base">
              A World of Endless Little Adventures.
            </p>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-300/80" />
          </div>
          <p className="mt-2 text-[11px] text-white/45">Created with care by Aswin</p>
        </motion.div>

        <AnimatePresence mode="wait">
          {/* ── Profile chooser ── */}
          {!selected ? (
            <motion.div
              key="cards"
              initial={{ opacity: 0, scale: 0.95, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -12 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full"
            >
              {PROFILE_LIST.map((p, i) => (
                <motion.button
                  key={p.key}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.14, type: "spring", bounce: 0.4 }}
                  onClick={() => setSelected(p)}
                  className="fantasy-card glass rounded-3xl p-6 text-left"
                  style={
                    {
                      "--acc": p.accent,
                      "--acc-glow": `${p.accent}66`,
                      borderColor: `${p.accent}66`,
                    } as unknown as MotionStyle
                  }
                >
                  <span className="card-shine" aria-hidden />
                  {/* crest medallion */}
                  <div className="relative w-16 h-16 mb-4">
                    <div
                      className="absolute inset-0 rounded-full blur-lg"
                      style={{ background: `${p.accent}55` }}
                      aria-hidden
                    />
                    <div
                      className="relative w-16 h-16 rounded-full flex items-center justify-center font-display text-2xl font-black border-2"
                      style={{
                        borderColor: p.accent,
                        background: `linear-gradient(140deg, ${p.accent}55, rgba(10,6,30,0.85))`,
                        boxShadow: `0 0 22px ${p.accent}77`,
                        color: "#fff",
                      }}
                    >
                      {p.displayName[0]}
                    </div>
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-bold tracking-wide text-white">
                    {p.displayName}
                  </div>
                  <div className="text-sm text-white/60 mt-1">
                    {p.role === "developer" ? "Developer & Player" : "Player"}
                  </div>
                  <div className="text-[11px] text-white/40 mt-3 font-mono">{p.saveId}</div>
                  <div
                    className="mt-4 text-xs font-bold tracking-widest"
                    style={{ color: p.accent }}
                  >
                    TAP TO ENTER ✦
                  </div>
                </motion.button>
              ))}
            </motion.div>
          ) : (
            /* ── PIN gate ── */
            <motion.div
              key="pin"
              initial={{ opacity: 0, x: 44 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -44 }}
              transition={{ type: "spring", bounce: 0.3, duration: 0.55 }}
              className="glass rounded-3xl p-6 w-full max-w-sm relative overflow-hidden"
              style={
                { "--acc": accent, "--acc-glow": `${accent}66` } as unknown as MotionStyle
              }
            >
              <div className="flex items-center justify-between mb-5">
                <button
                  onClick={() => {
                    if (!busy) setSelected(null);
                  }}
                  className="text-white/60 hover:text-white text-sm font-semibold transition-colors"
                >
                  ← Back
                </button>
                <div className="font-display font-bold tracking-wider" style={{ color: accent }}>
                  {selected.displayName}
                </div>
                <button
                  onClick={() => setShowPin((v) => !v)}
                  className="text-white/60 hover:text-white text-xs font-bold tracking-wider transition-colors"
                >
                  {showPin ? "HIDE" : "SHOW"}
                </button>
              </div>

              {/* gem slots */}
              <motion.div
                key={error ? `e${pin.length}` : "ok"}
                animate={error ? { x: [0, -9, 9, -7, 7, 0] } : {}}
                transition={{ duration: 0.4 }}
                className="flex justify-center gap-3 mb-5"
              >
                {[0, 1, 2, 3, 4].map((i) => {
                  const filled = Boolean(pin[i]);
                  return (
                    <motion.div
                      key={i}
                      animate={
                        filled
                          ? { scale: [1, 1.28, 1], rotate: [0, 8, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.3 }}
                      className="w-10 h-12 rounded-xl flex items-center justify-center text-xl font-black border"
                      style={{
                        borderColor: error
                          ? "#f87171"
                          : filled
                            ? accent
                            : "rgba(255,255,255,0.22)",
                        background: filled
                          ? `linear-gradient(160deg, ${accent}44, rgba(255,255,255,0.08))`
                          : "rgba(255,255,255,0.05)",
                        boxShadow: filled
                          ? `0 0 14px ${accent}66, inset 0 0 10px ${accent}33`
                          : "none",
                        color: "#fff",
                      }}
                    >
                      {showPin ? (pin[i] ?? "") : filled ? "✦" : ""}
                    </motion.div>
                  );
                })}
              </motion.div>

              {/* keypad */}
              <div className="grid grid-cols-3 gap-2.5">
                {KEYS.map((k, idx) =>
                  k === "" ? (
                    <div key={idx} />
                  ) : (
                    <motion.button
                      key={idx}
                      whileTap={{ scale: 0.88 }}
                      disabled={busy}
                      onClick={() => (k === "⌫" ? setPin(pin.slice(0, -1)) : press(k))}
                      className="key-btn h-14 flex flex-col items-center justify-center leading-none disabled:opacity-40"
                    >
                      <span className="text-xl font-bold">{k}</span>
                      {KEY_LETTERS[k] && (
                        <span className="text-[8px] tracking-[0.18em] text-white/45 mt-0.5">
                          {KEY_LETTERS[k]}
                        </span>
                      )}
                    </motion.button>
                  ),
                )}
              </div>

              {/* EXPLICIT unlock button — always available once 5 digits are in */}
              <GameButton
                variant="gold"
                size="lg"
                fullWidth
                disabled={!ready}
                onClick={() => void login()}
                className={`mt-4 shine-sweep ${ready ? "ready-pulse" : ""}`}
              >
                {busy
                  ? "ENTERING THE WORLD…"
                  : ready
                    ? "UNLOCK & ENTER WORLD ✨"
                    : "ENTER 5 DIGITS TO UNLOCK"}
              </GameButton>

              <div className="h-6 mt-3 text-center text-sm">
                {busy && <span className="text-white/60">Verifying the magic…</span>}
                {!busy && error && <span className="text-red-400 font-semibold">{error}</span>}
                {!busy && !error && (
                  <span className="text-white/35 text-xs">
                    Enters automatically after the 5th digit
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-7 text-[11px] text-white/40 max-w-md text-center leading-relaxed"
        >
          Two profiles · Independent saves · Same game world.
          <br />
          PINs are verified securely on the server and never stored in the browser.
        </motion.p>
      </div>
    </div>
  );
}
