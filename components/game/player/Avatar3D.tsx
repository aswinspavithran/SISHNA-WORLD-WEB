"use client";
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGame } from "@/stores/gameStore";

/** Procedural humanoid avatar. Animates limbs from actual world speed. */
export default function Avatar3D() {
  const avatar = useGame((s) => s.save.avatar);
  const root = useRef<THREE.Group>(null);
  const lArm = useRef<THREE.Group>(null);
  const rArm = useRef<THREE.Group>(null);
  const lLeg = useRef<THREE.Group>(null);
  const rLeg = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const prev = useRef(new THREE.Vector3());
  const speed = useRef(0);
  const phase = useRef(0);

  useFrame((_, dt) => {
    if (!root.current) return;
    const p = root.current.getWorldPosition(new THREE.Vector3());
    const d = p.distanceTo(prev.current);
    prev.current.copy(p);
    speed.current = THREE.MathUtils.damp(speed.current, d / Math.max(dt, 1e-4), 8, dt);
    const sp = Math.min(speed.current, 9);
    phase.current += dt * (2 + sp * 1.6);
    const swing = Math.sin(phase.current) * Math.min(1, sp / 4) * 0.85;
    if (lArm.current) lArm.current.rotation.x = swing;
    if (rArm.current) rArm.current.rotation.x = -swing;
    if (lLeg.current) lLeg.current.rotation.x = -swing;
    if (rLeg.current) rLeg.current.rotation.x = swing;
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(phase.current)) * 0.05 * Math.min(1, sp / 3);
      body.current.rotation.z = Math.sin(phase.current * 0.5) * 0.03;
    }
  });

  const hair = avatar.hairColor;
  const outfit = avatar.outfitColor;

  return (
    <group ref={root}>
      <group ref={body} position={[0, 0, 0]}>
        {/* legs */}
        <group ref={lLeg} position={[-0.16, 0.78, 0]}>
          <mesh position={[0, -0.36, 0]} castShadow>
            <capsuleGeometry args={[0.11, 0.5, 4, 8]} />
            <meshStandardMaterial color="#2f3542" />
          </mesh>
        </group>
        <group ref={rLeg} position={[0.16, 0.78, 0]}>
          <mesh position={[0, -0.36, 0]} castShadow>
            <capsuleGeometry args={[0.11, 0.5, 4, 8]} />
            <meshStandardMaterial color="#2f3542" />
          </mesh>
        </group>
        {/* torso */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <capsuleGeometry args={[0.26, 0.5, 6, 12]} />
          <meshStandardMaterial color={outfit} roughness={0.75} />
        </mesh>
        {/* arms */}
        <group ref={lArm} position={[-0.34, 1.32, 0]}>
          <mesh position={[0, -0.3, 0]} castShadow>
            <capsuleGeometry args={[0.09, 0.42, 4, 8]} />
            <meshStandardMaterial color={outfit} roughness={0.75} />
          </mesh>
        </group>
        <group ref={rArm} position={[0.34, 1.32, 0]}>
          <mesh position={[0, -0.3, 0]} castShadow>
            <capsuleGeometry args={[0.09, 0.42, 4, 8]} />
            <meshStandardMaterial color={outfit} roughness={0.75} />
          </mesh>
        </group>
        {/* head */}
        <mesh position={[0, 1.78, 0]} castShadow>
          <sphereGeometry args={[0.24, 20, 20]} />
          <meshStandardMaterial color="#ffd9b8" roughness={0.6} />
        </mesh>
        {/* hair cap */}
        <mesh position={[0, 1.86, -0.03]} scale={[1.06, 0.9, 1.06]} castShadow>
          <sphereGeometry args={[0.24, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial color={hair} roughness={0.85} />
        </mesh>
        {/* eyes */}
        <mesh position={[-0.08, 1.79, 0.21]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color="#20143a" />
        </mesh>
        <mesh position={[0.08, 1.79, 0.21]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color="#20143a" />
        </mesh>
        {/* accessory */}
        {avatar.accessory === "cap" && (
          <mesh position={[0, 1.97, 0]} castShadow>
            <sphereGeometry args={[0.25, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
        )}
        {avatar.accessory === "bow" && (
          <group position={[0.17, 2.0, 0]}>
            <mesh rotation={[0, 0, 0.5]}>
              <boxGeometry args={[0.14, 0.07, 0.04]} />
              <meshStandardMaterial color="#f472b6" />
            </mesh>
            <mesh position={[0.12, 0.05, 0]} rotation={[0, 0, -0.5]}>
              <boxGeometry args={[0.14, 0.07, 0.04]} />
              <meshStandardMaterial color="#f472b6" />
            </mesh>
          </group>
        )}
        {avatar.accessory === "glasses" && (
          <group position={[0, 1.79, 0.22]}>
            <mesh>
              <boxGeometry args={[0.3, 0.07, 0.03]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
