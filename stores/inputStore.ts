"use client";
import { create } from "zustand";

interface InputState {
  move: { x: number; y: number };
  sprint: boolean;
  jumpQueued: boolean;
  interactQueued: boolean;
  lookDelta: { x: number; y: number };
  setMove: (x: number, y: number) => void;
  setSprint: (v: boolean) => void;
  queueJump: () => void;
  queueInteract: () => void;
  consumeJump: () => boolean;
  consumeInteract: () => boolean;
  addLook: (dx: number, dy: number) => void;
  consumeLook: () => { x: number; y: number };
}

export const useInput = create<InputState>((set, get) => ({
  move: { x: 0, y: 0 },
  sprint: false,
  jumpQueued: false,
  interactQueued: false,
  lookDelta: { x: 0, y: 0 },
  setMove: (x, y) => set({ move: { x, y } }),
  setSprint: (v) => set({ sprint: v }),
  queueJump: () => set({ jumpQueued: true }),
  queueInteract: () => set({ interactQueued: true }),
  consumeJump: () => {
    const v = get().jumpQueued;
    if (v) set({ jumpQueued: false });
    return v;
  },
  consumeInteract: () => {
    const v = get().interactQueued;
    if (v) set({ interactQueued: false });
    return v;
  },
  addLook: (dx, dy) => {
    const l = get().lookDelta;
    set({ lookDelta: { x: l.x + dx, y: l.y + dy } });
  },
  consumeLook: () => {
    const l = get().lookDelta;
    if (l.x !== 0 || l.y !== 0) set({ lookDelta: { x: 0, y: 0 } });
    return l;
  },
}));
