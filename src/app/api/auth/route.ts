// SISHNA WORLD — authentication API (server-side only)
// Secrets live in environment variables, never in client code.
// Set on Vercel: SISHNA_AUTH_PLAYER (player password), SISHNA_AUTH_DEV (dev password), SISHNA_AUTH_SECRET.
// If unset, safe local defaults apply (documented for the developer).
import { NextResponse } from 'next/server';
import crypto from 'crypto';

export const runtime = 'nodejs';

const FALLBACK_PLAYER = 'sishna-birthday';
const FALLBACK_DEV = 'aswin-dev-console';

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function sign(role: string, secret: string): string {
  const payload = `${role}.${Date.now()}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex').slice(0, 24);
  return `${Buffer.from(payload).toString('base64url')}.${sig}`;
}

export async function POST(req: Request) {
  try {
    const { role, password } = (await req.json()) as { role?: string; password?: string };
    if (!password || (role !== 'player' && role !== 'dev')) {
      return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 });
    }
    const secret = process.env.SISHNA_AUTH_SECRET || 'sishna-world-local-secret';
    const expected =
      role === 'player'
        ? sha256(process.env.SISHNA_AUTH_PLAYER || FALLBACK_PLAYER)
        : sha256(process.env.SISHNA_AUTH_DEV || FALLBACK_DEV);
    const got = sha256(password);
    const ok = crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
    if (!ok) {
      return NextResponse.json({ ok: false, error: 'Wrong password' }, { status: 401 });
    }
    return NextResponse.json({ ok: true, role, token: sign(role, secret) });
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }
}

export async function GET() {
  const configured = !!(process.env.SISHNA_AUTH_PLAYER && process.env.SISHNA_AUTH_DEV);
  return NextResponse.json({ ok: true, configured });
}
