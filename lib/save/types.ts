export interface Vec3 { x: number; y: number; z: number }

export interface AvatarConfig {
  style: "sunny" | "star" | "mint" | "rose" | "sky";
  hairColor: string;
  outfitColor: string;
  accessory: "none" | "bow" | "cap" | "glasses";
}

export interface SaveData {
  version: number;
  world: string;
  position: Vec3;
  rotationY: number;
  checkpoint: string;
  coins: number;
  gems: number;
  tickets: number;
  unlockedRegions: string[];
  discoveredLocations: string[];
  collectibles: string[];
  completedMainTasks: string[];
  avatar: AvatarConfig;
  miniGameScores: Record<string, number>;
  achievements: string[];
  companionPrefs: { sahishna: boolean; aswinOutside: boolean };
  birthdayProgress: { stars: string[]; treasureRoomUnlocked: boolean };
  memoryWorldProgress: { unlocked: string[]; currentLocation: string };
  lastSaved: number;
}

export const SAVE_VERSION = 1;

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    world: "paradise_island",
    position: { x: 0, y: 2, z: 8 },
    rotationY: 0,
    checkpoint: "spawn",
    coins: 50,
    gems: 0,
    tickets: 0,
    unlockedRegions: ["paradise_island"],
    discoveredLocations: [],
    collectibles: [],
    completedMainTasks: [],
    avatar: { style: "sunny", hairColor: "#3b2314", outfitColor: "#8b5cf6", accessory: "bow" },
    miniGameScores: {},
    achievements: [],
    companionPrefs: { sahishna: false, aswinOutside: false },
    birthdayProgress: { stars: [], treasureRoomUnlocked: false },
    memoryWorldProgress: { unlocked: [], currentLocation: "" },
    lastSaved: 0,
  };
}
