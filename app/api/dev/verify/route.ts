import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

// Server-side authorization for developer tools. SISHNA gets 403.
export async function GET() {
  const s = await getSession();
  if (!s || s.role !== "developer") {
    return NextResponse.json({ ok: false, error: "Not authorized" }, { status: 403 });
  }
  return NextResponse.json({ ok: true, profileKey: s.profileKey });
}
