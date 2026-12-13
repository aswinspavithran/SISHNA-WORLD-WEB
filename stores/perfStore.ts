"use client";
import { create } from "zustand";

interface PerfState {
  fps: number;
  setFps: (n: number) => void;
}
export const usePerf = create<PerfState>((set) => ({
  fps: 0,
  setFps: (n) => set({ fps: n }),
}));
