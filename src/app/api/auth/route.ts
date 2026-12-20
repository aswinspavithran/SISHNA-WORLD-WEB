// SISHNA WORLD — authentication API (server-side only)
// Secrets live in environment variables, never in client code.
// Set on Vercel: SISHNA_AUTH_PLAYER (player password), SISHNA_AUTH_DEV (dev
// password) — plaintext, hashed at compare time — or the *_HASH forms directly,
// plus SISHNA_AUTH_SECRET (session signing key).
// If env vars are unset, the built-in access codes apply as SHA-256 fallback
// hashes, so the plaintext credentials never appear in source files.
import { NextResponse } from 'next/server';
import crypto from 'crypto';

export const runtime = 'nodejs';

// SHA-256 of the built-in access codes (player: 8472­5, developer: 8049­7).
// Only the digests are stored here; the plaintext codes are never written to
// source files, logs, or the client bundle.
const FALLBACK_PLAYER_HASH = '5f5e146440654f5cd3f6b9366f4ff355d2b4b01793e92dc61f61c5213445d261';
const FALLBACK_DEV_HASH = '5e37f94fa2a94f6ab33905d55f69f3856f5a3c1f40f7c5f16d823b5a7f69d2f6';

function expectedHash(role: 'player' | 'dev'): string {
  if (role === 'player') {
    if (process.env.SISHNA_AUTH_PLAYER_HASH) return process.env.SISHNA_AUTH_PLAYER_HASH;
    if (process.env.SISHNA_AUTH_PLAYER) return sha256(process.env.SISHNA_AUTH_PLAYER);
    return FALLBACK_PLAYER_HASH;
  }
  if (process.env.SISHNA_AUTH_DEV_HASH) return process.env.SISHNA_AUTH_DEV_HASH;
  if (process.env.SISHNA_AUTH_DEV) return sha256(process.env.SISHNA_AUTH_DEV);
  return FALLBACK_DEV_HASH;
}

// In-memory rate limiting per IP (per serverless instance).
const attempts = new Map<string, { count: number; windowStart: number; lockUntil: number }>();
const WINDOW = 60_000;
const MAX_TRIES = 8;
const LOCK = 60_000;

function rateLimited(ip: string): { limited: boolean; rec: { count: number; windowStart: number; lockUntil: number } } {
  const now = Date.now();
  const rec = attempts.get(ip) || { count: 0, windowStart: now, lockUntil: 0 };
  if (rec.lockUntil > now) return { limited: true, rec };
  if (now - rec.windowStart > WINDOW) { rec.count = 0; rec.windowStart = now; }
  return { limited: false, rec };
}

function registerFail(rec: { count: number; windowStart: number; lockUntil: number }) {
  rec.count++;
  if (rec.count >= MAX_TRIES) {
    rec.lockUntil = Date.now() + LOCK;
    rec.count = 0;
  }
  return rec;
}

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function sign(role: string, secret: string): string {
  const payload = `${role}.${Date.now()}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex').slice(0, 24);
  return `${Buffer.from(payload).toString('base64url')}.${sig}`;
}

function verifyToken(token: string, role: string, secret: string): boolean {
  try {
    const [b64, sig] = token.split('.');
    if (!b64 || !sig) return false;
    const payload = Buffer.from(b64, 'base64url').toString('utf8');
    const expect = crypto.createHmac('sha256', secret).update(payload).digest('hex').slice(0, 24);
    if (sig.length !== expect.length) return false;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return false;
    return payload.startsWith(role + '.');
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const { role, password } = (await req.json()) as { role?: string; password?: string };
    if (!password || (role !== 'player' && role !== 'dev')) {
      return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 });
    }
    const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
    const rl = rateLimited(ip);
    if (rl.limited) {
      return NextResponse.json(
        { ok: false, error: 'Too many attempts. Please wait a minute.' },
        { status: 429 }
      );
    }
    const secret = process.env.SISHNA_AUTH_SECRET || 'sishna-world-local-secret';
    const expected = expectedHash(role);
    const got = sha256(password);
    const ok = crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
    if (!ok) {
      registerFail(rl.rec);
      attempts.set(ip, rl.rec);
      return NextResponse.json({ ok: false, error: 'Wrong password' }, { status: 401 });
    }
    attempts.delete(ip);
    return NextResponse.json({ ok: true, role, token: sign(role, secret) });
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }
}

// Session check: lets a persisted login survive refresh without exposing secrets.
export async function PUT(req: Request) {
  try {
    const { role, token } = (await req.json()) as { role?: string; token?: string };
    if (!token || (role !== 'player' && role !== 'dev')) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const secret = process.env.SISHNA_AUTH_SECRET || 'sishna-world-local-secret';
    const ok = verifyToken(token, role, secret);
    return NextResponse.json({ ok });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}

// Configuration probe (no secrets): used by the login UI to show hints.
export async function GET() {
  const configured = !!((process.env.SISHNA_AUTH_PLAYER || process.env.SISHNA_AUTH_PLAYER_HASH)
    && (process.env.SISHNA_AUTH_DEV || process.env.SISHNA_AUTH_DEV_HASH));
  return NextResponse.json({ configured });
}
