import { createHmac, timingSafeEqual, createHash } from "crypto";
import { cookies } from "next/headers";
import { PROFILES, type Role } from "./profiles";

const COOKIE_NAME = "sishna_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface SessionPayload {
  profileKey: "sishna" | "aswin";
  saveId: string;
  role: Role;
  exp: number;
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== "production") {
    return "dev-only-insecure-session-secret";
  }
  throw new Error("SESSION_SECRET is not configured");
}

function hmac(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function signSession(p: Omit<SessionPayload, "exp">): string {
  const payload: SessionPayload = { ...p, exp: Date.now() + MAX_AGE * 1000 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${hmac(body)}`;
}

export function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = hmac(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (payload.exp < Date.now()) return null;
    if (!PROFILES[payload.profileKey]) return null;
    if (payload.saveId !== PROFILES[payload.profileKey].saveId) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifyToken(store.get(COOKIE_NAME)?.value);
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}

/** PIN verification: env PROFILE_PINS=sishna:84725,aswin:80497 (server-side only). */
export function verifyPin(profileKey: "sishna" | "aswin", pin: string): boolean {
  if (!/^\d{5}$/.test(pin)) return false;
  const raw = process.env.PROFILE_PINS;
  let entry: string | undefined;
  if (raw) {
    entry = raw
      .split(",")
      .map((s) => s.trim())
      .find((s) => s.toLowerCase().startsWith(`${profileKey}:`))
      ?.split(":")[1];
  } else if (process.env.NODE_ENV !== "production") {
    // Dev-only fallback for local preview; configure PROFILE_PINS in Vercel.
    entry = profileKey === "sishna" ? "84725" : "80497";
  }
  if (!entry) return false;
  const a = createHash("sha256").update(pin).digest();
  const b = createHash("sha256").update(entry).digest();
  return timingSafeEqual(a, b);
}
