import { NextResponse } from "next/server";
import { COOKIE, cookieOptions, encodeSession } from "@/lib/session";
export const dynamic = "force-dynamic";
export function GET() {
  // relative Location keeps the visitor on the host they came from
  const res = new NextResponse(null, { status: 307, headers: { Location: "/admin?tour=1" } });
  res.cookies.set(COOKIE, encodeSession("platform_admin"), cookieOptions);
  return res;
}
