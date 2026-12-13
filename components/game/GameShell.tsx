"use client";
import { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import WorldManager from "./world/WorldManager";
import PlayerController from "./player/PlayerController";
import HUD from "./ui/HUD";
import MobileControls from "./ui/MobileControls";
import Effects from "./Effects";
import MenuOverlay from "@/components/menu/MenuOverlay";
import DevPanel from "@/components/dev/DevPanel";
import { useSettings } from "@/stores/settingsStore";
import { useUi } from "@/stores/uiStore";
import { usePerf } from "@/stores/perfStore";

function FpsCounter() {
  const frames = useMemo(() => ({ n: 0, t: 0 }), []);
  const setFps = usePerf((s) => s.setFps);
  useFrame((_, dt) => {
    frames.n++;
    frames.t += dt;
    if (frames.t >= 0.5) {
      setFps(Math.round(frames.n / frames.t));
      frames.n = 0;
      frames.t = 0;
    }
  });
  return null;
}

/** Procedural image-based lighting (no network) — realistic reflections on metals/water. */
function ImageBasedLighting() {
  return (
    <Environment resolution={128} frames={1}>
      <color attach="background" args={["#1a1a2e"]} />
      <Lightformer form="rect" intensity={2.4} position={[0, 6, -10]} scale={[14, 7, 1]} color="#d6ecff" />
      <Lightformer form="rect" intensity={1.6} position={[9, 4, 5]} scale={[7, 7, 1]} color="#ffe7c4" />
      <Lightformer form="rect" intensity={1.3} position={[-9, 5, 3]} scale={[7, 7, 1]} color="#ded0ff" />
      <Lightformer form="circle" intensity={1.8} rotation-x={Math.PI / 2} position={[0, 12, 0]} scale={[10, 10, 1]} color="#ffffff" />
    </Environment>
  );
}

const MAX_DPR: Record<string, number> = { LOW: 1, MEDIUM: 1.5, HIGH: 2, ULTRA: 2 };

export default function GameShell() {
  const quality = useSettings((s) => s.quality);
  const resScale = useSettings((s) => s.resolutionScale);
  const panel = useUi((s) => s.panel);
  const openPanel = useUi((s) => s.openPanel);
  const view = useUi((s) => s.view);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const ui = useUi.getState();
        if (ui.panel) ui.openPanel(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (panel && document.pointerLockElement) document.exitPointerLock();
  }, [panel]);

  const dpr = useMemo(
    () => [0.75, Math.min(MAX_DPR[quality] ?? 1.5, resScale * (quality === "ULTRA" ? 2 : 1.5))] as [number, number],
    [quality, resScale]
  );

  return (
    <div className="fixed inset-0">
      <Canvas
        shadows={quality !== "LOW"}
        dpr={dpr}
        camera={{ fov: 58, near: 0.1, far: 480, position: [0, 6, 16] }}
        gl={{
          antialias: quality === "LOW",
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.08;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
        style={{ touchAction: "none" }}
      >
        <Suspense fallback={null}>
          <WorldManager />
          <PlayerController />
        </Suspense>
        <ImageBasedLighting />
        <FpsCounter />
        <Effects quality={quality} />
      </Canvas>

      <HUD />
      <MobileControls />
      <MenuOverlay />
      <DevPanel />
      {view !== "world" && null}
      {panel === null && null}
      <button className="hidden" onClick={() => openPanel(null)} aria-hidden />
    </div>
  );
}
