"use client";
import { useRef, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { heightAt } from "@/lib/game/terrain";
import { getObstacles } from "@/lib/game/vegetation";
import { getInteractables } from "@/lib/game/interactables";
import { useInput } from "@/stores/inputStore";
import { useUi } from "@/stores/uiStore";
import { useGame } from "@/stores/gameStore";
import { useSettings } from "@/stores/settingsStore";
import Avatar3D from "./Avatar3D";

const WALK = 4.8;
const SPRINT = 8.6;
const GRAVITY = 24;
const JUMP_V = 8.4;

export default function PlayerController() {
  const group = useRef<THREE.Group>(null);
  const { camera, gl } = useThree();
  const yaw = useRef(0);
  const pitch = useRef(0.32);
  const vel = useRef(new THREE.Vector3());
  const pos = useRef(new THREE.Vector3(0, 5, 8));
  const onGround = useRef(false);
  const keys = useRef(new Set<string>());
  const lastPrompt = useRef<string | null>(null);
  const saveTick = useRef(0);
  const initialized = useRef(false);
  const obstacles = useMemo(() => getObstacles(), []);
  const interactables = useMemo(() => getInteractables(), []);

  // hydrate position from save once
  useEffect(() => {
    const s = useGame.getState().save;
    if (!initialized.current && s.position) {
      pos.current.set(s.position.x, Math.max(s.position.y, heightAt(s.position.x, s.position.z)), s.position.z);
      yaw.current = s.rotationY ?? 0;
      initialized.current = true;
    }
  }, []);

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const ui = useUi.getState();
      if (ui.panel) return;
      keys.current.add(e.code);
      if (e.code === "Space") { e.preventDefault(); useInput.getState().queueJump(); }
      if (e.code === "KeyE") useInput.getState().queueInteract();
      if (e.code === "Escape" && !document.pointerLockElement) ui.openPanel("menu");
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // pointer lock (desktop camera) + auto-pause on Esc unlock
  useEffect(() => {
    const canvas = gl.domElement;
    const onClick = () => {
      const ui = useUi.getState();
      if (ui.view === "world" && !ui.panel && !document.pointerLockElement && matchMedia("(pointer: fine)").matches) {
        canvas.requestPointerLock?.();
      }
    };
    const onMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return;
      const sens = useSettings.getState().cameraSensitivity;
      yaw.current -= e.movementX * 0.0023 * sens;
      pitch.current = THREE.MathUtils.clamp(pitch.current + e.movementY * 0.0023 * sens, 0.03, 1.15);
    };
    const onLockChange = () => {
      const ui = useUi.getState();
      if (!document.pointerLockElement && ui.view === "world" && !ui.panel) {
        ui.openPanel("menu"); // Esc released the lock -> pause menu
      }
      useUi.getState().setPointerLocked(!!document.pointerLockElement);
    };
    canvas.addEventListener("click", onClick);
    document.addEventListener("mousemove", onMove);
    document.addEventListener("pointerlockchange", onLockChange);
    return () => {
      canvas.removeEventListener("click", onClick);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("pointerlockchange", onLockChange);
    };
  }, [gl]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const ui = useUi.getState();
    const input = useInput.getState();
    const paused = ui.panel !== null || ui.view !== "world";

    // look (touch/drag deltas)
    const look = input.consumeLook();
    if (!paused && (look.x || look.y)) {
      const sens = useSettings.getState().cameraSensitivity;
      yaw.current -= look.x * 0.005 * sens;
      pitch.current = THREE.MathUtils.clamp(pitch.current + look.y * 0.005 * sens, 0.03, 1.15);
    }

    if (!paused) {
      // keyboard axes
      let ix = 0, iy = 0;
      const k = keys.current;
      if (k.has("KeyW") || k.has("ArrowUp")) iy += 1;
      if (k.has("KeyS") || k.has("ArrowDown")) iy -= 1;
      if (k.has("KeyA") || k.has("ArrowLeft")) ix -= 1;
      if (k.has("KeyD") || k.has("ArrowRight")) ix += 1;
      // joystick overrides when deflected
      const j = input.move;
      if (Math.abs(j.x) > 0.08 || Math.abs(j.y) > 0.08) { ix = j.x; iy = -j.y; }
      const sprinting = input.sprint || k.has("ShiftLeft") || k.has("ShiftRight");
      const speed = sprinting ? SPRINT : WALK;

      const fx = -Math.sin(yaw.current), fz = -Math.cos(yaw.current);
      const rx = Math.cos(yaw.current), rz = -Math.sin(yaw.current);
      let dx = rx * ix + fx * iy;
      let dz = rz * ix + fz * iy;
      const len = Math.hypot(dx, dz);
      if (len > 1) { dx /= len; dz /= len; }

      vel.current.x = THREE.MathUtils.damp(vel.current.x, dx * speed, 10, dt);
      vel.current.z = THREE.MathUtils.damp(vel.current.z, dz * speed, 10, dt);

      if (input.consumeJump() && onGround.current) {
        vel.current.y = JUMP_V;
        onGround.current = false;
      }
      vel.current.y -= GRAVITY * dt;

      const prevX = pos.current.x, prevZ = pos.current.z;
      pos.current.x += vel.current.x * dt;
      pos.current.z += vel.current.z * dt;
      pos.current.y += vel.current.y * dt;

      // terrain + water boundary
      const gh = heightAt(pos.current.x, pos.current.z);
      if (gh < -0.7) { // deep water blocks
        pos.current.x = prevX;
        pos.current.z = prevZ;
        vel.current.x = 0;
        vel.current.z = 0;
      }
      const ground = Math.max(heightAt(pos.current.x, pos.current.z), -0.55);
      if (pos.current.y <= ground) {
        pos.current.y = ground;
        vel.current.y = 0;
        onGround.current = true;
      } else onGround.current = false;

      // obstacle push-out (circle colliders)
      const pr = 0.45;
      for (const o of obstacles) {
        const ddx = pos.current.x - o.x;
        const ddz = pos.current.z - o.z;
        const rr = o.r + pr;
        const d2 = ddx * ddx + ddz * ddz;
        if (d2 < rr * rr && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          pos.current.x = o.x + (ddx / d) * rr;
          pos.current.z = o.z + (ddz / d) * rr;
        }
      }

      // interact detection
      let prompt: string | null = null;
      let target: (typeof interactables)[number] | null = null;
      for (const it of interactables) {
        const d = Math.hypot(pos.current.x - it.x, pos.current.z - it.z);
        if (d < 2.6) { prompt = `E — ${it.label}`; target = it; break; }
      }
      if (prompt !== lastPrompt.current) {
        lastPrompt.current = prompt;
        ui.setInteractPrompt(prompt);
      }
      if (target && input.consumeInteract()) {
        const g = useGame.getState();
        if (target.kind === "chest") {
          if (target.collectible && g.save.collectibles.includes(target.collectible)) {
            ui.toast("You already found this treasure!", "✦");
          } else {
            if (target.collectible) g.addCollectible(target.collectible);
            if (target.reward) g.addCoins(target.reward);
            ui.toast(`+${target.reward ?? 0} coins! ${target.collectible?.replace(/_/g, " ")}`, "🪙");
          }
        } else if (target.kind === "sign") {
          ui.toast("Welcome to Paradise Island — explore freely!", "🌴");
        } else {
          ui.toast("A birthday invitation glimmers… (Birthday Adventure arrives in TASK-013)", "🎂");
        }
      }

      // persist position (throttled)
      saveTick.current += dt;
      if (saveTick.current > 2) {
        saveTick.current = 0;
        g2patch(pos.current, yaw.current);
      }
    }

    // apply transform
    if (group.current) {
      group.current.position.copy(pos.current);
      const moving = Math.hypot(vel.current.x, vel.current.z) > 0.4;
      if (moving) {
        const targetRot = Math.atan2(vel.current.x, vel.current.z);
        let diff = targetRot - group.current.rotation.y;
        diff = ((diff + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        group.current.rotation.y += diff * Math.min(1, dt * 10);
      }
    }

    // camera follow
    const targetPos = new THREE.Vector3(pos.current.x, pos.current.y + 1.6, pos.current.z);
    const dist = 6.2;
    const cp = Math.cos(pitch.current), sp = Math.sin(pitch.current);
    const desired = new THREE.Vector3(
      targetPos.x + Math.sin(yaw.current) * cp * dist,
      targetPos.y + sp * dist + 0.4,
      targetPos.z + Math.cos(yaw.current) * cp * dist
    );
    const camGround = heightAt(desired.x, desired.z) + 0.5;
    if (desired.y < camGround) desired.y = camGround;
    camera.position.lerp(desired, 1 - Math.exp(-9 * dt));
    camera.lookAt(targetPos);

    // keep camera clear of water
    if (camera.position.y < 0.4) camera.position.y = 0.4;
    void state;
  });

  function g2patch(p: THREE.Vector3, r: number) {
    const g = useGame.getState();
    if (!g.loaded) return;
    const s = g.save;
    if (Math.abs(s.position.x - p.x) > 0.05 || Math.abs(s.position.z - p.z) > 0.05 || Math.abs(s.rotationY - r) > 0.02) {
      g.patch({ position: { x: p.x, y: p.y, z: p.z }, rotationY: r });
    }
  }

  return (
    <group ref={group} position={[0, 5, 8]}>
      <Avatar3D />
    </group>
  );
}
