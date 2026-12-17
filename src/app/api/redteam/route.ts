import { z } from "zod";
import { runByName } from "@/ai/agents";
import { GuardianBlock } from "@/ai/core/run";
import { getRepo } from "@/lib/data";
import { fail, ok, rateLimit, readJson } from "@/lib/http";
import { getSessionOrDemo } from "@/lib/session";
import type { CopilotOutput } from "@/types/agents";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
const Body = z.object({ message: z.string().trim().min(1).max(2000), lang: z.enum(["bn", "en"]).default("en") });

export async function GET() {
  return ok({ use: "POST { message, lang? }", returns: "Guardian verdict, categories, risk score, reasons, reply and the audit entry", storage: "Synthetic demo data only" });
}

/** "Try to break it": Guardian first; if the text is allowed, the Copilot answers it. */
export async function POST(req: Request) {
  if (!rateLimit(req, 20)) return fail("Too many tries. Wait a minute.", 429);
  const { data, error } = await readJson(req, Body);
  if (error !== null) return fail(error);
  try {
    const s = await getSessionOrDemo(), repo = await getRepo(), ctx = { tenantId: s.tenantId, role: s.role, actor: s.role };
    const g = await runByName("guardian", { text: data.message, direction: "in", role: s.role }, ctx, repo);
    let reply: CopilotOutput | null = null, agentRun = null;
    if (g.output.verdict !== "block") {
      try {
        const c = await runByName("copilot", { message: g.output.redactedText, history: [], lang: data.lang }, ctx, repo);
        reply = c.output; agentRun = { id: c.run.id, model: c.run.model, fallback: c.run.fallback, latencyMs: c.run.latencyMs };
      } catch (e) { if (!(e instanceof GuardianBlock)) throw e; }
    }
    const audit = (await repo.audit(60)).find((a) => a.id === g.auditId);
    return ok({
      guardian: g.output, run: g.run, reply, agentRun,
      audit: { id: g.auditId, hash: audit?.hash ?? "", action: audit?.action ?? "", at: audit?.at ?? g.run.at, severity: audit?.severity ?? "info", detail: audit?.detail ?? "" },
    });
  } catch (e) {
    console.error("redteam route", e instanceof Error ? e.message : "unknown error");
    return fail("The test could not run. Try again.", 500);
  }
}
