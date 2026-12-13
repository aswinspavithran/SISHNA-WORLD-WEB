"use client";
import { useRef, useMemo, useLayoutEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Stars, Grid } from "@react-three/drei";
import { regionInteractables, getNeonBuildings } from "@/lib/game/regions";
import { windowFacade } from "@/lib/game/textures";

const NEON_COLORS = ["#22d3ee", "#f472b6", "#fde68a", "#a78bfa"];

interface TowerData {
  x: number; z: number; w: number; d: number; h: number;
  tiers: { w: number; d: number; h: number; y: number }[];
  variant: number;
  antenna: boolean;
  strips: {
    vertical: boolean; y: number; color: string; side: number;
    offset: number; idx: number;
  }[];
}

function useFacadeTextures() {
  return useMemo(() => {
    const t1 = windowFacade({ seed: 11, cols: 7, rows: 14, litRatio: 0.45 });
    const t2 = windowFacade({ seed: 22, cols: 5, rows: 22, litRatio: 0.38, bg: "#0b0b16" });
    const t3 = windowFacade({ seed: 33, cols: 9, rows: 9, litRatio: 0.5, bg: "#0d0a16" });
    const t4 = windowFacade({ seed: 44, cols: 6, rows: 18, litRatio: 0.32, bg: "#0a0d16" });
    return [t1, t2, t3, t4];
  }, []);
}

function Buildings() {
  const facades = useFacadeTextures();

  const data: TowerData[] = useMemo(() => {
    const b = getNeonBuildings();
    let seed = 424242;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    return b.map((bld, i) => {
      const h = 14 + rnd() * 40;
      const tiers: TowerData["tiers"] = [];
      // stacked setbacks — kills the pure-box silhouette
      if (h > 34 && rnd() > 0.35) {
        const h1 = h * (0.5 + rnd() * 0.12);
        const h2 = h * (0.28 + rnd() * 0.1);
        const h3 = h - h1 - h2;
        tiers.push({ w: bld.w, d: bld.d, h: h1, y: 0 });
        tiers.push({ w: bld.w * 0.74, d: bld.d * 0.74, h: h2, y: h1 });
        if (h3 > 4) tiers.push({ w: bld.w * 0.48, d: bld.d * 0.48, h: h3, y: h1 + h2 });
      } else if (h > 24 && rnd() > 0.45) {
        const h1 = h * 0.68;
        tiers.push({ w: bld.w, d: bld.d, h: h1, y: 0 });
        tiers.push({ w: bld.w * 0.78, d: bld.d * 0.78, h: h - h1, y: h1 });
      } else {
        tiers.push({ w: bld.w, d: bld.d, h, y: 0 });
      }
      const strips: TowerData["strips"] = Array.from({ length: 2 }, (_, s) => ({
        vertical: rnd() > 0.5,
        y: 2 + rnd() * (h - 5),
        color: NEON_COLORS[Math.floor(rnd() * NEON_COLORS.length)],
        side: Math.floor(rnd() * 4),
        offset: (rnd() - 0.5) * bld.w * 0.5,
        idx: i * 10 + s,
      }));
      return {
        x: bld.x, z: bld.z, w: bld.w, d: bld.d, h,
        tiers, variant: Math.floor(rnd() * 4), antenna: rnd() > 0.55, strips,
      };
    });
  }, []);

  return (
    <group>
      {data.map((b, i) => (
        <group key={i}>
          {/* sidewalk plinth */}
          <mesh position={[b.x, 0.09, b.z]} receiveShadow>
            <boxGeometry args={[b.w + 2.6, 0.18, b.d + 2.6]} />
            <meshStandardMaterial color="#171722" roughness={0.9} />
          </mesh>
          {b.tiers.map((t, ti) => (
            <mesh key={ti} position={[b.x, t.y + t.h / 2, b.z]} castShadow receiveShadow>
              <boxGeometry args={[t.w, t.h, t.d]} />
              <meshStandardMaterial
                color="#0e0e1a"
                map={facades[b.variant]}
                emissiveMap={facades[b.variant]}
                emissive="#ffffff"
                emissiveIntensity={0.95}
                roughness={0.5}
                metalness={0.35}
              />
            </mesh>
          ))}
          {/* roof rim + antenna */}
          <mesh position={[b.x, b.h + 0.15, b.z]}>
            <boxGeometry args={[b.tiers[b.tiers.length - 1].w + 0.3, 0.3, b.tiers[b.tiers.length - 1].d + 0.3]} />
            <meshStandardMaterial color="#1e1b4b" emissive="#4f46e5" emissiveIntensity={0.5} />
          </mesh>
          {b.antenna && (
            <group position={[b.x, b.h, b.z]}>
              <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[0.06, 0.1, 4, 6]} />
                <meshStandardMaterial color="#52525b" metalness={0.7} roughness={0.4} />
              </mesh>
              <mesh position={[0, 4.1, 0]}>
                <sphereGeometry args={[0.16, 8, 8]} />
                <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.4} toneMapped={false} />
              </mesh>
            </group>
          )}
          {/* neon strips */}
          {b.strips.map((s) => {
            const topTier = b.tiers[b.tiers.length - 1];
            const halfW = b.w / 2 + 0.06;
            const halfD = b.d / 2 + 0.06;
            let pos: [number, number, number] = [b.x, s.y, b.z];
            let scale: [number, number, number] = [0.12, 0.5, 0.5];
            if (s.vertical) {
              if (s.side === 0) { pos = [b.x + halfW, b.h / 2, b.z + s.offset]; scale = [0.12, b.h * 0.84, 0.35]; }
              else if (s.side === 1) { pos = [b.x - halfW, b.h / 2, b.z + s.offset]; scale = [0.12, b.h * 0.84, 0.35]; }
              else if (s.side === 2) { pos = [b.x + s.offset, b.h / 2, b.z + halfD]; scale = [0.35, b.h * 0.84, 0.12]; }
              else { pos = [b.x + s.offset, b.h / 2, b.z - halfD]; scale = [0.35, b.h * 0.84, 0.12]; }
            } else {
              const ty = Math.min(s.y, b.h - 1.5);
              if (s.side === 2) { pos = [b.x, ty, b.z + halfD]; scale = [b.w * 0.8, 0.4, 0.12]; }
              else if (s.side === 3) { pos = [b.x, ty, b.z - halfD]; scale = [b.w * 0.8, 0.4, 0.12]; }
              else if (s.side === 0) { pos = [b.x + halfW, ty, b.z]; scale = [0.12, 0.4, b.d * 0.8]; }
              else { pos = [b.x - halfW, ty, b.z]; scale = [0.12, 0.4, b.d * 0.8]; }
            }
            void topTier;
            return (
              <mesh key={s.idx} position={pos} scale={scale}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={s.color} emissive={s.color} emissiveIntensity={1.7} toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

function Streets() {
  const dashes = useRef<THREE.InstancedMesh>(null);
  const count = 44;
  useLayoutEffect(() => {
    if (!dashes.current) return;
    const m = new THREE.Matrix4();
    let idx = 0;
    for (let x = -66; x <= 66 && idx < count; x += 7) {
      if (Math.abs(x) < 4) continue;
      m.makeTranslation(x, 0.05, 0);
      dashes.current.setMatrixAt(idx++, m);
    }
    for (let z = -66; z <= 66 && idx < count; z += 7) {
      if (Math.abs(z) < 4) continue;
      m.makeRotationY(Math.PI / 2);
      m.setPosition(0, 0.05, z);
      dashes.current.setMatrixAt(idx++, m);
    }
    // clear the rest
    m.makeScale(0, 0, 0);
    for (; idx < count; idx++) dashes.current.setMatrixAt(idx, m);
    dashes.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={dashes} args={[undefined, undefined, count]}>
      <boxGeometry args={[2.6, 0.04, 0.28]} />
      <meshStandardMaterial color="#e2e8f0" emissive="#cbd5e1" emissiveIntensity={0.5} toneMapped={false} />
    </instancedMesh>
  );
}

function NeonSigns() {
  const signs = useMemo(
    () => [
      { x: 8.4, y: 9, z: 16, ry: -Math.PI / 2, c: "#f472b6", w: 5 },
      { x: -8.4, y: 7, z: -24, ry: Math.PI / 2, c: "#22d3ee", w: 4.5 },
      { x: -24, y: 12, z: 8.4, ry: 0, c: "#fde68a", w: 5.5 },
      { x: 24, y: 16, z: -8.4, ry: Math.PI, c: "#a78bfa", w: 4 },
      { x: 0.1, y: 11, z: -8.4, ry: Math.PI, c: "#22d3ee", w: 6 },
      { x: -0.1, y: 8, z: 24.4, ry: 0, c: "#f472b6", w: 5 },
    ],
    []
  );
  return (
    <group>
      {signs.map((s, i) => (
        <group key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}>
          <mesh castShadow>
            <boxGeometry args={[s.w, 1.6, 0.18]} />
            <meshStandardMaterial color="#0b0b14" roughness={0.6} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <boxGeometry args={[s.w - 0.4, 1.1, 0.06]} />
            <meshStandardMaterial color={s.c} emissive={s.c} emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <pointLight position={[8, 10, 16]} color="#f472b6" intensity={30} distance={34} />
      <pointLight position={[-8, 8, -24]} color="#22d3ee" intensity={30} distance={34} />
      <pointLight position={[0, 12, 24]} color="#a78bfa" intensity={26} distance={32} />
    </group>
  );
}

function HoverCars() {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (a.current) {
      a.current.position.set(((t * 14 + 60) % 120) - 60, 1.4, -4);
      a.current.rotation.y = Math.PI / 2;
    }
    if (b.current) {
      b.current.position.set(60 - ((t * 11 + 30) % 120), 1.8, 4);
      b.current.rotation.y = -Math.PI / 2;
    }
  });
  return (
    <group>
      <mesh ref={a} castShadow>
        <boxGeometry args={[3.4, 0.7, 1.5]} />
        <meshStandardMaterial color="#e11d48" emissive="#e11d48" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      <mesh ref={b} castShadow>
        <boxGeometry args={[3.4, 0.7, 1.5]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function NeonInteractables() {
  const list = regionInteractables("neon_city");
  return (
    <group>
      {list.map((it) =>
        it.kind === "chest" ? (
          <group key={it.id} position={[it.x, it.y, it.z]}>
            <mesh position={[0, 0.4, 0]} castShadow>
              <boxGeometry args={[1.2, 0.8, 0.9]} />
              <meshStandardMaterial color="#1e1b4b" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0.85, 0]} castShadow>
              <boxGeometry args={[1.24, 0.3, 0.94]} />
              <meshStandardMaterial color="#312e81" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0.55, 0.46]}>
              <boxGeometry args={[0.22, 0.3, 0.06]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2} toneMapped={false} />
            </mesh>
          </group>
        ) : (
          <group key={it.id} position={[it.x, it.y, it.z]}>
            <mesh position={[0, 1, 0]} castShadow>
              <boxGeometry args={[0.16, 2, 0.16]} />
              <meshStandardMaterial color="#312e81" metalness={0.5} />
            </mesh>
            <mesh position={[0, 1.9, 0]} castShadow>
              <boxGeometry args={[1.8, 0.9, 0.1]} />
              <meshStandardMaterial color="#0ea5e9" emissive="#22d3ee" emissiveIntensity={1.2} toneMapped={false} />
            </mesh>
          </group>
        )
      )}
    </group>
  );
}

export default function NeonCity() {
  return (
    <>
      <color attach="background" args={["#050510"]} />
      <fog attach="fog" args={["#0a0a1a", 70, 260]} />
      <Stars radius={140} depth={50} count={2600} factor={4} saturation={0} fade speed={0.6} />
      <hemisphereLight args={["#1e293b", "#050510", 0.5]} />
      <directionalLight position={[40, 70, 20]} intensity={0.6} color="#bcd4ff" castShadow
        shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-far={200} shadow-camera-left={-80} shadow-camera-right={80}
        shadow-camera-top={80} shadow-camera-bottom={-80} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[260, 260]} />
        <meshStandardMaterial color="#08080f" roughness={0.85} metalness={0.2} envMapIntensity={0.4} />
      </mesh>
      <Grid
        position={[0, 0.03, 0]}
        args={[260, 260]}
        cellSize={4}
        cellThickness={0.55}
        cellColor="#155e75"
        sectionSize={16}
        sectionThickness={1.1}
        sectionColor="#22d3ee"
        fadeDistance={150}
        infiniteGrid
      />
      <Buildings />
      <Streets />
      <NeonSigns />
      <HoverCars />
      <NeonInteractables />
    </>
  );
}
