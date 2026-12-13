"use client";
import { useRef, useState, useEffect } from "react";
import { useInput } from "@/stores/inputStore";
import { useUi } from "@/stores/uiStore";

export function isTouchDevice() {
  if (typeof window === "undefined") return false;
  return matchMedia("(pointer: coarse)").matches;
}

function Joystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeId = useRef<number | null>(null);

  function handle(e: React.PointerEvent) {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = rect.width / 2 - 14;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    setKnob({ x: dx, y: dy });
    useInput.getState().setMove(dx / max, dy / max);
  }

  return (
    <div
      ref={baseRef}
      className="joystick-base absolute left-5 bottom-28 z-20"
      onPointerDown={(e) => { activeId.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); handle(e); }}
      onPointerMove={(e) => { if (activeId.current === e.pointerId) handle(e); }}
      onPointerUp={() => { activeId.current = null; setKnob({ x: 0, y: 0 }); useInput.getState().setMove(0, 0); }}
      onPointerCancel={() => { activeId.current = null; setKnob({ x: 0, y: 0 }); useInput.getState().setMove(0, 0); }}
    >
      <div
        className="joystick-knob absolute"
        style={{ left: `calc(50% - 26px + ${knob.x}px)`, top: `calc(50% - 26px + ${knob.y}px)` }}
      />
    </div>
  );
}

function LookLayer() {
  const last = useRef<{ x: number; y: number } | null>(null);
  const id = useRef<number | null>(null);
  return (
    <div
      className="absolute inset-y-0 right-0 w-1/2 z-10"
      onPointerDown={(e) => { id.current = e.pointerId; last.current = { x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        if (id.current !== e.pointerId || !last.current) return;
        useInput.getState().addLook(e.clientX - last.current.x, e.clientY - last.current.y);
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => { id.current = null; last.current = null; }}
      onPointerCancel={() => { id.current = null; last.current = null; }}
    />
  );
}

export default function MobileControls() {
  const [touch, setTouch] = useState(false);
  const panel = useUi((s) => s.panel);
  useEffect(() => setTouch(isTouchDevice()), []);
  if (!touch || panel) return null;
  const input = useInput.getState();
  return (
    <>
      <LookLayer />
      <Joystick />
      <div className="absolute right-5 bottom-28 z-20 flex flex-col gap-3 items-end">
        <button
          className="w-16 h-16 rounded-full glass font-bold text-sm active:scale-95"
          onPointerDown={() => input.queueJump()}
        >
          JUMP
        </button>
        <button
          className="w-16 h-16 rounded-full glass font-bold text-sm active:scale-95"
          onPointerDown={() => input.setSprint(true)}
          onPointerUp={() => input.setSprint(false)}
          onPointerCancel={() => input.setSprint(false)}
        >
          RUN
        </button>
        <button
          className="w-16 h-16 rounded-full glass font-bold text-sm active:scale-95"
          onPointerDown={() => input.queueInteract()}
        >
          USE
        </button>
      </div>
    </>
  );
}
