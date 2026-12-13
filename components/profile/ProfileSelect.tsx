"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PROFILE_LIST, type ProfileDef } from "@/lib/auth/profiles";
import { type ActiveProfile } from "@/stores/profileStore";
import { enterProfile } from "@/lib/sessionFlow";
import GameButton from "@/components/ui/GameButton";

export default function ProfileSelect() {
  const [selected, setSelected] = useState<ProfileDef | null>(null);
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(/assets/backgrounds/bg_main_menu.webp)" }}
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#0b0e2a]/75 via-[#0b0e2a]/45 to-[#0b0e2a]/85"
        aria-hidden
      />
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-violet-600/25 blur-3xl" />
      <div className="absolute -bottom-40 -right-24 w-[28rem] h-[28rem] rounded-full bg-amber-400/15 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative text-center mb-8"
      >
        <h1 className="text-5xl sm:text-6xl font-black text-title tracking-tight">SISHNA WORLD</h1>
        <p className="mt-2 text-white/70 italic">A World of Endless Little Adventures.</p>
        <p className="mt-1 text-xs text-white/45">Created with care by Aswin</p>
      </motion.div>

      <AnimatePresence mode="wait">
        {!selected ? (
          <motion.div
            key="cards"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full max-w-2xl"
          >
            {PROFILE_LIST.map((p, i) => (
              <motion.button
                key={p.key}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.12 }}
                onClick={() => setSelected(p)}
                className="glass rounded-3xl p-6 text-left hover:scale-[1.02] active:scale-95 transition-transform"
                style={{ borderColor: `${p.accent}66` }}
              >
                <div
                  className="w-16 h-16 rounded-2xl mb-4 flex items-center justify-center text-3xl font-black"
                  style={{ background: `${p.accent}33`, border: `1.5px solid ${p.accent}` }}
                >
                  {p.displayName[0]}
                </div>
                <div className="text-2xl font-extrabold tracking-wide">{p.displayName}</div>
                <div className="text-sm text-white/60 mt-1">
                  {p.role === "developer" ? "Developer & Player" : "Player"}
                </div>
                <div className="text-[11px] text-white/40 mt-3 font-mono">{p.saveId}</div>
                <div className="mt-4 text-xs font-bold" style={{ color: p.accent }}>
                  TAP TO ENTER →
                </div>
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="pin"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            className="glass rounded-3xl p-6 w-full max-w-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => { if (!busy) setSelected(null); }}
                className="text-white/60 hover:text-white text-sm"
              >
                ← Back
              </button>
              <div className="font-extrabold tracking-wider" style={{ color: selected.accent }}>
                {selected.displayName}
              </div>
              <button
                onClick={() => setShowPin((v) => !v)}
                className="text-white/60 hover:text-white text-xs"
              >
                {showPin ? "HIDE" : "SHOW"}
              </button>
            </div>

            <motion.div
              key={error ? `e${pin.length}` : "ok"}
              animate={error ? { x: [0, -8, 8, -6, 6, 0] } : {}}
              className="flex justify-center gap-3 mb-5"
            >
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-10 h-12 rounded-xl flex items-center justify-center text-xl font-black border"
                  style={{
                    borderColor: error ? "#f87171" : ready ? "#34d399" : `${selected.accent}88`,
                    background: "rgba(255,255,255,0.06)",
                  }}
                >
                  {showPin ? (pin[i] ?? "") : pin[i] ? "•" : ""}
                </div>
              ))}
            </motion.div>

            <div className="grid grid-cols-3 gap-2.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, idx) =>
                k === "" ? (
                  <div key={idx} />
                ) : (
                  <motion.button
                    key={idx}
                    whileTap={{ scale: 0.9 }}
                    disabled={busy}
                    onClick={() => (k === "⌫" ? setPin(pin.slice(0, -1)) : press(k))}
                    className="btn-ghost h-14 text-xl font-bold disabled:opacity-40"
                  >
                    {k}
                  </motion.button>
                )
              )}
            </div>

            {/* EXPLICIT unlock button — always available once 5 digits are in */}
            <GameButton
              variant="gold"
              size="lg"
              fullWidth
              disabled={!ready}
              onClick={() => void login()}
              className="mt-4"
            >
              {busy ? "ENTERING THE WORLD…" : ready ? "UNLOCK & ENTER WORLD ✨" : "ENTER 5 DIGITS TO UNLOCK"}
            </GameButton>

            <div className="h-6 mt-3 text-center text-sm">
              {busy && <span className="text-white/60">Verifying…</span>}
              {!busy && error && <span className="text-red-400">{error}</span>}
              {!busy && !error && <span className="text-white/35 text-xs">Enters automatically after the 5th digit</span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-8 text-[11px] text-white/35 max-w-md text-center">
        Two profiles · Independent saves · Same game world. PINs are verified securely on the
        server and never stored in the browser.
      </p>
    </div>
  );
}
