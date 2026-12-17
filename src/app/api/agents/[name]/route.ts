import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { AGENTS, runByName } from "@/ai/agents";
import { GuardianBlock } from "@/ai/core/run";
import { getRepo } from "@/lib/data";
import { fail, ok, rateLimit, readJson } from "@/lib/http";
import { getSessionOrDemo } from "@/lib/session";
import { AgentNameSchema } from "@/types/agents";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
type P = { params: Promise<{ name: string }> };
const Body = z.object({ input: z.unknown(), knownNames: z.array(z.string().max(120)).max(50).optional(), forceFallback: z.boolean().optional() });

export async function GET(_: Request, { params }: P) {
  const n = AgentNameSchema.safeParse((await params).name);
  if (!n.success) return fail("Unknown agent", 404);
  const { name, title, purpose, version, autonomy, usesModel } = AGENTS[n.data];
  return ok({ name, title, purpose, version, autonomy, usesModel });
}

export async function POST(req: Request, { params }: P) {
  const n = AgentNameSchema.safeParse((await params).name);
  if (!n.success) return fail("Unknown agent", 404);
  if (!rateLimit(req)) return fail("Too many requests. Wait a minute and try again.", 429);
  const { data, error } = await readJson(req, Body);
  if (error !== null) return fail(error);
  try {
    const s = await getSessionOrDemo();
    return ok(await runByName(n.data, data.input, { tenantId: s.tenantId, role: s.role, actor: s.role, knownNames: data.knownNames, forceFallback: data.forceFallback }, await getRepo()));
  } catch (e) {
    if (e instanceof GuardianBlock) return NextResponse.json({ ok: false, error: "Blocked by Guardian", blocked: { guardian: e.guardian, run: e.run, auditId: e.auditId } });
    if (e instanceof ZodError) return fail(e.issues.slice(0, 3).map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; "));
    console.error("agent route", n.data, e instanceof Error ? e.message : "unknown error");
    return fail("The agent could not save its run. Try again.", 500);
  }
}
