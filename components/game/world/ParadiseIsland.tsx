"use client";
import { useMemo, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import { heightAt, WATER_LEVEL } from "@/lib/game/terrain";
import { getVegetation } from "@/lib/game/vegetation";
import { getInteractables } from "@/lib/game/interactables";

function Terrain() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(240, 240, 128, 128);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const sand = new THREE.Color("#e7d39b");
    const grass = new THREE.Color("#43a047");
    const dark = new THREE.Color("#1f7a33");
    const rock = new THREE.Color("#8d8577");
    const snow = new THREE.Color("#f4f6fb");
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      if (h < 0.5) c.copy(sand);
      else if (h < 5) c.copy(grass).lerp(dark, h / 5);
      else if (h < 11) c.copy(dark).lerp(rock, (h - 5) / 6);
      else if (h < 15) c.copy(rock);
      else c.copy(rock).lerp(snow, Math.min(1, (h - 15) / 3));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  );
}

function Water() {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(600, 600, 40, 40);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const base = useMemo(() => (geo.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array, [geo]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      pos.setY(i, Math.sin(x * 0.08 + t * 1.2) * 0.12 + Math.cos(z * 0.06 + t * 0.9) * 0.12);
    }
    pos.needsUpdate = true;
    if (ref.current) {
      (ref.current.material as THREE.MeshStandardMaterial).opacity = 0.82;
    }
  });

  return (
    <mesh ref={ref} geometry={geo} position={[0, WATER_LEVEL, 0]} receiveShadow>
      <meshStandardMaterial color="#1f8fb8" transparent opacity={0.82} roughness={0.15} metalness={0.25} />
    </mesh>
  );
}

function PalmInstances({ count = 60 }: { count?: number }) {
  const v = getVegetation();
  const list = v.palms.slice(0, count);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    list.forEach((pl, i) => {
      q.setFromEuler(new THREE.Euler(0, pl.rot, 0));
      // trunk
      p.set(pl.x, pl.y + 2.2 * pl.s, pl.z);
      s.set(pl.s, pl.s, pl.s);
      m.compose(p, q, s);
      trunkRef.current?.setMatrixAt(i, m);
      // canopy
      p.set(pl.x, pl.y + 4.6 * pl.s, pl.z);
      m.compose(p, q, s);
      leafRef.current?.setMatrixAt(i, m);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (leafRef.current) leafRef.current.instanceMatrix.needsUpdate = true;
  }, [list]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, list.length]} castShadow>
        <cylinderGeometry args={[0.16, 0.28, 4.4, 6]} />
        <meshStandardMaterial color="#8a5a2b" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, list.length]} castShadow>
        <coneGeometry args={[2.1, 1.6, 7]} />
        <meshStandardMaterial color="#2f9e44" roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

function TreeInstances({ count = 70 }: { count?: number }) {
  const v = getVegetation();
  const list = v.trees.slice(0, count);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    list.forEach((pl, i) => {
      q.setFromEuler(new THREE.Euler(0, pl.rot, 0));
      p.set(pl.x, pl.y + 1.4 * pl.s, pl.z);
      s.set(pl.s, pl.s, pl.s);
      m.compose(p, q, s);
      trunkRef.current?.setMatrixAt(i, m);
      p.set(pl.x, pl.y + 3.6 * pl.s, pl.z);
      m.compose(p, q, s);
      leafRef.current?.setMatrixAt(i, m);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (leafRef.current) leafRef.current.instanceMatrix.needsUpdate = true;
  }, [list]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, list.length]} castShadow>
        <cylinderGeometry args={[0.2, 0.35, 2.8, 6]} />
        <meshStandardMaterial color="#6b4423" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, list.length]} castShadow>
        <icosahedronGeometry args={[1.9, 0]} />
        <meshStandardMaterial color="#2b8a3e" roughness={0.9} flatShading />
      </instancedMesh>
    </group>
  );
}

function RockInstances({ count = 40 }: { count?: number }) {
  const v = getVegetation();
  const list = v.rocks.slice(0, count);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    list.forEach((pl, i) => {
      q.setFromEuler(new THREE.Euler(pl.rot * 0.3, pl.rot, pl.rot * 0.2));
      p.set(pl.x, pl.y + 0.3 * pl.s, pl.z);
      s.set(pl.s, pl.s * 0.7, pl.s);
      m.compose(p, q, s);
      ref.current?.setMatrixAt(i, m);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [list]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.8, 0]} />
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
    <group>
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
    </group>
  );
}
