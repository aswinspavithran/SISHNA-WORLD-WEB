"use client";
import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import { regionInteractables } from "@/lib/game/regions";
import { stripeFabric, woodPlanks, grassBlades, groundSpeckle } from "@/lib/game/textures";

function FerrisWheel() {
  const wheel = useRef<THREE.Group>(null);
  const cabins = useRef<(THREE.Group | null)[]>([]);
  const angles = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), []);

  useFrame((_, dt) => {
    if (!wheel.current) return;
    wheel.current.rotation.z += dt * 0.22;
    const a = wheel.current.rotation.z;
    for (const c of cabins.current) if (c) c.rotation.z = -a;
  });

  return (
    <group position={[-28, 0, -20]}>
      {/* A-frame supports */}
      <mesh position={[-3.4, 7.4, 0]} rotation={[0, 0, 0.22]} castShadow>
        <cylinderGeometry args={[0.35, 0.5, 15.4, 8]} />
        <meshStandardMaterial color="#e11d48" roughness={0.6} />
      </mesh>
      <mesh position={[3.4, 7.4, 0]} rotation={[0, 0, -0.22]} castShadow>
        <cylinderGeometry args={[0.35, 0.5, 15.4, 8]} />
        <meshStandardMaterial color="#e11d48" roughness={0.6} />
      </mesh>
      {/* wheel */}
      <group ref={wheel} position={[0, 15, 0]}>
        <mesh castShadow>
          <torusGeometry args={[12, 0.28, 8, 48]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.5} roughness={0.35} />
        </mesh>
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <mesh key={`bulb${i}`} position={[Math.cos(a) * 12, Math.sin(a) * 12, 0.3]}>
              <sphereGeometry args={[0.22, 8, 8]} />
              <meshStandardMaterial color="#fff7cc" emissive="#fde68a" emissiveIntensity={2.6} toneMapped={false} />
            </mesh>
          );
        })}
        <mesh>
          <torusGeometry args={[9, 0.18, 6, 40]} />
          <meshStandardMaterial color="#c7d2fe" metalness={0.4} roughness={0.4} />
        </mesh>
        {angles.map((a, i) => (
          <mesh key={`spoke${i}`} rotation={[0, 0, a]} position={[Math.cos(a) * 6, Math.sin(a) * 6, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 12, 5]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 1.6, 12]} />
          <meshStandardMaterial color="#f5c542" metalness={0.7} roughness={0.3} />
        </mesh>
        {angles.map((a, i) => (
          <group
            key={`cabin${i}`}
            ref={(el) => { cabins.current[i] = el; }}
            position={[Math.cos(a) * 12, Math.sin(a) * 12, 0]}
          >
            <mesh position={[0, -0.5, 0]} castShadow>
              <boxGeometry args={[1.5, 1.2, 1.3]} />
              <meshStandardMaterial color={i % 3 === 0 ? "#f59e0b" : i % 3 === 1 ? "#22d3ee" : "#f472b6"} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <boxGeometry args={[1.55, 0.14, 1.35]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          </group>
        ))}
      </group>
      <pointLight position={[0, 15, 3]} color="#67e8f9" intensity={40} distance={45} />
    </group>
  );
}

function Carousel() {
  const spin = useRef<THREE.Group>(null);
  const horses = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.55;
    const t = performance.now() / 1000;
    horses.current.forEach((h, i) => {
      if (h) h.position.y = 1.15 + Math.sin(t * 3.4 + i) * 0.22;
    });
  });
  return (
    <group position={[22, 0, -10]}>
      <mesh position={[0, 0.3, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[6, 6.4, 0.6, 28]} />
        <meshStandardMaterial color="#7c3aed" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.8, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 5, 10]} />
        <meshStandardMaterial color="#f5c542" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 5.6, 0]} castShadow>
        <coneGeometry args={[7, 2.6, 24]} />
        <meshStandardMaterial color="#ec4899" roughness={0.55} />
      </mesh>
      <mesh position={[0, 7.1, 0]}>
        <sphereGeometry args={[0.4, 12, 12]} />
        <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={1.4} />
      </mesh>
      <group ref={spin}>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <group key={i}>
              <mesh position={[Math.cos(a) * 4.2, 3.4, Math.sin(a) * 4.2]}>
                <cylinderGeometry args={[0.07, 0.07, 4.4, 6]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.6} />
              </mesh>
              <group
                ref={(el) => { horses.current[i] = el; }}
                position={[Math.cos(a) * 4.2, 1.15, Math.sin(a) * 4.2]}
                rotation={[0, -a + Math.PI / 2, 0]}
              >
                <mesh castShadow>
                  <boxGeometry args={[1.3, 0.55, 0.42]} />
                  <meshStandardMaterial color={i % 2 ? "#ffffff" : "#fda4af"} />
                </mesh>
                <mesh position={[0.62, 0.4, 0]} castShadow>
                  <boxGeometry args={[0.4, 0.5, 0.36]} />
                  <meshStandardMaterial color={i % 2 ? "#ffffff" : "#fda4af"} />
                </mesh>
                <mesh position={[-0.4, -0.4, 0.14]}>
                  <boxGeometry args={[0.14, 0.5, 0.12]} />
                  <meshStandardMaterial color="#312e81" />
                </mesh>
                <mesh position={[0.4, -0.4, 0.14]}>
                  <boxGeometry args={[0.14, 0.5, 0.12]} />
                  <meshStandardMaterial color="#312e81" />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>
      <pointLight position={[0, 6, 0]} color="#fda4af" intensity={30} distance={30} />
    </group>
  );
}

function BumperArena() {
  const cars = useRef<(THREE.Group | null)[]>([]);
  const cfg = useMemo(
    () => [
      { r: 5, speed: 0.7, off: 0, color: "#22d3ee" },
      { r: 7.5, speed: -0.5, off: 2, color: "#f59e0b" },
      { r: 6.2, speed: 0.62, off: 4, color: "#a78bfa" },
    ],
    []
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    cars.current.forEach((c, i) => {
      if (!c) return;
      const k = cfg[i];
      const a = t * k.speed + k.off;
      c.position.set(Math.cos(a) * k.r, 0.75, 30 + Math.sin(a) * k.r);
      c.rotation.y = -a;
    });
  });
  return (
    <group position={[0, 0, 30]}>
      <mesh position={[0, 0.25, 0]} receiveShadow>
        <cylinderGeometry args={[11, 11, 0.5, 40]} />
        <meshStandardMaterial color="#1f2937" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[11, 0.35, 8, 48]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.7} roughness={0.4} />
      </mesh>
      {cfg.map((k, i) => (
        <group key={i} ref={(el) => { cars.current[i] = el; }}>
          <mesh castShadow>
            <boxGeometry args={[2, 0.7, 1.4]} />
            <meshStandardMaterial color={k.color} metalness={0.3} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.2, 0.5, 1]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Stalls() {
  const spots = useMemo(
    () => [
      { x: -10, z: 8, color: "#f43f5e", label: "tickets" },
      { x: 10, z: 8, color: "#0ea5e9", label: "prizes" },
      { x: -10, z: -2, color: "#f59e0b", label: "games" },
      { x: 10, z: -2, color: "#22c55e", label: "snacks" },
    ],
    []
  );
  return (
    <group>
      {spots.map((s) => (
        <group key={s.label} position={[s.x, 0, s.z]}>
          <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 2.4, 2.6]} />
            <meshStandardMaterial map={stripeFabric(s.color, "#fdf6e3", 7)} roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.6, 0]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[3.8, 0.3, 1.6]} />
            <meshStandardMaterial color={s.color} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.65, 1.36]} castShadow>
            <boxGeometry args={[3.4, 0.5, 0.16]} />
            <meshStandardMaterial map={woodPlanks(11)} roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.5, 1.32]}>
            <boxGeometry args={[3.2, 0.9, 0.1]} />
            <meshStandardMaterial color={s.color} emissive={s.color} emissiveIntensity={0.5} />
          </mesh>
          {[-1.2, 0, 1.2].map((bx, i) => (
            <mesh key={i} position={[bx, 3.05, 0.5]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={1.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* ticket booth */}
      <group position={[0, 0, 47]}>
        <mesh position={[0, 1.3, 0]} castShadow>
          <boxGeometry args={[2.6, 2.6, 2]} />
          <meshStandardMaterial color="#8b5cf6" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.8, 0]} castShadow>
          <coneGeometry args={[2.2, 1.4, 4]} />
          <meshStandardMaterial color="#f5c542" />
        </mesh>
        <mesh position={[0, 1.6, 1.02]}>
          <boxGeometry args={[1.6, 0.8, 0.08]} />
          <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.6} />
        </mesh>
      </group>
      {/* entrance arch */}
      <group position={[0, 0, 50]}>
        <mesh position={[-3, 2.5, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 5, 8]} />
          <meshStandardMaterial color="#e11d48" />
        </mesh>
        <mesh position={[3, 2.5, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 5, 8]} />
          <meshStandardMaterial color="#e11d48" />
        </mesh>
        <mesh position={[0, 5.2, 0]}>
          <boxGeometry args={[6.6, 1.1, 0.5]} />
          <meshStandardMaterial color="#f5c542" emissive="#f5c542" emissiveIntensity={0.45} />
        </mesh>
      </group>
    </group>
  );
}

function Balloons() {
  const grp = useRef<THREE.Group>(null);
  const spots = useMemo(
    () => [
      { x: -6, y: 9, z: 20, c: "#f472b6" },
      { x: 7, y: 11, z: 16, c: "#22d3ee" },
      { x: -18, y: 8, z: 2, c: "#f59e0b" },
      { x: 14, y: 10, z: -6, c: "#a78bfa" },
      { x: 2, y: 12, z: -14, c: "#34d399" },
      { x: -4, y: 10, z: 34, c: "#f87171" },
    ],
    []
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!grp.current) return;
    grp.current.children.forEach((child, i) => {
      child.position.y = spots[i].y + Math.sin(t * 0.8 + i * 1.7) * 0.5;
    });
  });
  return (
    <group ref={grp}>
      {spots.map((s, i) => (
        <group key={i} position={[s.x, s.y, s.z]}>
          <mesh castShadow>
            <sphereGeometry args={[0.7, 14, 14]} />
            <meshStandardMaterial color={s.c} roughness={0.35} />
          </mesh>
          <mesh position={[0, -1, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 1.4, 4]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CarnivalInteractables() {
  const list = regionInteractables("dream_carnival");
  return (
    <group>
      {list.map((it) =>
        it.kind === "chest" ? (
          <group key={it.id} position={[it.x, it.y, it.z]}>
            <mesh position={[0, 0.4, 0]} castShadow>
              <boxGeometry args={[1.2, 0.8, 0.9]} />
              <meshStandardMaterial color="#92400e" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.85, 0]} castShadow>
              <boxGeometry args={[1.24, 0.3, 0.94]} />
              <meshStandardMaterial color="#b45309" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.55, 0.46]}>
              <boxGeometry args={[0.22, 0.3, 0.06]} />
              <meshStandardMaterial color="#f5c542" metalness={0.8} roughness={0.25} emissive="#f5c542" emissiveIntensity={0.4} />
            </mesh>
          </group>
        ) : (
          <group key={it.id} position={[it.x, it.y, it.z]}>
            <mesh position={[0, 1, 0]} castShadow>
              <boxGeometry args={[0.16, 2, 0.16]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0, 1.9, 0]} castShadow>
              <boxGeometry args={[1.8, 0.9, 0.1]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.85} />
            </mesh>
          </group>
        )
      )}
    </group>
  );
}

let _grass: THREE.CanvasTexture | null = null;
let _path: THREE.CanvasTexture | null = null;

export default function DreamCarnival() {
  const grassTex = useMemo(() => (_grass ??= grassBlades(88)), []);
  const pathTex = useMemo(() => (_path ??= groundSpeckle("#d9b98c", ["#c9a878", "#e8caa0", "#bf9a6a"], 51, 3)), []);
  return (
    <>
      <Sky sunPosition={[-70, 14, -90]} turbidity={9} rayleigh={2.4} mieCoefficient={0.02} />
      <fog attach="fog" args={["#ffd9b8", 150, 430]} />
      <hemisphereLight args={["#ffe4c4", "#3a2a20", 0.55]} />
      <directionalLight
        position={[40, 34, -70]}
        intensity={2}
        color="#ffd9a0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={220}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[95, 56]} />
        <meshStandardMaterial map={grassTex} color="#7cc47a" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 20]} receiveShadow>
        <planeGeometry args={[7, 60]} />
        <meshStandardMaterial map={pathTex} color="#e0b98a" roughness={1} />
      </mesh>
      <pointLight position={[0, 5, 3]} color="#fde68a" intensity={26} distance={34} />
      <FerrisWheel />
      <Carousel />
      <BumperArena />
      <Stalls />
      <Balloons />
      <CarnivalInteractables />
    </>
  );
}
