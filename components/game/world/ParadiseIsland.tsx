"use client";
import { useMemo, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import { heightAt, slopeAt, WATER_LEVEL } from "@/lib/game/terrain";
import { getVegetation } from "@/lib/game/vegetation";
import { getInteractables } from "@/lib/game/interactables";
import {
  groundSpeckle, palmCanopyGeometry, treeCrownGeometry, rockGeometry,
} from "@/lib/game/textures";

let terrainTex: THREE.CanvasTexture | null = null;
let terrainGeo: THREE.BufferGeometry | null = null;

function Terrain() {
  const geo = useMemo(() => {
    if (terrainGeo) return terrainGeo;
    const g = new THREE.PlaneGeometry(240, 240, 144, 144);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const sand = new THREE.Color("#e8d49b");
    const wetSand = new THREE.Color("#cbb27a");
    const grass = new THREE.Color("#4f9a4a");
    const darkGrass = new THREE.Color("#2f7a38");
    const rock = new THREE.Color("#8d8577");
    const darkRock = new THREE.Color("#6e675c");
    const snow = new THREE.Color("#f2f5fa");
    const c = new THREE.Color();
    // heights first
    const hs = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(x, z);
      hs[i] = h;
      pos.setY(i, h);
    }
    // colors with slope-based rock + noise-perturbed bands
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = hs[i];
      const sl = slopeAt(x, z);
      const jitter = (Math.sin(x * 0.7) * Math.cos(z * 0.63) + Math.sin(x * 0.13 + z * 0.19)) * 0.35;
      if (h < 0.35 + jitter * 0.3) {
        c.copy(h < 0.05 ? wetSand : sand);
      } else if (h < 5.2 + jitter) {
        c.copy(grass).lerp(darkGrass, Math.min(1, h / 5.2));
      } else if (h < 11 + jitter) {
        c.copy(darkGrass).lerp(rock, (h - 5.2) / 5.8);
      } else if (h < 15.2) {
        c.copy(rock).lerp(darkRock, 0.4 + 0.4 * Math.sin(x * 0.4 + z * 0.37));
      } else {
        c.copy(rock).lerp(snow, Math.min(1, (h - 15.2) / 2.6));
      }
      // steep slopes always show rock
      if (sl > 0.62 && h > 0.4) c.lerp(rock, Math.min(1, (sl - 0.62) * 2.4));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    terrainGeo = g;
    return g;
  }, []);

  const map = useMemo(() => {
    if (!terrainTex) terrainTex = groundSpeckle("#ffffff", ["#f2f2f2", "#e4e4e4", "#fafafa", "#dcdcdc"], 4242, 46);
    return terrainTex;
  }, []);

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors map={map} roughness={0.96} />
    </mesh>
  );
}

function Water() {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(600, 600, 48, 48);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const base = useMemo(
    () => (geo.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array,
    [geo]
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      pos.setY(
        i,
        Math.sin(x * 0.075 + t * 1.15) * 0.16 +
          Math.cos(z * 0.058 + t * 0.85) * 0.14 +
          Math.sin((x + z) * 0.03 + t * 0.6) * 0.1
      );
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <mesh ref={ref} geometry={geo} position={[0, WATER_LEVEL, 0]} receiveShadow>
      <meshStandardMaterial
        color="#0f7fae"
        roughness={0.06}
        metalness={0.55}
        envMapIntensity={1.5}
        transparent
        opacity={0.9}
        emissive="#06344a"
        emissiveIntensity={0.22}
      />
    </mesh>
  );
}

function PalmInstances({ count = 60 }: { count?: number }) {
  const v = getVegetation();
  const list = v.palms.slice(0, count);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const canopy = useMemo(() => palmCanopyGeometry(), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    list.forEach((pl, i) => {
      const lean = Math.sin(pl.x * 12.9898 + pl.z * 78.233) * 0.12;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, pl.rot, lean * 0.7));
      p.set(pl.x, pl.y + 2.2 * pl.s, pl.z);
      s.set(pl.s, pl.s, pl.s);
      m.compose(p, q, s);
      trunkRef.current?.setMatrixAt(i, m);
      const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, pl.rot, 0));
      p.set(pl.x, pl.y + 4.55 * pl.s, pl.z);
      s.set(pl.s * 1.25, pl.s * 1.25, pl.s * 1.25);
      m.compose(p, q2, s);
      leafRef.current?.setMatrixAt(i, m);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (leafRef.current) leafRef.current.instanceMatrix.needsUpdate = true;
  }, [list]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, list.length]} castShadow>
        <cylinderGeometry args={[0.15, 0.3, 4.4, 7]} />
        <meshStandardMaterial color="#8a5a2b" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[canopy, undefined, list.length]} castShadow>
        <meshStandardMaterial color="#2f9e44" roughness={0.8} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

function TreeInstances({ count = 70 }: { count?: number }) {
  const v = getVegetation();
  const list = v.trees.slice(0, count);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const crown = useMemo(() => treeCrownGeometry(), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    list.forEach((pl, i) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, pl.rot, 0));
      p.set(pl.x, pl.y + 1.5 * pl.s, pl.z);
      s.set(pl.s, pl.s, pl.s);
      m.compose(p, q, s);
      trunkRef.current?.setMatrixAt(i, m);
      p.set(pl.x, pl.y + 4.1 * pl.s, pl.z);
      s.set(pl.s * 1.7, pl.s * 1.5, pl.s * 1.7);
      m.compose(p, q, s);
      leafRef.current?.setMatrixAt(i, m);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (leafRef.current) leafRef.current.instanceMatrix.needsUpdate = true;
  }, [list]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, list.length]} castShadow>
        <cylinderGeometry args={[0.2, 0.38, 3, 7]} />
        <meshStandardMaterial color="#6b4423" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[crown, undefined, list.length]} castShadow>
        <meshStandardMaterial color="#2b8a3e" roughness={0.95} flatShading />
      </instancedMesh>
    </group>
  );
}

function RockInstances({ count = 40 }: { count?: number }) {
  const v = getVegetation();
  const list = v.rocks.slice(0, count);
  const ref = useRef<THREE.InstancedMesh>(null);
  const rockGeo = useMemo(() => rockGeometry(), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    list.forEach((pl, i) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pl.rot * 0.3, pl.rot, pl.rot * 0.2));
      p.set(pl.x, pl.y + 0.35 * pl.s, pl.z);
      s.set(pl.s, pl.s * 0.8, pl.s);
      m.compose(p, q, s);
      ref.current?.setMatrixAt(i, m);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [list]);
  return (
    <instancedMesh ref={ref} args={[rockGeo, undefined, list.length]} castShadow receiveShadow>
      <meshStandardMaterial color="#909089" roughness={1} flatShading />
    </instancedMesh>
  );
}

function InteractableObjects() {
  const items = getInteractables();
  return (
    <group>
      {items.map((it) => {
        const y = it.y;
        if (it.kind === "chest")
          return (
            <group key={it.id} position={[it.x, y, it.z]}>
              <mesh castShadow position={[0, 0.4, 0]}>
                <boxGeometry args={[1.2, 0.8, 0.9]} />
                <meshStandardMaterial color="#8a5a2b" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.85, 0]} castShadow>
                <boxGeometry args={[1.24, 0.3, 0.94]} />
                <meshStandardMaterial color="#b0722f" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.55, 0.46]}>
                <boxGeometry args={[0.22, 0.3, 0.06]} />
                <meshStandardMaterial color="#f5c542" metalness={0.8} roughness={0.25} emissive="#f5c542" emissiveIntensity={0.35} />
              </mesh>
            </group>
          );
        if (it.kind === "sign")
          return (
            <group key={it.id} position={[it.x, y, it.z]}>
              <mesh castShadow position={[0, 1, 0]}>
                <boxGeometry args={[0.16, 2, 0.16]} />
                <meshStandardMaterial color="#6b4423" />
              </mesh>
              <mesh castShadow position={[0, 1.9, 0]}>
                <boxGeometry args={[1.8, 0.9, 0.1]} />
                <meshStandardMaterial color="#c98a4b" roughness={0.85} />
              </mesh>
            </group>
          );
        // portal — floating glowing invitation envelope
        return (
          <group key={it.id} position={[it.x, y + 1.6, it.z]}>
            <mesh rotation={[0.3, 0.4, 0]}>
              <planeGeometry args={[1.3, 0.9]} />
              <meshStandardMaterial color="#fff7d6" emissive="#f5c542" emissiveIntensity={0.8} side={THREE.DoubleSide} />
            </mesh>
            <pointLight color="#f5c542" intensity={6} distance={7} />
          </group>
        );
      })}
    </group>
  );
}

export default function ParadiseIsland() {
  return (
    <>
      <Sky sunPosition={[60, 40, -30]} turbidity={6} rayleigh={1.4} />
      <hemisphereLight args={["#bfe3ff", "#3d5c2f", 0.55]} />
      <directionalLight
        position={[50, 60, -20]}
        intensity={2.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={220}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />
      <fog attach="fog" args={["#bfe0f5", 130, 320]} />
      <Terrain />
      <Water />
      <PalmInstances />
      <TreeInstances />
      <RockInstances />
      <InteractableObjects />
    </>
  );
}
