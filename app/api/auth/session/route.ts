import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ profile: null });
  return NextResponse.json({
    profile: { key: s.profileKey, saveId: s.saveId, role: s.role },
  });
}
