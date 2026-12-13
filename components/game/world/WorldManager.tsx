"use client";
import { useGame } from "@/stores/gameStore";
import ParadiseIsland from "./ParadiseIsland";
import DreamCarnival from "./DreamCarnival";
import NeonCity from "./NeonCity";
import MysteryForest from "./MysteryForest";

export default function WorldManager() {
  const world = useGame((s) => s.save.world);
  switch (world) {
    case "dream_carnival":
      return <DreamCarnival />;
    case "neon_city":
      return <NeonCity />;
    case "mystery_forest":
      return <MysteryForest />;
    default:
      return <ParadiseIsland />;
  }
}
