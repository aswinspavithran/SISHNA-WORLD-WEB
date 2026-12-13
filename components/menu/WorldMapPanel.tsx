"use client";
import { motion } from "framer-motion";
import { REGIONS, groundAt } from "@/lib/game/regions";
import { useGame } from "@/stores/gameStore";
import { useUi } from "@/stores/uiStore";
import { PanelShell } from "./panels";

const REGION_ART: Record<string, { bg: string; icon: string; img?: string }> = {
  paradise_island: { bg: "from-sky-500/40 to-emerald-500/30", icon: "🌴", img: "/assets/worlds/thumb_paradise.webp" },
  dream_carnival: { bg: "from-pink-500/40 to-amber-400/30", icon: "🎡", img: "/assets/worlds/thumb_carnival.webp" },
  neon_city: { bg: "from-cyan-400/40 to-violet-600/30", icon: "🌃", img: "/assets/worlds/thumb_neon.webp" },
  mystery_forest: { bg: "from-green-700/40 to-teal-500/30", icon: "🌲", img: "/assets/worlds/thumb_forest.webp" },
  snow_adventure: { bg: "from-blue-200/40 to-slate-400/30", icon: "⛰️" },
  ocean_world: { bg: "from-blue-600/40 to-teal-400/30", icon: "🌊" },
  galaxy_zone: { bg: "from-indigo-600/40 to-fuchsia-500/30", icon: "🪐" },
  sishnas_dream_mansion: { bg: "from-amber-300/40 to-rose-400/30", icon: "🏰" },
};

export default function WorldMapPanel({ title = "World Map" }: { title?: string }) {
  const current = useGame((s) => s.save.world);
  const discovered = useGame((s) => s.save.discoveredLocations);
  const patch = useGame((s) => s.patch);
  const toast = useUi((s) => s.toast);
  const openPanel = useUi((s) => s.openPanel);

  function travel(id: string, name: string, sx: number, sz: number) {
    const y = groundAt(id, sx, sz);
    const locs = discovered.includes(id) ? discovered : [...discovered, id];
    patch({
      world: id,
      position: { x: sx, y, z: sz },
      rotationY: 0,
      discoveredLocations: locs,
    });
    toast(`Fast travel: ${name}`, "🗺️");
    openPanel(null);
  }

  return (
    <PanelShell title={title}>
      <p className="text-xs text-white/55 mb-3">
        Eight regions · three playable today · the rest arrive as marked in the task tracker.
        Your position saves automatically when you travel.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {REGIONS.map((r, i) => {
          const art = REGION_ART[r.id] ?? { bg: "from-white/20 to-white/10", icon: "🌍" };
          const isCurrent = current === r.id;
          const playable = r.status === "playable";
          return (
            <motion.button
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              disabled={!playable}
              onClick={() => playable && travel(r.id, r.name, r.spawn.x, r.spawn.z)}
              className={`relative overflow-hidden rounded-2xl border p-4 text-left transition
                ${playable ? "border-white/20 hover:border-amber-400/70 hover:scale-[1.015] cursor-pointer"
                  : "border-white/8 opacity-60 cursor-not-allowed"}`}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${art.bg} pointer-events-none`} />
              {art.img && (
                <div
                  className="absolute inset-0 bg-cover bg-center pointer-events-none"
                  style={{ backgroundImage: `url(${art.img})` }}
                  aria-hidden
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e2a]/90 via-[#0b0e2a]/40 to-transparent pointer-events-none" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{art.icon}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full
                    ${playable ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/40"
                      : "bg-white/10 text-white/60 border border-white/15"}`}>
                    {playable ? (isCurrent ? "YOU ARE HERE" : "PLAYABLE") : r.task}
                  </span>
                </div>
                <div className="mt-2 font-extrabold tracking-wide">{r.name}</div>
                <div className="text-[11px] text-white/65 mt-0.5">{r.tagline}</div>
                {playable && !isCurrent && (
                  <div className="mt-2 text-[11px] font-bold text-amber-300">TRAVEL →</div>
                )}
                {isCurrent && <div className="mt-2 text-[11px] font-bold text-emerald-300">Current region</div>}
                {!playable && <div className="mt-2 text-[11px] text-white/45">Coming soon — tracked in {r.task}</div>}
              </div>
            </motion.button>
          );
        })}
      </div>
    </PanelShell>
  );
}
