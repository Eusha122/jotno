import { NextResponse } from "next/server";
import type { z } from "zod";
export const ok = <T,>(data: T, init?: ResponseInit) => NextResponse.json({ ok: true, data }, init);
export const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
export async function readJson<S extends z.ZodType>(req: Request, schema: S): Promise<{ data: z.infer<S>; error: null } | { data: null; error: string }> {
  const raw: unknown = await req.json().catch(() => null);
  const r = schema.safeParse(raw);
  return r.success ? { data: r.data, error: null } : { data: null, error: r.error.issues.slice(0, 3).map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ") };
}
/** Fixed-window limiter, per server instance. */
const hits = new Map<string, { n: number; t: number }>();
export function rateLimit(req: Request, limit = 40, windowMs = 60_000) {
  const key = `${req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local"}:${new URL(req.url).pathname}`, now = Date.now(), h = hits.get(key);
  if (hits.size > 5000) hits.clear();
  if (!h || now - h.t > windowMs) { hits.set(key, { n: 1, t: now }); return true; }
  return ++h.n <= limit;
}
