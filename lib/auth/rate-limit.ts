// In-memory rate limiter (per server instance). 5 fails -> 60s lockout.
const attempts = new Map<string, { fails: number; lockedUntil: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILS = 5;
const LOCK_MS = 60 * 1000;

export function checkLock(key: string): number {
  const rec = attempts.get(key);
  if (!rec) return 0;
  if (rec.lockedUntil > 0 && rec.lockedUntil <= Date.now()) {
    attempts.delete(key);
    return 0;
  }
  if (rec.lockedUntil > Date.now()) return rec.lockedUntil - Date.now();
  return 0;
}

export function recordFail(key: string): void {
  const rec = attempts.get(key) ?? { fails: 0, lockedUntil: 0 };
  rec.fails += 1;
  if (rec.fails >= MAX_FAILS) {
    rec.lockedUntil = Date.now() + LOCK_MS;
    rec.fails = 0;
  }
  attempts.set(key, rec);
}

export function clearFails(key: string): void {
  attempts.delete(key);
}
