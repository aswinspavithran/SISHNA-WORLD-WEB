"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGame } from "@/stores/gameStore";
import type { AvatarConfig } from "@/lib/save/types";

/**
 * Detailed procedural human avatar (TASK-023).
 *
 * Anatomy: shaped head with jaw, ears, nose, lips, brows, eyes with irises,
 * pupils, highlights and blinking eyelids; layered hairstyle (volume, fringe,
 * side locks, ponytail); neck; torso with t-shirt, collar and deltoids; arms
 * with sleeves, elbows, wrists, hands with palms + 5 fingers each; legs with
 * knees, jeans and sneakers. Hierarchical joint rig (hips/knees/shoulders/
 * elbows/spine/neck/head) animated by a pose system:
 * idle breathing + weight sway, walk, run, turning lean, jump tuck, wave,
 * talk gestures, celebration, random blinking, look-around head tracking.
 * All joint targets are damped — no teleporting, smooth transitions.
 *
 * API: <Avatar3D /> (unchanged) or <Avatar3D gesture="wave" avatarOverride={...} />
 */
export interface Avatar3DProps {
  avatarOverride?: AvatarConfig;
  gesture?: "none" | "wave" | "talk" | "celebrate";
}

const SKIN = "#cf9668";
const SKIN_DARK = "#b57e55";
const PANTS = "#2b3040";
const SHOE = "#232838";
const SOLE = "#ececf2";
const CREAM = "#f3ead8";
const LIP = "#a85f58";
const IRIS = "#4a2f16";

const mix = (a: number, b: number, w: number) => a + (b - a) * w;

export default function Avatar3D({ avatarOverride, gesture = "none" }: Avatar3DProps) {
  const saved = useGame((s) => s.save.avatar);
  const av = avatarOverride ?? saved;
  // identity + modular-clothing fields (TASK-025/026) with legacy defaults
  const pantsColor = av.pantsColor ?? PANTS;
  const skinTone = av.skinTone ?? SKIN;
  const hairStyle = av.hairStyle ?? "ponytail";
  const dress = av.dress ?? "none";

  // ---- refs (joint groups) ----
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const spine = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const hipL = useRef<THREE.Group>(null);
  const hipR = useRef<THREE.Group>(null);
  const kneeL = useRef<THREE.Group>(null);
  const kneeR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const elbowL = useRef<THREE.Group>(null);
  const elbowR = useRef<THREE.Group>(null);
  const lidL = useRef<THREE.Group>(null);
  const lidR = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Group>(null);
  const eyeR = useRef<THREE.Group>(null);

  // ---- animation state ----
  const prev = useRef(new THREE.Vector3());
  const speed = useRef(0);
  const phase = useRef(0);
  const blinkTimer = useRef(1.5 + Math.random() * 2);
  const blinkActive = useRef(0);
  const turnRate = useRef(0);
  const lastYaw = useRef<number | null>(null);
  const air = useRef(0);
  const gW = useRef(0); // gesture weight
  const t0 = useRef(Math.random() * 100);

  const mats = useMemo(() => {
    const std = (color: string, roughness = 0.75, metalness = 0) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const skinC = new THREE.Color(skinTone);
    const skinDarkC = skinC.clone().multiplyScalar(0.84);
    return {
      skin: std(skinTone, 0.62),
      skinDark: std(`#${skinDarkC.getHexString()}`, 0.65),
      shirt: std(av.outfitColor, 0.82),
      collar: std(CREAM, 0.8),
      pants: std(pantsColor, 0.85),
      hair: std(av.hairColor, 0.52),
      lip: std(LIP, 0.55),
      eyeWhite: std("#f8f6f2", 0.18),
      iris: std(IRIS, 0.3),
      pupil: std("#121016", 0.25),
      shoe: std(SHOE, 0.7),
      sole: std(SOLE, 0.6),
      dark: std("#1f2937", 0.55),
      pack: std("#17181c", 0.8),
      pink: std("#f472b6", 0.6),
      red: std("#ef4444", 0.65),
    };
  }, [av.outfitColor, av.hairColor, pantsColor, skinTone]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const rootG = root.current;
    if (!rootG || !body.current || !spine.current || !head.current) return;
    const t = state.clock.elapsedTime + t0.current;

    // ---- speed from world motion ----
    const p = rootG.getWorldPosition(new THREE.Vector3());
    const dx = p.x - prev.current.x;
    const dz = p.z - prev.current.z;
    const dy = p.y - prev.current.y;
    prev.current.copy(p);
    const inst = Math.hypot(dx, dz) / Math.max(dt, 1e-4);
    speed.current = THREE.MathUtils.damp(speed.current, inst, 8, dt);
    const sp = Math.min(speed.current, 9);

    const gait = THREE.MathUtils.clamp((sp - 0.12) / 2.0, 0, 1);
    const run = THREE.MathUtils.clamp((sp - 3.4) / 2.6, 0, 1);
    phase.current += dt * (3.1 + sp * 1.85);
    const ph = phase.current;

    // ---- airborne pose ----
    const vy = dy / Math.max(dt, 1e-4);
    const airTarget = vy > 1.25 || vy < -2.4 ? 1 : 0;
    air.current = THREE.MathUtils.damp(air.current, airTarget, 7, dt);

    // ---- gesture weight ----
    const gTarget = gesture === "none" ? 0 : 1;
    gW.current = THREE.MathUtils.damp(gW.current, gTarget, 5, dt);
    const gWv = gW.current;

    // ---- turn rate (from movement direction change) ----
    if (sp > 0.35 && (dx !== 0 || dz !== 0)) {
      const yaw = Math.atan2(dx, dz);
      if (lastYaw.current !== null) {
        let da = yaw - lastYaw.current;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        turnRate.current = THREE.MathUtils.damp(
          turnRate.current,
          THREE.MathUtils.clamp(da / dt, -3, 3),
          4,
          dt,
        );
      }
      lastYaw.current = yaw;
    } else {
      turnRate.current = THREE.MathUtils.damp(turnRate.current, 0, 4, dt);
      lastYaw.current = null;
    }
    const tr = THREE.MathUtils.clamp(turnRate.current, -1.6, 1.6);

    // ---- locomotion amplitudes ----
    // long dresses (saree/gown) and the knee-length kurta damp the stride so
    // legs stay inside the skirt volume — no fabric clipping
    const dressAmp =
      dress === "saree" || dress === "gown" ? 0.5 : dress === "kurta" ? 0.65 : 1;
    const stride = (1 + run * 0.45) * dressAmp;
    const gm = gait * (1 - gWv * 0.8); // locomotion reduced while gesturing
    const swing = Math.sin(ph);
    const swing2 = Math.sin(ph + Math.PI);
    const bounce = Math.abs(Math.sin(ph));

    // ---- limb targets ----
    let tHipL = -swing * 0.72 * gm * stride;
    let tHipR = -swing2 * 0.72 * gm * stride;
    let tKneeL = Math.max(0, Math.sin(ph + 2.1)) * 1.05 * gm * stride;
    let tKneeR = Math.max(0, Math.sin(ph + Math.PI + 2.1)) * 1.05 * gm * stride;
    let tArmL = swing * 0.55 * gm;
    let tArmR = swing2 * 0.55 * gm;
    let tElbL = -0.16 - run * 0.55 * gm - bounce * 0.12 * gm;
    let tElbR = -0.16 - run * 0.55 * gm - bounce * 0.12 * gm;
    let tArmLZ = 0.04;
    let tArmRZ = -0.04;

    // jump / air tuck
    if (air.current > 0.01) {
      const a = air.current;
      tHipL = mix(tHipL, -0.8, a);
      tKneeL = mix(tKneeL, 1.45, a);
      tHipR = mix(tHipR, -0.3, a);
      tKneeR = mix(tKneeR, 0.7, a);
      tArmL = mix(tArmL, -2.4, a);
      tArmR = mix(tArmR, -2.4, a);
      tElbL = mix(tElbL, -0.5, a);
      tElbR = mix(tElbR, -0.5, a);
    }

    // gesture layers (blend over locomotion)
    if (gWv > 0.01) {
      let gArmL = tArmL, gArmR = tArmR, gElbL = tElbL, gElbR = tElbR;
      let gArmLZ = tArmLZ, gArmRZ = tArmRZ;
      if (gesture === "wave") {
        gArmR = -2.55;
        gArmRZ = -0.65;
        gElbR = -0.45 + Math.sin(t * 8.5) * 0.4;
        gArmL = -0.15;
        gElbL = -0.25;
      } else if (gesture === "talk") {
        gArmL = -0.45 + Math.sin(t * 3.1) * 0.22;
        gArmR = -0.5 + Math.sin(t * 3.1 + 2.2) * 0.22;
        gElbL = -0.95;
        gElbR = -0.9;
      } else if (gesture === "celebrate") {
        gArmL = -2.6 + Math.sin(t * 6) * 0.25;
        gArmR = -2.6 + Math.sin(t * 6 + Math.PI) * 0.25;
        gArmLZ = 0.45;
        gArmRZ = -0.45;
        gElbL = -0.35;
        gElbR = -0.35;
      }
      tArmL = mix(tArmL, gArmL, gWv);
      tArmR = mix(tArmR, gArmR, gWv);
      tElbL = mix(tElbL, gElbL, gWv);
      tElbR = mix(tElbR, gElbR, gWv);
      tArmLZ = mix(tArmLZ, gArmLZ, gWv);
      tArmRZ = mix(tArmRZ, gArmRZ, gWv);
    }

    // ---- apply with damping (smooth transitions everywhere) ----
    const D = (cur: number, target: number, lambda = 11) =>
      THREE.MathUtils.damp(cur, target, lambda, dt);

    if (hipL.current) hipL.current.rotation.x = D(hipL.current.rotation.x, tHipL);
    if (hipR.current) hipR.current.rotation.x = D(hipR.current.rotation.x, tHipR);
    if (kneeL.current) kneeL.current.rotation.x = D(kneeL.current.rotation.x, tKneeL);
    if (kneeR.current) kneeR.current.rotation.x = D(kneeR.current.rotation.x, tKneeR);
    if (armL.current) {
      armL.current.rotation.x = D(armL.current.rotation.x, tArmL);
      armL.current.rotation.z = D(armL.current.rotation.z, tArmLZ);
    }
    if (armR.current) {
      armR.current.rotation.x = D(armR.current.rotation.x, tArmR);
      armR.current.rotation.z = D(armR.current.rotation.z, tArmRZ);
    }
    if (elbowL.current) elbowL.current.rotation.x = D(elbowL.current.rotation.x, tElbL);
    if (elbowR.current) elbowR.current.rotation.x = D(elbowR.current.rotation.x, tElbR);

    // ---- body: bob, sway, lean, air tuck ----
    const breathe = Math.sin(t * 1.55);
    const bobY =
      bounce * 0.045 * gm + (1 - gait) * breathe * 0.008 + air.current * 0.04 +
      (gesture === "celebrate" ? gWv * Math.abs(Math.sin(t * 6)) * 0.09 : 0);
    body.current.position.y = D(body.current.position.y, bobY, 13);
    body.current.rotation.z = D(
      body.current.rotation.z,
      swing * 0.03 * gm - tr * 0.05 + (1 - gait) * Math.sin(t * 0.47) * 0.016,
      9,
    );
    body.current.rotation.x = D(
      body.current.rotation.x,
      -run * 0.16 * gm + air.current * 0.12,
      9,
    );

    // ---- spine: breathing + counter-rotation ----
    spine.current.rotation.x = D(
      spine.current.rotation.x,
      (1 - gait) * breathe * 0.02 + run * 0.05 * gm,
      8,
    );
    spine.current.rotation.y = D(
      spine.current.rotation.y,
      Math.sin(ph) * 0.07 * gm - tr * 0.08,
      9,
    );

    // ---- head: look-around, turn follow, gesture nods ----
    const wanderYaw = Math.sin(t * 0.33) * 0.55;
    const wanderPitch = Math.sin(t * 0.21 + 1) * 0.13;
    const calm = 1 - gm * 0.8;
    let hYaw = wanderYaw * calm + tr * 0.35;
    let hPitch = wanderPitch * calm - gait * 0.04;
    if (gesture === "talk") hPitch += Math.sin(t * 2.4) * 0.09 * gWv;
    if (gesture === "wave") hYaw = mix(hYaw, 0.22, gWv * 0.7);
    head.current.rotation.y = D(head.current.rotation.y, hYaw, 6);
    head.current.rotation.x = D(head.current.rotation.x, hPitch, 6);
    head.current.rotation.z = D(
      head.current.rotation.z,
      (gesture === "wave" ? 0.09 * gWv : 0) - tr * 0.05,
      6,
    );

    // ---- eyes: pupils track head yaw + wander ----
    const eYaw = THREE.MathUtils.clamp(hYaw * 0.35, -0.3, 0.3);
    const ePitch = THREE.MathUtils.clamp(-hPitch * 0.35, -0.2, 0.2);
    if (eyeL.current) {
      eyeL.current.rotation.y = D(eyeL.current.rotation.y, eYaw, 8);
      eyeL.current.rotation.x = D(eyeL.current.rotation.x, ePitch, 8);
    }
    if (eyeR.current) {
      eyeR.current.rotation.y = D(eyeR.current.rotation.y, eYaw, 8);
      eyeR.current.rotation.x = D(eyeR.current.rotation.x, ePitch, 8);
    }

    // ---- blinking ----
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkTimer.current = 2.1 + Math.random() * 3.4;
      blinkActive.current = 0.15;
    }
    let blinkVal = 0;
    if (blinkActive.current > 0) {
      blinkActive.current -= dt;
      const u = 1 - Math.max(blinkActive.current, 0) / 0.15;
      blinkVal = Math.sin(Math.PI * u);
    }
    const lidTarget = -1.12 + blinkVal * 1.55; // open → closed
    if (lidL.current) lidL.current.rotation.x = D(lidL.current.rotation.x, lidTarget, 18);
    if (lidR.current) lidR.current.rotation.x = D(lidR.current.rotation.x, lidTarget, 18);
  });

  const acc = av.accessory;
  const SHOULDER_Y = 0.4;
  const ELBOW_Y = -0.27;
  const WRIST_Y = -0.25;

  return (
    <group ref={root}>
      <group ref={body} position={[0, 0, 0]}>
        {/* ================= HIPS + LEGS ================= */}
        <group ref={hipL} position={[-0.09, 0.9, 0]}>
          <mesh position={[0, -0.21, 0]} castShadow material={mats.pants}>
            <cylinderGeometry args={[0.068, 0.056, 0.42, 12]} />
          </mesh>
          <group ref={kneeL} position={[0, -0.42, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow material={mats.pants}>
              <cylinderGeometry args={[0.054, 0.04, 0.4, 12]} />
            </mesh>
            <group position={[0, -0.4, 0]}>
              {/* sneaker */}
              <mesh position={[0, -0.03, 0.045]} castShadow material={mats.shoe}>
                <boxGeometry args={[0.085, 0.055, 0.185]} />
              </mesh>
              <mesh position={[0, -0.03, 0.12]} material={mats.shoe}>
                <sphereGeometry args={[0.043, 10, 8]} />
              </mesh>
              <mesh position={[0, -0.06, 0.045]} material={mats.sole}>
                <boxGeometry args={[0.09, 0.02, 0.195]} />
              </mesh>
            </group>
          </group>
        </group>

        <group ref={hipR} position={[0.09, 0.9, 0]}>
          <mesh position={[0, -0.21, 0]} castShadow material={mats.pants}>
            <cylinderGeometry args={[0.068, 0.056, 0.42, 12]} />
          </mesh>
          <group ref={kneeR} position={[0, -0.42, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow material={mats.pants}>
              <cylinderGeometry args={[0.054, 0.04, 0.4, 12]} />
            </mesh>
            <group position={[0, -0.4, 0]}>
              <mesh position={[0, -0.03, 0.045]} castShadow material={mats.shoe}>
                <boxGeometry args={[0.085, 0.055, 0.185]} />
              </mesh>
              <mesh position={[0, -0.03, 0.12]} material={mats.shoe}>
                <sphereGeometry args={[0.043, 10, 8]} />
              </mesh>
              <mesh position={[0, -0.06, 0.045]} material={mats.sole}>
                <boxGeometry args={[0.09, 0.02, 0.195]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* pelvis (jeans) */}
        <mesh position={[0, 0.93, 0]} castShadow material={mats.pants}>
          <sphereGeometry args={[0.13, 14, 10]} />
        </mesh>

        {/* ================= TORSO ================= */}
        <group ref={spine} position={[0, 0.96, 0]}>
          {/* abdomen */}
          <mesh position={[0, 0.1, 0]} castShadow material={mats.shirt}>
            <cylinderGeometry args={[0.115, 0.13, 0.22, 14]} />
          </mesh>
          {/* chest */}
          <mesh position={[0, 0.3, 0]} castShadow material={mats.shirt}>
            <cylinderGeometry args={[0.15, 0.118, 0.26, 14]} />
          </mesh>
          {/* deltoids */}
          <mesh position={[-0.155, SHOULDER_Y, 0]} castShadow material={mats.shirt}>
            <sphereGeometry args={[0.07, 12, 10]} />
          </mesh>
          <mesh position={[0.155, SHOULDER_Y, 0]} castShadow material={mats.shirt}>
            <sphereGeometry args={[0.07, 12, 10]} />
          </mesh>
          {/* collar */}
          <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.collar}>
            <torusGeometry args={[0.07, 0.017, 8, 20]} />
          </mesh>

          {/* ── modular dress overlays (TASK-026) — attach to spine, legs animate beneath ── */}
          {dress === "kurta" && (
            <mesh position={[0, -0.1, 0]} castShadow material={mats.shirt}>
              <cylinderGeometry args={[0.14, 0.185, 0.68, 16]} />
            </mesh>
          )}
          {dress === "saree" && (
            <>
              <mesh position={[0, -0.42, 0]} castShadow material={mats.shirt}>
                <cylinderGeometry args={[0.13, 0.24, 0.9, 16]} />
              </mesh>
              {/* pallu draped over left shoulder */}
              <mesh position={[-0.035, 0.26, 0.135]} rotation={[0.08, 0, 0.55]} material={mats.shirt}>
                <boxGeometry args={[0.15, 0.58, 0.014]} />
              </mesh>
            </>
          )}
          {dress === "gown" && (
            <mesh position={[0, -0.36, 0]} castShadow material={mats.shirt}>
              <cylinderGeometry args={[0.13, 0.27, 0.8, 16]} />
            </mesh>
          )}

          {/* ── backpack (reference sheet) ── */}
          {av.backpack && (
            <group>
              <mesh position={[0, 0.26, -0.2]} castShadow material={mats.pack}>
                <boxGeometry args={[0.27, 0.36, 0.15]} />
              </mesh>
              <mesh position={[0, 0.16, -0.29]} material={mats.pack}>
                <boxGeometry args={[0.18, 0.16, 0.05]} />
              </mesh>
              <mesh position={[0, 0.46, -0.17]} material={mats.pack}>
                <boxGeometry args={[0.1, 0.05, 0.05]} />
              </mesh>
              <mesh position={[-0.09, 0.34, 0.16]} rotation={[-0.12, 0, 0.06]} material={mats.pack}>
                <boxGeometry args={[0.05, 0.3, 0.028]} />
              </mesh>
              <mesh position={[0.09, 0.34, 0.16]} rotation={[-0.12, 0, -0.06]} material={mats.pack}>
                <boxGeometry args={[0.05, 0.3, 0.028]} />
              </mesh>
            </group>
          )}

          {/* ================= ARMS ================= */}
          <group ref={armL} position={[-0.185, SHOULDER_Y, 0]}>
            {/* sleeve */}
            <mesh position={[0, -0.08, 0]} castShadow material={mats.shirt}>
              <cylinderGeometry args={[0.058, 0.054, 0.16, 10]} />
            </mesh>
            {/* upper arm (skin) */}
            <mesh position={[0, -0.15, 0]} material={mats.skin}>
              <cylinderGeometry args={[0.045, 0.042, 0.2, 10]} />
            </mesh>
            <group ref={elbowL} position={[0, ELBOW_Y, 0]}>
              <mesh position={[0, -0.125, 0]} castShadow material={mats.skin}>
                <cylinderGeometry args={[0.04, 0.034, 0.25, 10]} />
              </mesh>
              <group position={[0, WRIST_Y, 0]}>
                {/* hand: palm + 4 fingers + thumb */}
                <mesh position={[0, -0.04, 0]} castShadow material={mats.skin}>
                  <sphereGeometry args={[0.05, 10, 8]} />
                </mesh>
                <mesh position={[0, -0.04, 0]} scale={[1, 1.3, 0.45]} material={mats.skin}>
                  <sphereGeometry args={[0.05, 10, 8]} />
                </mesh>
                {[-0.021, -0.007, 0.007, 0.021].map((fx, i) => (
                  <group key={`fl${i}`} position={[fx, -0.085, 0]}>
                    <mesh position={[0, -0.018, 0]} material={mats.skin}>
                      <capsuleGeometry args={[0.0072, 0.028, 3, 6]} />
                    </mesh>
                    <group position={[0, -0.04, 0]} rotation={[0.3, 0, 0]}>
                      <mesh position={[0, -0.015, 0]} material={mats.skin}>
                        <capsuleGeometry args={[0.0064, 0.022, 3, 6]} />
                      </mesh>
                    </group>
                  </group>
                ))}
                <group position={[-0.04, -0.045, 0.012]} rotation={[0.35, 0, 0.85]}>
                  <mesh position={[0, -0.02, 0]} material={mats.skin}>
                    <capsuleGeometry args={[0.008, 0.03, 3, 6]} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>

          <group ref={armR} position={[0.185, SHOULDER_Y, 0]}>
            <mesh position={[0, -0.08, 0]} castShadow material={mats.shirt}>
              <cylinderGeometry args={[0.058, 0.054, 0.16, 10]} />
            </mesh>
            <mesh position={[0, -0.15, 0]} material={mats.skin}>
              <cylinderGeometry args={[0.045, 0.042, 0.2, 10]} />
            </mesh>
            <group ref={elbowR} position={[0, ELBOW_Y, 0]}>
              <mesh position={[0, -0.125, 0]} castShadow material={mats.skin}>
                <cylinderGeometry args={[0.04, 0.034, 0.25, 10]} />
              </mesh>
              <group position={[0, WRIST_Y, 0]}>
                <mesh position={[0, -0.04, 0]} castShadow material={mats.skin}>
                  <sphereGeometry args={[0.05, 10, 8]} />
                </mesh>
                <mesh position={[0, -0.04, 0]} scale={[1, 1.3, 0.45]} material={mats.skin}>
                  <sphereGeometry args={[0.05, 10, 8]} />
                </mesh>
                {[-0.021, -0.007, 0.007, 0.021].map((fx, i) => (
                  <group key={`fr${i}`} position={[fx, -0.085, 0]}>
                    <mesh position={[0, -0.018, 0]} material={mats.skin}>
                      <capsuleGeometry args={[0.0072, 0.028, 3, 6]} />
                    </mesh>
                    <group position={[0, -0.04, 0]} rotation={[0.3, 0, 0]}>
                      <mesh position={[0, -0.015, 0]} material={mats.skin}>
                        <capsuleGeometry args={[0.0064, 0.022, 3, 6]} />
                      </mesh>
                    </group>
                  </group>
                ))}
                <group position={[0.04, -0.045, 0.012]} rotation={[0.35, 0, -0.85]}>
                  <mesh position={[0, -0.02, 0]} material={mats.skin}>
                    <capsuleGeometry args={[0.008, 0.03, 3, 6]} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>

          {/* ================= NECK + HEAD ================= */}
          <group position={[0, 0.46, 0]}>
            <mesh position={[0, 0.035, 0]} material={mats.skinDark}>
              <cylinderGeometry args={[0.045, 0.05, 0.09, 10]} />
            </mesh>
            <group ref={head} position={[0, 0.13, 0]}>
              {/* skull */}
              <mesh position={[0, 0.01, 0]} scale={[1, 1.05, 0.95]} castShadow material={mats.skin}>
                <sphereGeometry args={[0.105, 20, 16]} />
              </mesh>
              {/* jaw */}
              <mesh position={[0, -0.055, 0.015]} scale={[0.82, 0.62, 0.88]} castShadow material={mats.skin}>
                <sphereGeometry args={[0.075, 16, 12]} />
              </mesh>
              {/* ears */}
              <mesh position={[-0.098, -0.005, -0.005]} scale={[0.35, 1, 0.75]} material={mats.skin}>
                <sphereGeometry args={[0.032, 10, 8]} />
              </mesh>
              <mesh position={[0.098, -0.005, -0.005]} scale={[0.35, 1, 0.75]} material={mats.skin}>
                <sphereGeometry args={[0.032, 10, 8]} />
              </mesh>
              {/* nose: bridge + tip + nostrils */}
              <mesh position={[0, -0.005, 0.088]} rotation={[0.15, 0, 0]} material={mats.skin}>
                <boxGeometry args={[0.02, 0.05, 0.022]} />
              </mesh>
              <mesh position={[0, -0.032, 0.097]} scale={[0.9, 0.7, 1]} material={mats.skin}>
                <sphereGeometry args={[0.021, 10, 8]} />
              </mesh>
              <mesh position={[-0.013, -0.04, 0.09]} scale={[1, 0.7, 0.8]} material={mats.skinDark}>
                <sphereGeometry args={[0.007, 6, 5]} />
              </mesh>
              <mesh position={[0.013, -0.04, 0.09]} scale={[1, 0.7, 0.8]} material={mats.skinDark}>
                <sphereGeometry args={[0.007, 6, 5]} />
              </mesh>
              {/* lips */}
              <mesh position={[0, -0.06, 0.086]} scale={[1.35, 0.32, 0.5]} material={mats.lip}>
                <sphereGeometry args={[0.02, 12, 8]} />
              </mesh>
              <mesh position={[0, -0.072, 0.085]} scale={[1.25, 0.36, 0.5]} material={mats.lip}>
                <sphereGeometry args={[0.019, 12, 8]} />
              </mesh>
              {/* brows */}
              <mesh position={[-0.043, 0.047, 0.086]} rotation={[0, 0, 0.12]} material={mats.hair}>
                <boxGeometry args={[0.04, 0.008, 0.013]} />
              </mesh>
              <mesh position={[0.043, 0.047, 0.086]} rotation={[0, 0, -0.12]} material={mats.hair}>
                <boxGeometry args={[0.04, 0.008, 0.013]} />
              </mesh>

              {/* eyes: sclera + iris + pupil + highlight, with tracking group */}
              <group ref={eyeL} position={[-0.042, 0.01, 0.084]}>
                <mesh scale={[1, 0.88, 0.72]} material={mats.eyeWhite}>
                  <sphereGeometry args={[0.022, 12, 10]} />
                </mesh>
                <mesh position={[0, 0, 0.013]} material={mats.iris}>
                  <sphereGeometry args={[0.0115, 10, 8]} />
                </mesh>
                <mesh position={[0, 0, 0.018]} material={mats.pupil}>
                  <sphereGeometry args={[0.0052, 8, 6]} />
                </mesh>
                <mesh position={[0.005, 0.005, 0.021]}>
                  <sphereGeometry args={[0.0028, 6, 5]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                {/* eyelid */}
                <group ref={lidL} position={[0, 0.002, 0]}>
                  <mesh material={mats.skin}>
                    <sphereGeometry args={[0.0245, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                  </mesh>
                </group>
              </group>
              <group ref={eyeR} position={[0.042, 0.01, 0.084]}>
                <mesh scale={[1, 0.88, 0.72]} material={mats.eyeWhite}>
                  <sphereGeometry args={[0.022, 12, 10]} />
                </mesh>
                <mesh position={[0, 0, 0.013]} material={mats.iris}>
                  <sphereGeometry args={[0.0115, 10, 8]} />
                </mesh>
                <mesh position={[0, 0, 0.018]} material={mats.pupil}>
                  <sphereGeometry args={[0.0052, 8, 6]} />
                </mesh>
                <mesh position={[0.005, 0.005, 0.021]}>
                  <sphereGeometry args={[0.0028, 6, 5]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                <group ref={lidR} position={[0, 0.002, 0]}>
                  <mesh material={mats.skin}>
                    <sphereGeometry args={[0.0245, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                  </mesh>
                </group>
              </group>

              {/* ---- hair: volume + fringe + side locks + ponytail ---- */}
              <mesh position={[0, 0.03, -0.035]} scale={[1, 0.92, 0.82]} castShadow material={mats.hair}>
                <sphereGeometry args={[0.118, 16, 14]} />
              </mesh>
              <mesh position={[0, 0.085, 0.05]} scale={[1, 0.6, 0.7]} castShadow material={mats.hair}>
                <sphereGeometry args={[0.055, 12, 10]} />
              </mesh>
              <mesh position={[-0.058, 0.075, 0.045]} scale={[0.9, 0.6, 0.7]} material={mats.hair}>
                <sphereGeometry args={[0.05, 12, 10]} />
              </mesh>
              <mesh position={[0.058, 0.075, 0.045]} scale={[0.9, 0.6, 0.7]} material={mats.hair}>
                <sphereGeometry args={[0.05, 12, 10]} />
              </mesh>
              <mesh position={[-0.093, -0.01, -0.01]} scale={[0.38, 1.05, 0.85]} material={mats.hair}>
                <sphereGeometry args={[0.06, 10, 10]} />
              </mesh>
              <mesh position={[0.093, -0.01, -0.01]} scale={[0.38, 1.05, 0.85]} material={mats.hair}>
                <sphereGeometry args={[0.06, 10, 10]} />
              </mesh>
              {hairStyle === "ponytail" && (
                <mesh position={[0, -0.02, -0.115]} rotation={[0.25, 0, 0]} scale={[0.55, 1.3, 0.6]} castShadow material={mats.hair}>
                  <sphereGeometry args={[0.05, 10, 10]} />
                </mesh>
              )}
              {hairStyle === "long" && (
                <mesh position={[0, -0.07, -0.085]} scale={[0.95, 2.1, 0.8]} castShadow material={mats.hair}>
                  <sphereGeometry args={[0.075, 12, 12]} />
                </mesh>
              )}
              {hairStyle === "curly" && (
                <group>
                  {([
                    [-0.07, 0.085, 0.03],
                    [0.07, 0.085, 0.03],
                    [0, 0.115, 0.01],
                    [-0.05, 0.1, -0.045],
                    [0.05, 0.1, -0.045],
                    [-0.09, 0.04, -0.02],
                    [0.09, 0.04, -0.02],
                  ] as [number, number, number][]).map(([cx, cy, cz], i) => (
                    <mesh key={i} position={[cx, cy, cz]} castShadow material={mats.hair}>
                      <sphereGeometry args={[0.042, 8, 7]} />
                    </mesh>
                  ))}
                </group>
              )}

              {/* ---- accessories ---- */}
              {acc === "cap" && (
                <group>
                  <mesh position={[0, 0.075, -0.005]} scale={[1, 0.78, 1]} material={mats.red}>
                    <sphereGeometry args={[0.126, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                  </mesh>
                  <mesh position={[0, 0.072, 0.1]} rotation={[-0.08, 0, 0]} material={mats.red}>
                    <boxGeometry args={[0.15, 0.014, 0.1]} />
                  </mesh>
                  <mesh position={[0, 0.145, -0.02]} material={mats.dark}>
                    <sphereGeometry args={[0.014, 8, 6]} />
                  </mesh>
                </group>
              )}
              {acc === "bow" && (
                <group position={[0.1, 0.085, 0.03]} rotation={[0, 0, 0.25]}>
                  <mesh rotation={[0, 0, 0.5]} material={mats.pink}>
                    <boxGeometry args={[0.055, 0.03, 0.016]} />
                  </mesh>
                  <mesh position={[0.045, 0.02, 0]} rotation={[0, 0, -0.5]} material={mats.pink}>
                    <boxGeometry args={[0.055, 0.03, 0.016]} />
                  </mesh>
                  <mesh material={mats.pink}>
                    <sphereGeometry args={[0.014, 8, 6]} />
                  </mesh>
                </group>
              )}
              {acc === "glasses" && (
                <group>
                  <mesh position={[-0.042, 0.01, 0.102]} rotation={[0, 0, 0]} material={mats.dark}>
                    <torusGeometry args={[0.031, 0.005, 8, 20]} />
                  </mesh>
                  <mesh position={[0.042, 0.01, 0.102]} material={mats.dark}>
                    <torusGeometry args={[0.031, 0.005, 8, 20]} />
                  </mesh>
                  <mesh position={[0, 0.012, 0.1]} material={mats.dark}>
                    <boxGeometry args={[0.026, 0.006, 0.006]} />
                  </mesh>
                  <mesh position={[-0.077, 0.014, 0.045]} rotation={[0, 0.9, 0]} material={mats.dark}>
                    <boxGeometry args={[0.006, 0.006, 0.1]} />
                  </mesh>
                  <mesh position={[0.077, 0.014, 0.045]} rotation={[0, -0.9, 0]} material={mats.dark}>
                    <boxGeometry args={[0.006, 0.006, 0.1]} />
                  </mesh>
                </group>
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
