import { z } from "zod";
import { NextResponse } from "next/server";
import { fail, readJson } from "@/lib/http";
import { COOKIE, cookieOptions, encodeSession } from "@/lib/session";
import { RoleSchema } from "@/types";
/** Starts a public demo session. The role only unlocks synthetic demo data. */
export async function POST(req: Request) {
  const { data, error } = await readJson(req, z.object({ role: RoleSchema }));
  if (error !== null) return fail(error);
  const res = NextResponse.json({ ok: true, data: { role: data.role } });
  res.cookies.set(COOKIE, encodeSession(data.role), cookieOptions);
  return res;
}
