import { heightAt } from "./terrain";

export interface Interactable {
  id: string;
  kind: "chest" | "sign" | "portal";
  label: string;
  x: number; y: number; z: number;
  reward?: number;
  collectible?: string;
}

// Fixed, authored placements (y derived from terrain).
const SPOTS: Omit<Interactable, "y">[] = [
  { id: "sign_welcome", kind: "sign", label: "Read the welcome sign", x: 0, z: 5.5 },
  { id: "chest_beach", kind: "chest", label: "Open the beach treasure", x: 16, z: 22, reward: 25, collectible: "shell_charm" },
  { id: "chest_hill", kind: "chest", label: "Open the hilltop treasure", x: -24, z: -14, reward: 40, collectible: "sunset_idol" },
  { id: "chest_lagoon", kind: "chest", label: "Open the hidden lagoon treasure", x: 34, z: -30, reward: 60, collectible: "pearl_of_waves" },
  { id: "portal_birthday", kind: "portal", label: "Glimmering invitation… (Birthday Adventure)", x: -8, z: -40 },
];

let cached: Interactable[] | null = null;
export function getInteractables(): Interactable[] {
  if (cached) return cached;
  cached = SPOTS.map((s) => ({ ...s, y: heightAt(s.x, s.z) }));
  return cached;
}
