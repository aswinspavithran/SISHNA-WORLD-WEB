"use client";
import type { AvatarConfig } from "@/lib/save/types";

export const AVATAR_STYLES: { id: AvatarConfig["style"]; label: string; hair: string; outfit: string }[] = [
  { id: "sunny", label: "Sunny", hair: "#3b2314", outfit: "#f59e0b" },
  { id: "star", label: "Star", hair: "#1f1b2e", outfit: "#8b5cf6" },
  { id: "mint", label: "Mint", hair: "#2f3e2a", outfit: "#34d399" },
  { id: "rose", label: "Rose", hair: "#4a1f2b", outfit: "#f472b6" },
  { id: "sky", label: "Sky", hair: "#1e3a5f", outfit: "#38bdf8" },
];

const HAIRS = ["#3b2314", "#111827", "#7c2d12", "#f59e0b", "#e9d5ff", "#ef4444"];
const OUTFITS = ["#8b5cf6", "#f59e0b", "#34d399", "#f472b6", "#38bdf8", "#ef4444"];
const ACCESSORIES: AvatarConfig["accessory"][] = ["none", "bow", "cap", "glasses"];

export function AvatarPreview({ a, size = 120 }: { a: AvatarConfig; size?: number }) {
  const s = size;
  return (
    <svg width={s} height={s} viewBox="0 0 120 120" aria-label="avatar preview">
      <defs>
        <radialGradient id="glow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#glow)" />
      {/* body */}
      <rect x="38" y="66" width="44" height="40" rx="14" fill={a.outfitColor} />
      {/* arms */}
      <rect x="26" y="70" width="14" height="30" rx="7" fill={a.outfitColor} opacity="0.85" />
      <rect x="80" y="70" width="14" height="30" rx="7" fill={a.outfitColor} opacity="0.85" />
      {/* head */}
      <circle cx="60" cy="44" r="24" fill="#ffd9b8" />
      {/* hair */}
      <path d="M36 44 a24 24 0 0 1 48 0 v4 q-6 -14 -24 -14 q-18 0 -24 14 z" fill={a.hairColor} />
      {a.style === "rose" && <path d="M36 46 q-6 16 2 26 q-10 -4 -10 -18 z" fill={a.hairColor} />}
      {a.style === "sky" && <path d="M84 46 q6 16 -2 26 q10 -4 10 -18 z" fill={a.hairColor} />}
      {/* eyes */}
      <circle cx="52" cy="46" r="3" fill="#20143a" />
      <circle cx="68" cy="46" r="3" fill="#20143a" />
      <path d="M54 54 q6 5 12 0" stroke="#c2604a" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* accessories */}
      {a.accessory === "bow" && (
        <g fill="#f472b6">
          <path d="M74 26 l10 -6 v12 z" /><path d="M74 26 l10 6 v-12 z" /><circle cx="74" cy="26" r="3" />
        </g>
      )}
      {a.accessory === "cap" && (
        <g><path d="M38 34 a22 20 0 0 1 44 0 z" fill="#ef4444" /><rect x="78" y="32" width="16" height="5" rx="2" fill="#ef4444" /></g>
      )}
      {a.accessory === "glasses" && (
        <g stroke="#1f2937" strokeWidth="2.5" fill="rgba(255,255,255,0.35)">
          <circle cx="52" cy="46" r="7" /><circle cx="68" cy="46" r="7" /><line x1="59" y1="46" x2="61" y2="46" />
        </g>
      )}
    </svg>
  );
}

export default function AvatarPicker({
  value,
  onChange,
}: {
  value: AvatarConfig;
  onChange: (a: AvatarConfig) => void;
}) {
  return (
    <div className="glass rounded-3xl p-5 w-full max-w-md">
      <div className="flex items-center gap-5">
        <div className="shrink-0">{<AvatarPreview a={value} />}</div>
        <div className="flex-1 space-y-3 text-left">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/50 mb-1.5">Style</div>
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_STYLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onChange({ ...value, style: s.id, hairColor: s.hair, outfitColor: s.outfit })}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                    value.style === s.id
                      ? "border-amber-400 bg-amber-400/20 text-amber-200"
                      : "border-white/20 bg-white/5 text-white/70 hover:bg-white/10"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/50 mb-1.5">Hair colour</div>
            <div className="flex gap-1.5">
              {HAIRS.map((c) => (
                <button key={c} onClick={() => onChange({ ...value, hairColor: c })}
                  className={`w-7 h-7 rounded-full border-2 ${value.hairColor === c ? "border-amber-400 scale-110" : "border-white/25"}`}
                  style={{ background: c }} aria-label={`hair ${c}`} />
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/50 mb-1.5">Outfit colour</div>
            <div className="flex gap-1.5">
              {OUTFITS.map((c) => (
                <button key={c} onClick={() => onChange({ ...value, outfitColor: c })}
                  className={`w-7 h-7 rounded-full border-2 ${value.outfitColor === c ? "border-amber-400 scale-110" : "border-white/25"}`}
                  style={{ background: c }} aria-label={`outfit ${c}`} />
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/50 mb-1.5">Accessory</div>
            <div className="flex gap-1.5">
              {ACCESSORIES.map((ac) => (
                <button key={ac} onClick={() => onChange({ ...value, accessory: ac })}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    value.accessory === ac ? "border-amber-400 bg-amber-400/20" : "border-white/20 bg-white/5"
                  }`}>
                  {ac}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
