"use client";
import { useEffect, useState } from "react";
import { useProfile } from "@/stores/profileStore";
import { useUi } from "@/stores/uiStore";
import { useGame } from "@/stores/gameStore";
import { usePerf } from "@/stores/perfStore";
import { saveNow } from "@/lib/save/autosave";
import { exportSave } from "@/lib/save/db";
import { groundAt } from "@/lib/game/regions";

type Tab = "world" | "quests" | "minigames" | "birthday" | "save" | "debug";

const TABS: { id: Tab; label: string }[] = [
  { id: "world", label: "🌍 World" },
  { id: "quests", label: "📜 Quests" },
  { id: "minigames", label: "🕹️ Mini-games" },
  { id: "birthday", label: "🎂 Birthday" },
  { id: "save", label: "💾 Save" },
  { id: "debug", label: "🐛 Debug" },
];

const TELEPORTS: { label: string; x: number; z: number }[] = [
  { label: "Spawn Beach", x: 0, z: 8 },
  { label: "Hilltop", x: -24, z: -14 },
  { label: "Lagoon", x: 34, z: -30 },
  { label: "North Forest", x: -40, z: 30 },
  { label: "East Shore", x: 55, z: 10 },
];

const REGIONS = ["paradise_island", "dream_carnival", "neon_city", "mystery_forest", "snow_adventure", "ocean_world", "galaxy_zone", "sishnas_dream_mansion"];
const MAIN_TASKS = ["explore_entrance", "visit_bridge", "interval_interaction", "visit_canteen", "find_memory_spot", "final_aswin_interaction"];

export default function DevPanel() {
  const profile = useProfile((s) => s.profile);
  const devAuthorized = useProfile((s) => s.devAuthorized);
  const panel = useUi((s) => s.panel);
  const openPanel = useUi((s) => s.openPanel);
  const toast = useUi((s) => s.toast);
  const save = useGame((s) => s.save);
  const dirty = useGame((s) => s.dirty);
  const lastSavedAt = useGame((s) => s.lastSavedAt);
  const fps = usePerf((s) => s.fps);
  const [tab, setTab] = useState<Tab>("world");
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  // Re-verify with the server every time the panel is opened
  useEffect(() => {
    if (panel !== "devtools") return;
    let alive = true;
    (async () => {
      try {
        const r = await fetch("/api/dev/verify");
        const d = (await r.json()) as { ok: boolean };
        if (alive) setAuthorized(d.ok === true);
      } catch { if (alive) setAuthorized(false); }
    })();
    const onErr = (e: ErrorEvent | PromiseRejectionEvent) =>
      setErrors((p) => [String((e as ErrorEvent).message ?? e), ...p].slice(0, 12));
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onErr as never);
    return () => {
      alive = false;
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onErr as never);
    };
  }, [panel]);

  if (panel !== "devtools") return null;
  if (authorized === null)
    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60">
        <div className="glass rounded-2xl px-6 py-4 text-sm">Verifying developer authorization…</div>
      </div>
    );
  if (!authorized || !devAuthorized || profile?.role !== "developer") {
    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 pointer-events-auto">
        <div className="glass rounded-2xl px-6 py-5 max-w-sm text-center">
          <div className="text-2xl mb-2">🔒</div>
          <div className="font-bold mb-1">Not authorized</div>
          <p className="text-sm text-white/65">Developer tools are restricted to the ASWIN profile (server-verified).</p>
          <button className="btn-ghost px-4 py-2 mt-4 text-sm" onClick={() => openPanel(null)}>Close</button>
        </div>
      </div>
    );
  }

  const btn = "btn-ghost px-3 py-2 text-xs";
  const active = "bg-amber-400/25 border-amber-400/70 text-amber-200";

  return (
    <div className="absolute inset-0 z-40 bg-black/55 backdrop-blur-sm flex items-center justify-center pointer-events-auto">
      <div className="glass rounded-3xl w-[min(94vw,760px)] max-h-[88dvh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div className="font-black text-title">🔧 Developer Tools <span className="text-[10px] text-white/45 font-mono ml-2">ASWIN only</span></div>
          <button className={btn} onClick={() => openPanel(null)}>✕ Close</button>
        </div>
        <div className="flex gap-1 px-4 pt-3 flex-wrap">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border ${tab === t.id ? active : "border-white/15 bg-white/5 text-white/70"}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto scroll-thin text-sm space-y-3">
          {tab === "world" && (
            <>
              <div className="font-bold text-white/80">Teleport</div>
              <div className="flex flex-wrap gap-2">
                {TELEPORTS.map((t) => (
                  <button key={t.label} className={btn}
                    onClick={() => {
                      const y = groundAt(useGame.getState().save.world, t.x, t.z);
                      useGame.getState().patch({ position: { x: t.x, y, z: t.z } });
                      toast(`Teleported: ${t.label}`, "⚡");
                    }}>
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="font-bold text-white/80 mt-3">Regions</div>
              <div className="flex flex-wrap gap-2">
                <button className={btn}
                  onClick={() => { useGame.getState().patch({ unlockedRegions: [...REGIONS] }); toast("All 8 regions unlocked (ASWIN save only)", "🌍"); }}>
                  Unlock all kingdoms
                </button>
                {REGIONS.map((r) => {
                  const on = save.unlockedRegions.includes(r);
                  return (
                    <button key={r} className={`${btn} ${on ? active : ""}`}
                      onClick={() => {
                        const next = on ? save.unlockedRegions.filter((x) => x !== r) : [...save.unlockedRegions, r];
                        useGame.getState().patch({ unlockedRegions: next });
                      }}>
                      {on ? "✓ " : "+ "}{r.replace(/_/g, " ")}
                    </button>
                  );
                })}
              </div>
              <button className={`${btn} mt-3`}
                onClick={() => { useGame.getState().patch({ position: { x: 0, y: groundAt(useGame.getState().save.world, 0, 8), z: 8 }, rotationY: 0 }); toast("World reset to spawn", "↺"); }}>
                Reset current world position
              </button>
              <div className="text-[11px] text-white/45 mt-2">
                Note: full region teleport map arrives with TASK-006 (world map + streaming). These island points work now.
              </div>
            </>
          )}

          {tab === "quests" && (
            <>
              <div className="font-bold text-white/80">Main story tasks (template — Jyothi College stage)</div>
              <div className="flex flex-wrap gap-2">
                {MAIN_TASKS.map((t) => {
                  const done = save.completedMainTasks.includes(t);
                  return <span key={t} className={`${btn} ${done ? active : ""}`}>{done ? "✓ " : "▫ "}{t.replace(/_/g, " ")}</span>;
                })}
              </div>
              <div className="flex gap-2 mt-2">
                <button className={btn} onClick={() => { useGame.getState().patch({ completedMainTasks: [...MAIN_TASKS] }); toast("All main tasks completed (ASWIN save only)", "📜"); }}>Complete all</button>
                <button className={btn} onClick={() => { useGame.getState().patch({ completedMainTasks: [] }); toast("Main tasks reset", "↺"); }}>Reset</button>
              </div>
              <div className="text-[11px] text-white/45">Live quest engine arrives with TASK-008/009. Values persist to ASWIN&apos;s save now.</div>
            </>
          )}

          {tab === "minigames" && (
            <>
              <div className="font-bold text-white/80">Arcade launchpad</div>
              <div className="text-[11px] text-white/55 mb-2">24 games land in TASK-007. Score store below is live.</div>
              <div className="flex gap-2">
                <button className={btn} onClick={() => { useGame.getState().patch({ miniGameScores: {} }); toast("Mini-game scores cleared", "🕹️"); }}>Reset scores</button>
                <span className="btn-ghost px-3 py-2 text-xs opacity-60">Launch any game → TASK-007</span>
              </div>
            </>
          )}

          {tab === "birthday" && (
            <>
              <div className="font-bold text-white/80">Birthday surprise testing</div>
              <div className="flex flex-wrap gap-2">
                <button className={btn}
                  onClick={() => { useGame.getState().patch({ birthdayProgress: { stars: ["s1","s2","s3","s4","s5","s6","s7"], treasureRoomUnlocked: true } }); toast("Treasure room unlocked (ASWIN save)", "🎂"); }}>
                  Unlock treasure room
                </button>
                <button className={btn}
                  onClick={() => { useGame.getState().patch({ birthdayProgress: { stars: [], treasureRoomUnlocked: false } }); toast("Birthday progress reset", "↺"); }}>
                  Reset birthday progress
                </button>
                <span className="btn-ghost px-3 py-2 text-xs opacity-60">Candles/cake/fireworks tests → TASK-013/014</span>
              </div>
            </>
          )}

          {tab === "save" && (
            <>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-black/30 rounded-xl p-3">
                <div>saveId: <b>{profile?.saveId}</b></div>
                <div>status: <b className={dirty ? "text-amber-300" : "text-emerald-300"}>{dirty ? "dirty" : "clean"}</b></div>
                <div>lastSaved: <b>{lastSavedAt ? new Date(lastSavedAt).toLocaleTimeString() : "never"}</b></div>
                <div>world: <b>{save.world}</b></div>
                <div>position: <b>{save.position.x.toFixed(1)}, {save.position.y.toFixed(1)}, {save.position.z.toFixed(1)}</b></div>
                <div>collectibles: <b>{save.collectibles.length}</b></div>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                <button className={btn} onClick={async () => { if (!profile) return; const ok = await saveNow(profile.saveId); toast(ok ? "Saved ✓" : "Save failed", "💾"); }}>Manual save</button>
                <button className={btn} onClick={() => { void exportSave(profile!.saveId); toast("Export started", "⬇️"); }}>Export</button>
                <button className={`${btn} !border-red-400/60 text-red-300`}
                  onClick={async () => {
                    if (!profile) return;
                    if (confirm("Reset ASWIN's save? This cannot be undone.")) {
                      const { resetSave } = await import("@/lib/save/db");
                      const fresh = await resetSave(profile.saveId);
                      useGame.getState().hydrate(fresh);
                      toast("ASWIN save reset", "🗑️");
                    }
                  }}>
                  Reset ASWIN save…
                </button>
              </div>
              <div className="text-[11px] text-white/45 mt-1">SISHNA&apos;s save is a separate IndexedDB namespace and is never touched by these tools.</div>
            </>
          )}

          {tab === "debug" && (
            <>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-black/30 rounded-xl p-3">
                <div>FPS: <b className={fps >= 50 ? "text-emerald-300" : fps >= 25 ? "text-amber-300" : "text-red-300"}>{fps}</b></div>
                <div>profile: <b>{profile?.key}</b></div>
                <div>errors logged: <b>{errors.length}</b></div>
                <div>assets: <b>procedural (0 external)</b></div>
              </div>
              <div className="mt-2 space-y-1 max-h-40 overflow-y-auto scroll-thin">
                {errors.length === 0 && <div className="text-[11px] text-emerald-300/80">No runtime errors captured.</div>}
                {errors.map((e, i) => <div key={i} className="text-[11px] text-red-300 font-mono break-all">{e}</div>)}
              </div>
              <div className="text-[11px] text-white/45 mt-2">Memory stats & asset inspector land with TASK-015 completion.</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
