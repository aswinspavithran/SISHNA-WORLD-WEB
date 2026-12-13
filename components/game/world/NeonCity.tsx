"use client";
import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Stars, Grid } from "@react-three/drei";
import { regionInteractables, getNeonBuildings } from "@/lib/game/regions";

const NEON_COLORS = ["#22d3ee", "#f472b6", "#fde68a", "#a78bfa"];

function Buildings() {
  const data = useMemo(() => {
    const b = getNeonBuildings();
    let seed = 424242;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    return b.map((bld, i) => {
      const h = 12 + rnd() * 38;
      const strips = Array.from({ length: 2 }, (_, s) => ({
        vertical: rnd() > 0.5,
        y: 2 + rnd() * (h - 4),
        color: NEON_COLORS[Math.floor(rnd() * NEON_COLORS.length)],
        side: Math.floor(rnd() * 4), // 0 +x, 1 -x, 2 +z, 3 -z
        offset: (rnd() - 0.5) * (s === 0 ? bld.w * 0.5 : bld.d * 0.5),
        idx: i * 10 + s,
      }));
      return { ...bld, h, strips };
    });
  }, []);

  return (
    <group>
      {data.map((b, i) => (
        <group key={i}>
          <mesh position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color="#0d0d1a" roughness={0.55} metalness={0.35} />
          </mesh>
          {/* roof rim */}
          <mesh position={[b.x, b.h + 0.15, b.z]}>
            <boxGeometry args={[b.w + 0.2, 0.3, b.d + 0.2]} />
            <meshStandardMaterial color="#1e1b4b" emissive="#4f46e5" emissiveIntensity={0.55} />
          </mesh>
          {b.strips.map((s) => {
            const halfW = b.w / 2 + 0.06;
            const halfD = b.d / 2 + 0.06;
            let pos: [number, number, number] = [b.x, s.y, b.z];
            let scale: [number, number, number] = [0.12, 0.5, 0.5];
            if (s.vertical) {
              if (s.side === 0) { pos = [b.x + halfW, b.h / 2, b.z + s.offset]; scale = [0.12, b.h * 0.86, 0.35]; }
              else if (s.side === 1) { pos = [b.x - halfW, b.h / 2, b.z + s.offset]; scale = [0.12, b.h * 0.86, 0.35]; }
              else if (s.side === 2) { pos = [b.x + s.offset, b.h / 2, b.z + halfD]; scale = [0.35, b.h * 0.86, 0.12]; }
              else { pos = [b.x + s.offset, b.h / 2, b.z - halfD]; scale = [0.35, b.h * 0.86, 0.12]; }
            } else {
              if (s.side === 2) { pos = [b.x, s.y, b.z + halfD]; scale = [b.w * 0.8, 0.4, 0.12]; }
              else if (s.side === 3) { pos = [b.x, s.y, b.z - halfD]; scale = [b.w * 0.8, 0.4, 0.12]; }
              else if (s.side === 0) { pos = [b.x + halfW, s.y, b.z]; scale = [0.12, 0.4, b.d * 0.8]; }
              else { pos = [b.x - halfW, s.y, b.z]; scale = [0.12, 0.4, b.d * 0.8]; }
            }
            return (
              <mesh key={s.idx} position={pos} scale={scale}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={s.color} emissive={s.color} emissiveIntensity={1.6} toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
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
          <mesh>
            <boxGeometry args={[s.w, 1.6, 0.18]} />
            <meshStandardMaterial color="#0b0b14" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <boxGeometry args={[s.w - 0.4, 1.1, 0.06]} />
            <meshStandardMaterial color={s.c} emissive={s.c} emissiveIntensity={2} toneMapped={false} />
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
      const x = ((t * 14 + 60) % 120) - 60;
      a.current.position.set(x, 1.4, -4);
      a.current.rotation.y = Math.PI / 2;
    }
    if (b.current) {
      const x = 60 - ((t * 11 + 30) % 120);
      b.current.position.set(x, 1.8, 4);
      b.current.rotation.y = -Math.PI / 2;
    }
  });
  return (
    <group>
      <mesh ref={a} castShadow>
        <boxGeometry args={[3.4, 0.7, 1.5]} />
        <meshStandardMaterial color="#e11d48" emissive="#e11d48" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
      <mesh ref={b} castShadow>
        <boxGeometry args={[3.4, 0.7, 1.5]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} toneMapped={false} />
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
              <meshStandardMaterial color="#312e81" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.55, 0.46]}>
              <boxGeometry args={[0.22, 0.3, 0.06]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.6} toneMapped={false} />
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
              <meshStandardMaterial color="#0ea5e9" emissive="#22d3ee" emissiveIntensity={1.1} toneMapped={false} />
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
      <hemisphereLight args={["#1e293b", "#050510", 0.45]} />
      <directionalLight position={[40, 70, 20]} intensity={0.55} color="#bcd4ff" castShadow
        shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-far={200} shadow-camera-left={-80} shadow-camera-right={80}
        shadow-camera-top={80} shadow-camera-bottom={-80} />
      {/* dark ground + neon grid streets */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[260, 260]} />
        <meshStandardMaterial color="#08080f" roughness={0.9} />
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
      <NeonSigns />
      <HoverCars />
      <NeonInteractables />
    </>
  );
}
