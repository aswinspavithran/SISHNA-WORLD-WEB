"use client";
import { motion } from "framer-motion";
import { useUi, type PanelId } from "@/stores/uiStore";
import { useProfile } from "@/stores/profileStore";
import { PanelShell, StatusPanel, HomePanel, SettingsPanel, AvatarPanel } from "./panels";
import WorldMapPanel from "./WorldMapPanel";
import GameButton from "@/components/ui/GameButton";

const NAV: { id: PanelId; icon: string; label: string; task?: string }[] = [
  { id: "home", icon: "🏠", label: "Home" },
  { id: "explore", icon: "🧭", label: "Explore", task: "TASK-006" },
  { id: "worldmap", icon: "🗺️", label: "World Map", task: "TASK-006" },
  { id: "arcade", icon: "🕹️", label: "Arcade", task: "TASK-007" },
  { id: "adventures", icon: "⚔️", label: "Adventures", task: "TASK-012" },
  { id: "avatar", icon: "👗", label: "Avatar Studio" },
  { id: "pets", icon: "🐾", label: "My Pets", task: "TASK-011" },
  { id: "mansion", icon: "🏰", label: "My Mansion", task: "TASK-011" },
  { id: "achievements", icon: "🏆", label: "Achievements", task: "TASK-012" },
  { id: "birthday", icon: "🎂", label: "Birthday Adventure", task: "TASK-013" },
  { id: "settings", icon: "⚙️", label: "Settings" },
];

const BLURB: Record<string, string> = {
  explore: "Free exploration rewards, secrets and day/night cycle arrive with the seven remaining regions.",
  worldmap: "World map, region unlocking and fast travel arrive with the world streaming stage.",
  arcade: "All 24 arcade games are built with real mechanics, scoring and difficulty selection in this stage.",
  adventures: "Missions, mystery quests, Random Fun Center and achievements arrive with the rewards stage.",
  pets: "Adoption, feeding, happiness and pet accessories arrive with the pets stage.",
  mansion: "Furniture placement, room decoration and the family system arrive with the mansion stage.",
  achievements: "Badges, currencies dashboard and collectible tracking arrive with the rewards stage.",
  birthday: "Seven hidden stars, the Secret Birthday Treasure Room and the cinematic celebration arrive in this stage. The main world stays fully playable.",
};

function NavGrid() {
  const openPanel = useUi((s) => s.openPanel);
  return (
    <PanelShell title="SISHNA WORLD">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {NAV.map((n, i) => (
          <motion.button
            key={n.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => openPanel(n.id)}
            className="rounded-2xl bg-white/6 hover:bg-white/12 border border-white/10 p-4 flex flex-col items-center gap-1.5 transition"
          >
            <span className="text-2xl">{n.icon}</span>
            <span className="text-xs font-bold">{n.label}</span>
            {n.task && <span className="text-[9px] text-amber-300/80 font-mono">{n.task}</span>}
          </motion.button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-white/55">
        <span>Single-player · Your progress auto-saves.</span>
        <GameButton
          variant="ghost"
          size="sm"
          onClick={async () => {
            await fetch("/api/auth/logout", { method: "POST" });
            window.location.reload();
          }}
        >
          Switch profile
        </GameButton>
      </div>
    </PanelShell>
  );
}

export default function MenuOverlay() {
  const panel = useUi((s) => s.panel);
  if (!panel) return null;
  if (panel === "menu") return <NavGrid />;
  if (panel === "home") return <HomePanel />;
  if (panel === "settings") return <SettingsPanel />;
  if (panel === "avatar") return <AvatarPanel />;
  if (panel === "worldmap") return <WorldMapPanel title="World Map · Fast Travel" />;
  if (panel === "explore") return <WorldMapPanel title="Explore the Regions" />;
  const meta = NAV.find((n) => n.id === panel);
  return <StatusPanel title={meta?.label ?? "Panel"} task={meta?.task ?? "TASK"} blurb={BLURB[panel] ?? "Coming in a future development stage."} />;
}
