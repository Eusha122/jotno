import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { RoleSchema, type Role } from "@/types";
import { TENANT_ID } from "@/data/seed";

export const COOKIE = "demo_session";
/** Public demo constant used only when DEMO_SESSION_SECRET is missing; the global audit flags it. */
const SECRET = process.env.DEMO_SESSION_SECRET || "jotno-public-demo-secret";
export const usingDefaultSecret = !process.env.DEMO_SESSION_SECRET;
const SessionSchema = z.object({ role: RoleSchema, tenantId: z.string(), iat: z.number() });
export type Session = z.infer<typeof SessionSchema>;
const MAX_AGE = 60 * 60 * 12;
const sign = (p: string) => createHmac("sha256", SECRET).update(p).digest("base64url");

export function encodeSession(role: Role, tenantId = TENANT_ID) {
  const p = Buffer.from(JSON.stringify({ role, tenantId, iat: Date.now() })).toString("base64url");
  return `${p}.${sign(p)}`;
}
export function decodeSession(value: string | undefined): Session | null {
  const [p, s] = (value ?? "").split(".");
  if (!p || !s) return null;
  const good = Buffer.from(sign(p)), got = Buffer.from(s);
  if (good.length !== got.length || !timingSafeEqual(good, got)) return null;
  try {
    const r = SessionSchema.safeParse(JSON.parse(Buffer.from(p, "base64url").toString()));
    return r.success && Date.now() - r.data.iat < MAX_AGE * 1000 ? r.data : null;
  } catch { return null; }
}
export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE };
export async function getSession(): Promise<Session | null> { return decodeSession((await cookies()).get(COOKIE)?.value); }
/** There is no login wall: a visitor without a cookie gets the demo health-worker role. */
export async function getSessionOrDemo(): Promise<Session> { return (await getSession()) ?? { role: "chw", tenantId: TENANT_ID, iat: Date.now() }; }
