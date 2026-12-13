"use client";
import {
  signInAnonymously,
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { fbAuth, fbDb } from "./firebase";
import type { SaveData } from "@/lib/save/types";

export type CloudStatus =
  | "disabled"
  | "checking"
  | "ready"
  | "auth-needed"
  | "offline"
  | "error";

interface CloudState {
  status: CloudStatus;
  lastSyncAt: number | null;
  detail: string;
}
let state: CloudState = { status: "checking", lastSyncAt: null, detail: "" };
const listeners = new Set<(s: CloudState) => void>();

export function getCloudState(): CloudState {
  return state;
}
export function subscribeCloud(fn: (s: CloudState) => void): () => void {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}
function setState(patch: Partial<CloudState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}

let user: User | null = null;
let authReady: Promise<User | null> | null = null;

function ensureAuth(): Promise<User | null> {
  if (!authReady) {
    authReady = new Promise((resolve) => {
      // Safety: never let a stalled auth network call block entering the world.
      const guard = setTimeout(() => {
        setState({ status: "offline", detail: "Auth service unreachable — local saves active" });
        resolve(null);
      }, 6000);
      let settled = false;
      const done = (u: User | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(guard);
        resolve(u);
      };
      onAuthStateChanged(
        fbAuth(),
        (u) => {
          user = u;
          if (u) {
            setState({ status: "ready", detail: `cloud id ${u.uid.slice(0, 8)}…` });
            done(u);
          } else if (!settled) {
            // first emission with no user -> try anonymous sign-in
            signInAnonymously(fbAuth())
              .then((cred) => {
                user = cred.user;
                setState({ status: "ready", detail: `cloud id ${cred.user.uid.slice(0, 8)}…` });
                done(cred.user);
              })
              .catch((e: unknown) => {
                const code = (e as { code?: string })?.code ?? "";
                if (code.includes("admin-restricted") || code.includes("operation-not-allowed")) {
                  setState({
                    status: "auth-needed",
                    detail: "Enable Anonymous sign-in: Firebase console → Authentication → Sign-in method → Anonymous",
                  });
                } else if (code.includes("network") || code.includes("unavailable")) {
                  setState({ status: "offline", detail: "No network — local saves active" });
                } else {
                  setState({ status: "error", detail: code || "sign-in failed" });
                }
                done(null);
              });
          }
        },
        (err) => {
          setState({ status: "error", detail: String(err?.message ?? err) });
          done(null);
        }
      );
    });
  }
  return authReady;
}

interface CloudDoc {
  schemaVersion: number;
  updatedAt: number;
  data: SaveData;
}

/** Pull cloud save if newer than local. Returns merged save or null. */
export async function pullSave(saveId: string, localLastSaved: number): Promise<SaveData | null> {
  try {
    const u = await ensureAuth();
    if (!u) return null;
    const snap = await getDoc(doc(fbDb(), "players", saveId));
    if (!snap.exists()) return null;
    const cloud = snap.data() as CloudDoc;
    if (!cloud?.data || typeof cloud.updatedAt !== "number") return null;
    if (cloud.updatedAt > localLastSaved) {
      setState({ lastSyncAt: Date.now() });
      return { ...cloud.data, lastSaved: cloud.updatedAt };
    }
    return null;
  } catch {
    return null; // never block gameplay on cloud
  }
}

/** Push local save to cloud (last-writer-wins with updatedAt guard). */
export async function pushSave(saveId: string, data: SaveData): Promise<boolean> {
  try {
    const u = await ensureAuth();
    if (!u) return false;
    const payload: CloudDoc = {
      schemaVersion: data.version,
      updatedAt: Date.now(),
      data: { ...data, lastSaved: Date.now() },
    };
    await setDoc(doc(fbDb(), "players", saveId), payload, { merge: true });
    setState({ lastSyncAt: Date.now(), status: "ready" });
    return true;
  } catch {
    return false;
  }
}

export async function cloudSignedOut(): Promise<void> {
  try {
    await signOut(fbAuth());
  } catch {
    /* ignore */
  }
}
