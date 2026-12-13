"use client";
import { useRef, useMemo, useLayoutEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import { regionInteractables } from "@/lib/game/regions";
import { groundSpeckle, treeCrownGeometry } from "@/lib/game/textures";

function runeColor(i: number) {
  return ["#22d3ee", "#a78bfa", "#f472b6"][i % 3];
}

const crownGeo = treeCrownGeometry();

function EnchantedTrees() {
  const trees = useMemo(() => {
    let s = 5150;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const out: { x: number; z: number; h: number; c: string }[] = [];
    for (let i = 0; i < 22; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 14 + rnd() * 46;
      out.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        h: 5 + rnd() * 4,
        c: runeColor(i),
      });
    }
    return out;
  }, []);
  const orbs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    orbs.current.forEach((o, i) => {
      if (o) {
        o.position.y += Math.sin(t * 1.4 + i) * 0.004;
        (o.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(t * 2 + i) * 0.7;
      }
    });
  });

  return (
    <group>
      {trees.map((tr, i) => (
        <group key={i} position={[tr.x, 0, tr.z]}>
          <mesh position={[0, tr.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.5, 0.75, tr.h, 7]} />
            <meshStandardMaterial color="#2b1d12" roughness={0.95} />
          </mesh>
          {/* rune ring */}
          <mesh position={[0, tr.h * 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.85, 0.07, 6, 24]} />
            <meshStandardMaterial color={tr.c} emissive={tr.c} emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
          {/* organic canopy (merged noisy blobs) */}
          <mesh geometry={crownGeo} position={[0, tr.h + 1.9, 0]} scale={[1.9, 1.7, 1.9]} castShadow>
            <meshStandardMaterial color="#14532d" roughness={1} flatShading />
          </mesh>
          {/* floating glow orb */}
          <mesh
            ref={(el) => { orbs.current[i] = el; }}
            position={[1.4, tr.h + 0.6, 0.8]}
          >
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color={tr.c} emissive={tr.c} emissiveIntensity={1.8} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GlowingMushrooms() {
  const data = useMemo(() => {
    let s = 991;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const clusters: { x: number; z: number; n: number; c: string }[] = [];
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 8 + rnd() * 44;
      clusters.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        n: 3 + Math.floor(rnd() * 4),
        c: ["#22d3ee", "#f472b6", "#a78bfa", "#34d399"][Math.floor(rnd() * 4)],
      });
    }
    return clusters;
  }, []);
  const capRefs = useRef<THREE.InstancedMesh>(null);
  const stemRefs = useRef<THREE.InstancedMesh>(null);
  const total = data.reduce((n, c) => n + c.n, 0);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    let idx = 0;
    for (const c of data) {
      for (let i = 0; i < c.n; i++) {
        const x = c.x + (Math.sin(i * 3.7) * 1.6);
        const z = c.z + (Math.cos(i * 2.9) * 1.6);
        const s = 0.5 + ((i * 37) % 10) / 14;
        q.identity();
        m.compose(new THREE.Vector3(x, 0.35 * s, z), q, new THREE.Vector3(s, s, s));
        stemRefs.current?.setMatrixAt(idx, m);
        m.compose(new THREE.Vector3(x, 0.8 * s, z), q, new THREE.Vector3(s, s, s));
        capRefs.current?.setMatrixAt(idx, m);
        col.set(c.c);
        capRefs.current?.setColorAt(idx, col);
        idx++;
      }
    }
    if (stemRefs.current) stemRefs.current.instanceMatrix.needsUpdate = true;
    if (capRefs.current) {
      capRefs.current.instanceMatrix.needsUpdate = true;
      if (capRefs.current.instanceColor) capRefs.current.instanceColor.needsUpdate = true;
    }
  }, [data]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (capRefs.current) {
      (capRefs.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.3 + Math.sin(t * 1.8) * 0.5;
    }
  });

  return (
    <group>
      <instancedMesh ref={stemRefs} args={[undefined, undefined, total]}>
        <cylinderGeometry args={[0.08, 0.12, 0.7, 6]} />
        <meshStandardMaterial color="#e7e5e4" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={capRefs} args={[undefined, undefined, total]}>
        <sphereGeometry args={[0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={1.4}
          toneMapped={false}
          roughness={0.4}
        />
      </instancedMesh>
    </group>
  );
}

function Ruins() {
  return (
    <group position={[-30, 0, -18]}>
      {/* broken colonnade */}
      {[
        { x: 0, z: 0, h: 5.5, tilt: 0 },
        { x: 5, z: 1, h: 4.2, tilt: 0.08 },
        { x: 10, z: 2, h: 2.4, tilt: -0.14 },
        { x: 2, z: 6, h: 3.6, tilt: 0.05 },
        { x: 7, z: 7, h: 5.2, tilt: 0 },
        { x: 12, z: 8, h: 1.8, tilt: 0.2 },
      ].map((c, i) => (
        <group key={i} position={[c.x, 0, c.z]} rotation={[0, 0, c.tilt]}>
          <mesh position={[0, c.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.65, 0.75, c.h, 10]} />
            <meshStandardMaterial color="#9ca3af" roughness={0.95} />
          </mesh>
          <mesh position={[0, c.h + 0.18, 0]} castShadow>
            <boxGeometry args={[1.7, 0.36, 1.7]} />
            <meshStandardMaterial color="#b0b6bf" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* fallen lintel */}
      <mesh position={[6, 0.5, 4]} rotation={[0.1, 0.5, 0.06]} castShadow>
        <boxGeometry args={[7, 0.7, 1.1]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.95} />
      </mesh>
      {/* glowing rune stone */}
      <mesh position={[4, 1.4, 3]} castShadow>
        <boxGeometry args={[1.3, 2.8, 0.5]} />
        <meshStandardMaterial color="#4b5563" roughness={0.85} />
      </mesh>
      <mesh position={[4, 1.6, 3.3]}>
        <planeGeometry args={[0.7, 1.6]} />
        <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      <pointLight position={[4, 2.4, 4]} color="#a78bfa" intensity={18} distance={16} />
    </group>
  );
}

function SecretDoor() {
  return (
    <group position={[26, 0, -26]} rotation={[0, -0.7, 0]}>
      <mesh position={[-2.2, 3, 0]} castShadow>
        <boxGeometry args={[1.4, 6, 1.6]} />
        <meshStandardMaterial color="#6b7280" roughness={0.9} />
      </mesh>
      <mesh position={[2.2, 3, 0]} castShadow>
        <boxGeometry args={[1.4, 6, 1.6]} />
        <meshStandardMaterial color="#6b7280" roughness={0.9} />
      </mesh>
      <mesh position={[0, 6.4, 0]} castShadow>
        <boxGeometry args={[6, 1.2, 1.8]} />
        <meshStandardMaterial color="#6b7280" roughness={0.9} />
      </mesh>
      {/* sealed slab with glowing crack */}
      <mesh position={[0, 3, 0.2]} castShadow>
        <boxGeometry args={[3.4, 5.6, 0.7]} />
        <meshStandardMaterial color="#374151" roughness={0.95} />
      </mesh>
      <mesh position={[0.2, 3, 0.62]} rotation={[0, 0, 0.16]}>
        <planeGeometry args={[0.22, 5]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 3.4, 2]} color="#f59e0b" intensity={20} distance={14} />
    </group>
  );
}

function PuzzleChamber() {
  const orbs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    orbs.current.forEach((o, i) => {
      if (o) {
        o.position.y = 2.6 + Math.sin(t * 1.6 + i * 2.1) * 0.25;
        o.rotation.y = t * (0.5 + i * 0.2);
      }
    });
  });
  const cols = ["#ef4444", "#3b82f6", "#22c55e"];
  return (
    <group position={[0, 0, -38]}>
      {/* sunken platform */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <cylinderGeometry args={[9, 9.4, 0.3, 40]} />
        <meshStandardMaterial color="#312e4b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.4, 7, 40]} />
        <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={0.9} toneMapped={false} />
      </mesh>
      {/* three symbol pillars */}
      {cols.map((c, i) => {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * 5.4;
        const z = Math.sin(a) * 5.4;
        return (
          <group key={i} position={[x, 0.3, z]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[1.3, 2.2, 1.3]} />
              <meshStandardMaterial color="#4c4a63" roughness={0.85} />
            </mesh>
            <mesh ref={(el) => { orbs.current[i] = el; }} position={[0, 2.6, 0]}>
              <octahedronGeometry args={[0.55, 0]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.7} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
      {/* centre sigil */}
      <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.2, 6]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.1} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 4, 0]} color="#8b5cf6" intensity={22} distance={26} />
    </group>
  );
}

function PondAndWaterfall() {
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (water.current) {
      (water.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.7 + Math.sin(clock.elapsedTime * 1.2) * 0.35;
    }
  });
  return (
    <group position={[34, 0, 14]}>
      {/* pond */}
      <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <circleGeometry args={[7, 36]} />
        <meshStandardMaterial
          color="#0e7490"
          emissive="#22d3ee"
          emissiveIntensity={0.8}
          transparent
          opacity={0.85}
          roughness={0.15}
        />
      </mesh>
      {/* cliff + waterfall */}
      <mesh position={[0, 3, -8]} castShadow receiveShadow>
        <boxGeometry args={[10, 6, 3]} />
        <meshStandardMaterial color="#3f3f46" roughness={1} />
      </mesh>
      <mesh position={[0, 3, -6.4]}>
        <planeGeometry args={[3, 6]} />
        <meshStandardMaterial
          color="#67e8f9"
          emissive="#22d3ee"
          emissiveIntensity={0.9}
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <pointLight position={[0, 2, -4]} color="#22d3ee" intensity={16} distance={18} />
      {/* stepping stones */}
      {[[-3, 2], [-1, 3.4], [1.4, 4.2], [3.4, 3]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx, 0.25, sz]} receiveShadow castShadow>
          <cylinderGeometry args={[0.9, 1, 0.5, 8]} />
          <meshStandardMaterial color="#71717a" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function Fireflies() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 55;
  const seeds = useMemo(() => {
    let s = 31337;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    return Array.from({ length: N }, () => ({
      x: (rnd() - 0.5) * 110,
      y: 1 + rnd() * 6,
      z: (rnd() - 0.5) * 110,
      p: rnd() * Math.PI * 2,
      sp: 0.4 + rnd() * 0.8,
    }));
  }, []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const s = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const p = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    seeds.forEach((sd, i) => {
      p.set(
        sd.x + Math.sin(t * sd.sp + sd.p) * 2.2,
        sd.y + Math.sin(t * sd.sp * 1.4 + sd.p) * 0.9,
        sd.z + Math.cos(t * sd.sp * 0.8 + sd.p) * 2.2
      );
      m.compose(p, q, s);
      ref.current!.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]}>
      <sphereGeometry args={[0.09, 6, 6]} />
      <meshStandardMaterial color="#d9f99d" emissive="#bef264" emissiveIntensity={2.4} toneMapped={false} />
    </instancedMesh>
  );
}

function ForestInteractables() {
  const list = regionInteractables("mystery_forest");
  return (
    <group>
      {list.map((it) =>
        it.kind === "chest" ? (
          <group key={it.id} position={[it.x, it.y, it.z]}>
            <mesh position={[0, 0.4, 0]} castShadow>
              <boxGeometry args={[1.2, 0.8, 0.9]} />
              <meshStandardMaterial color="#3f3f46" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.85, 0]} castShadow>
              <boxGeometry args={[1.24, 0.3, 0.94]} />
              <meshStandardMaterial color="#52525b" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.55, 0.46]}>
              <boxGeometry args={[0.22, 0.3, 0.06]} />
              <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={1.6} toneMapped={false} />
            </mesh>
          </group>
        ) : (
          <group key={it.id} position={[it.x, it.y, it.z]}>
            <mesh position={[0, 1, 0]} castShadow>
              <boxGeometry args={[0.16, 2, 0.16]} />
              <meshStandardMaterial color="#2b1d12" />
            </mesh>
            <mesh position={[0, 1.9, 0]} castShadow>
              <boxGeometry args={[1.8, 0.9, 0.1]} />
              <meshStandardMaterial color="#4d7c0f" emissive="#84cc16" emissiveIntensity={0.4} />
            </mesh>
          </group>
        )
      )}
    </group>
  );
}

let _moss: THREE.CanvasTexture | null = null;

export default function MysteryForest() {
  const mossTex = useMemo(() => (_moss ??= groundSpeckle("#ffffff", ["#dce8dc", "#c9dcc9", "#eef5ee", "#b9cfb9"], 777, 30)), []);
  return (
    <>
      <Sky sunPosition={[-50, 8, -70]} turbidity={12} rayleigh={3} mieCoefficient={0.03} />
      <fog attach="fog" args={["#16302b", 45, 190]} />
      <hemisphereLight args={["#86efac", "#0f2417", 0.42]} />
      <directionalLight
        position={[-40, 50, -30]}
        intensity={0.9}
        color="#c4b5fd"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={200}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
      />
      {/* mossy ground + clearings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[80, 52]} />
        <meshStandardMaterial map={mossTex} color="#5d8a63" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -38]} receiveShadow>
        <circleGeometry args={[11, 32]} />
        <meshStandardMaterial color="#243f2b" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-30, 0.02, -14]} receiveShadow>
        <circleGeometry args={[14, 32]} />
        <meshStandardMaterial color="#2a2f3a" roughness={1} />
      </mesh>
      <EnchantedTrees />
      <GlowingMushrooms />
      <Ruins />
      <SecretDoor />
      <PuzzleChamber />
      <PondAndWaterfall />
      <Fireflies />
      <ForestInteractables />
    </>
  );
}
