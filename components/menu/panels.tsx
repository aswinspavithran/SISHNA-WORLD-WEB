"use client";
import { useState } from "react";
import { useGame } from "@/stores/gameStore";
import { useProfile } from "@/stores/profileStore";
import { useSettings } from "@/stores/settingsStore";
import { useUi } from "@/stores/uiStore";
import { saveNow } from "@/lib/save/autosave";
import { exportSave as exp, importSave } from "@/lib/save/db";
import { subscribeCloud, type CloudStatus } from "@/lib/cloud/sync";
import { useState as useReactState, useEffect as useReactEffect } from "react";
import AvatarPicker from "@/components/intro/AvatarPicker";
import { persistAvatar } from "@/stores/profileStore";
import GameButton from "@/components/ui/GameButton";
import { WARDROBE, WARDROBE_CATEGORIES, type WardrobeCategory } from "@/lib/game/wardrobe";

export function PanelShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm pointer-events-auto">
      <div className="glass rounded-3xl p-6 w-[min(92vw,640px)] max-h-[86dvh] overflow-y-auto scroll-thin">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-black text-title">{title}</h2>
          <button onClick={() => useUi.getState().openPanel(null)} className="btn-ghost px-4 py-1.5 text-sm">
            Close
          </button>
        </div>
        {children}
        <div className="mt-5 text-[10px] text-white/35 text-center">Created with care by Aswin.</div>
      </div>
    </div>
  );
}

export function StatusPanel({ title, task, blurb }: { title: string; task: string; blurb: string }) {
  return (
    <PanelShell title={title}>
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm leading-relaxed">
        <div className="font-bold text-amber-300 mb-1">Under construction — {task}</div>
        <p className="text-white/75">{blurb}</p>
        <p className="mt-3 text-white/50 text-xs">
          This system is scheduled in DEVELOPMENT/MASTER_TASK_LIST.md. Everything listed as DONE there
          is fully playable — nothing here is a decorative mockup of finished work.
        </p>
      </div>
    </PanelShell>
  );
}

export function HomePanel() {
  const profile = useProfile((s) => s.profile);
  const coins = useGame((s) => s.save.coins);
  const regions = useGame((s) => s.save.unlockedRegions);
  return (
    <PanelShell title={`Welcome, ${profile?.displayName ?? ""}!`}>
      <div className="space-y-3 text-sm">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/5 p-3 text-center"><div className="text-2xl">🪙</div><div className="font-bold">{coins}</div><div className="text-[10px] text-white/50">Coins</div></div>
          <div className="rounded-2xl bg-white/5 p-3 text-center"><div className="text-2xl">🌍</div><div className="font-bold">{regions.length}/8</div><div className="text-[10px] text-white/50">Regions</div></div>
          <div className="rounded-2xl bg-white/5 p-3 text-center"><div className="text-2xl">🏆</div><div className="font-bold">0</div><div className="text-[10px] text-white/50">Achievements</div></div>
        </div>
        <p className="text-white/75">
          <b>Four regions are open</b> — Paradise Island, Dream Carnival, Neon City and Mystery
          Forest. Open the <b>World Map</b> to travel, and hunt the glowing treasure chests in
          every region.
        </p>
        <p className="text-white/60 text-xs">
          Progress auto-saves to this profile&apos;s private save file every few seconds.
        </p>
      </div>
    </PanelShell>
  );
}

export function SettingsPanel() {
  const s = useSettings();
  const profile = useProfile((st) => st.profile);
  const [msg, setMsg] = useState<string | null>(null);
  const row = (label: string, control: React.ReactNode) => (
    <div className="flex items-center justify-between py-2.5 border-b border-white/8">
      <span className="text-sm text-white/80">{label}</span>{control}
    </div>
  );
  const sel = (v: string, on: (x: string) => void, opts: string[]) => (
    <select value={v} onChange={(e) => on(e.target.value)} className="bg-white/10 rounded-lg px-2 py-1 text-sm">
      {opts.map((o) => <option key={o} value={o} className="bg-[#160b3a]">{o}</option>)}
    </select>
  );
  const range = (v: number, on: (x: number) => void, min: number, max: number, step: number) => (
    <input type="range" min={min} max={max} step={step} value={v}
      onChange={(e) => on(Number(e.target.value))} className="w-36 accent-amber-400" />
  );
  return (
    <PanelShell title="Settings">
      <div className="text-sm">
        {row("Graphics quality", sel(s.quality, (v) => s.set("quality", v as never), ["LOW", "MEDIUM", "HIGH", "ULTRA"]))}
        {row("Resolution scale", range(s.resolutionScale, (v) => s.set("resolutionScale", v), 0.5, 1, 0.05))}
        {row("Music volume", range(s.musicVolume, (v) => s.set("musicVolume", v), 0, 1, 0.05))}
        {row("Effects volume", range(s.fxVolume, (v) => s.set("fxVolume", v), 0, 1, 0.05))}
        {row("Move sensitivity", range(s.sensitivity, (v) => s.set("sensitivity", v), 0.3, 2, 0.1))}
        {row("Camera sensitivity", range(s.cameraSensitivity, (v) => s.set("cameraSensitivity", v), 0.3, 2, 0.1))}
        {row("Cloud backup (Firebase)", (
          <span className="flex items-center gap-2">
            <CloudStatusPill />
            <input type="checkbox" checked={s.cloudBackup}
              onChange={(e) => s.set("cloudBackup", e.target.checked)}
              className="w-5 h-5 accent-amber-400" />
          </span>
        ))}
        {row("Skip intro on login", (
          <input type="checkbox" checked={s.skipIntro} onChange={(e) => s.set("skipIntro", e.target.checked)} className="w-5 h-5 accent-amber-400" />
        ))}
        {row("Fullscreen", (
          <button className="btn-ghost px-3 py-1 text-xs"
            onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
            Toggle
          </button>
        ))}
        {row("Save now", (
          <button className="btn-ghost px-3 py-1 text-xs"
            onClick={async () => {
              if (!profile) return;
              const ok = await saveNow(profile.saveId);
              setMsg(ok ? "Saved ✓" : "Save failed");
            }}>Save</button>
        ))}
        {row("Export save", (
          <button className="btn-ghost px-3 py-1 text-xs"
            onClick={async () => {
              if (!profile) return;
              const json = await exp(profile.saveId);
              const blob = new Blob([json], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `${profile.saveId}.json`;
              a.click();
              setMsg("Exported ✓");
            }}>Download</button>
        ))}
        {row("Import save", (
          <input type="file" accept="application/json" className="text-xs"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f || !profile) return;
              try {
                const text = await f.text();
                const data = await importSave(profile.saveId, text);
                useGame.getState().hydrate(data);
                setMsg("Imported ✓");
              } catch { setMsg("Invalid file"); }
            }} />
        ))}
        {row("Reset settings", <button className="btn-ghost px-3 py-1 text-xs" onClick={() => s.reset()}>Reset</button>)}
      </div>
      {msg && <div className="mt-3 text-xs text-emerald-300">{msg}</div>}
      <p className="mt-3 text-[11px] text-white/45">
        Audio sliders take full effect when the audio system lands (TASK-016). Graphics quality
        adjusts pixel ratio and shadow quality live.
      </p>
    </PanelShell>
  );
}

export function AvatarPanel() {
  const profile = useProfile((s) => s.profile);
  const avatar = useGame((s) => s.save.avatar);
  const patch = useGame((s) => s.patch);
  const toast = useUi((s) => s.toast);
  const [draft, setDraft] = useState(avatar);
  const [cat, setCat] = useState<WardrobeCategory>("identity");
  const items = WARDROBE.filter((w) => w.category === cat);
  return (
    <PanelShell title="Avatar Studio">
      <div className="flex flex-col items-center gap-4">
        <AvatarPicker value={draft} onChange={setDraft} />

        {/* Wardrobe (TASK-026) — outfit-only patches, identity is never touched */}
        <div className="w-full">
          <div className="text-[10px] tracking-[0.3em] text-amber-200/80 uppercase font-bold text-center mb-2">
            Wardrobe
          </div>
          <div className="flex flex-wrap gap-1.5 justify-center mb-2.5">
            {WARDROBE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                  cat === c.id
                    ? "border-amber-400 bg-amber-400/20 text-amber-200"
                    : "border-white/15 bg-white/5 text-white/60 hover:bg-white/10"
                }`}
              >
                {c.icon} {c.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
            {items.map((it) => {
              const active = Object.entries(it.patch).every(
                ([k, v]) => (draft as unknown as Record<string, unknown>)[k] === v,
              );
              return (
                <button
                  key={it.id}
                  onClick={() => setDraft({ ...draft, ...it.patch })}
                  className={`text-left px-3 py-2 rounded-xl border text-xs font-bold transition ${
                    active
                      ? "border-amber-400/80 bg-amber-400/15 text-amber-100"
                      : "border-white/12 bg-white/5 text-white/70 hover:bg-white/10"
                  }`}
                >
                  {it.label}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-white/40 mt-1.5 text-center">
            Clothing changes the outfit only — face &amp; body stay you ✦
          </p>
        </div>

        <GameButton
          variant="primary"
          onClick={() => {
            patch({ avatar: draft });
            if (profile) persistAvatar(profile.saveId, draft);
            toast("Avatar saved - see you in the world!", "✨");
          }}
        >
          SAVE LOOK
        </GameButton>
      </div>
    </PanelShell>
  );
}


const CLOUD_LABEL: Record<CloudStatus, string> = {
  checking: "checking…",
  ready: "synced ✓",
  "auth-needed": "enable Anonymous auth",
  offline: "offline — local only",
  error: "error",
  disabled: "off",
};

function CloudStatusPill() {
  const [st, setSt] = useReactState<{ status: CloudStatus; detail: string; lastSyncAt: number | null }>({
    status: "checking",
    detail: "",
    lastSyncAt: null,
  });
  useReactEffect(() => subscribeCloud((s) => setSt({ ...s })), []);
  const color =
    st.status === "ready" ? "text-emerald-300" :
    st.status === "auth-needed" ? "text-amber-300" :
    st.status === "checking" ? "text-white/60" : "text-white/50";
  return (
    <span className={`text-[10px] font-mono ${color}`} title={st.detail}>
      {CLOUD_LABEL[st.status]}
      {st.status === "ready" && st.lastSyncAt ? ` ${Math.max(0, Math.round((Date.now() - st.lastSyncAt) / 1000))}s` : ""}
    </span>
  );
}
