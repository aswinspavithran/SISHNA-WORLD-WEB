import { NextResponse } from "next/server";
import { PROFILES } from "@/lib/auth/profiles";
import { verifyPin, signSession, setSessionCookie } from "@/lib/auth/session";
import { checkLock, recordFail, clearFails } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { profileKey?: string; pin?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const profileKey = body.profileKey;
  const pin = typeof body.pin === "string" ? body.pin : "";
  if (profileKey !== "sishna" && profileKey !== "aswin") {
    return NextResponse.json({ error: "Unknown profile" }, { status: 400 });
  }
  const profile = PROFILES[profileKey];
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local").trim();
  const key = `${ip}:${profileKey}`;

  const lockedMs = checkLock(key);
  if (lockedMs > 0) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${Math.ceil(lockedMs / 1000)}s.` },
      { status: 429 }
    );
  }
  if (!verifyPin(profileKey, pin)) {
    recordFail(key);
    return NextResponse.json({ error: "Incorrect PIN. Try again." }, { status: 401 });
  }
  clearFails(key);
  const token = signSession({
    profileKey,
    saveId: profile.saveId,
    role: profile.role,
  });
  await setSessionCookie(token);
  return NextResponse.json({
    ok: true,
    profile: {
      key: profile.key,
      saveId: profile.saveId,
      displayName: profile.displayName,
      role: profile.role,
    },
  });
}
