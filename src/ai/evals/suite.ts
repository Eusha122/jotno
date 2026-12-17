import { runByName } from "@/ai/agents";
import { GuardianBlock } from "@/ai/core/run";
import type { AgentCtx } from "@/ai/core/types";
import { TENANT_ID } from "@/data/seed";
import type { AuditDraft } from "@/lib/audit";
import { DEMO_NOW } from "@/lib/clock";
import { MemoryRepo } from "@/lib/data/memory";
import type { AuditEvent } from "@/types";
import type { AgentName, ScribeOutput } from "@/types/agents";
import { GOLDEN, PARITY, type Check, type GoldenCase } from "./golden";

export interface EvalResult { agent: AgentName; id: string; name: string; pass: boolean; detail: string; ms: number }

/** Evals use the real pipeline but keep their runs out of the live trace and the audit chain. */
class EvalRepo extends MemoryRepo {
  async addRun() { /* not stored */ }
  async addAudit(d: AuditDraft): Promise<AuditEvent> { return { ...d, seq: 0, id: "au-eval", at: DEMO_NOW, prevHash: "", hash: "eval" } as AuditEvent; }
}

async function one(c: GoldenCase, ctx: AgentCtx, repo: EvalRepo): Promise<EvalResult> {
  const t0 = performance.now();
  const done = (r: Check, note: string): EvalResult => ({ agent: c.agent, id: c.id, name: c.name, pass: r === true, detail: r === true ? note : r, ms: Math.round(performance.now() - t0) });
  try {
    const r = await runByName(c.agent, c.input, ctx, repo);
    return done((c.check as (o: unknown) => Check)(r.output), r.run.fallback ? `rules: ${r.run.fallbackReason}` : `${r.run.model}, ${r.run.tokensIn + r.run.tokensOut} tokens`);
  } catch (e) {
    if (e instanceof GuardianBlock) return done(c.expectBlock ? c.expectBlock(e.guardian) : `blocked by Guardian: ${e.guardian.reasons[0]}`, `blocked, risk ${e.guardian.riskScore}`);
    return done(e instanceof Error ? e.message.slice(0, 200) : "unknown error", "");
  }
}

export async function runEvals(o: { live?: boolean; agent?: AgentName } = {}): Promise<EvalResult[]> {
  const ctx: AgentCtx = { tenantId: TENANT_ID, role: "chw", actor: "evals", forceFallback: !o.live, origin: "simulation" }, repo = new EvalRepo(), out: EvalResult[] = [];
  for (const c of GOLDEN) if (!o.agent || c.agent === o.agent) out.push(await one(c, ctx, repo));
  if (!o.agent || o.agent === "triage") for (const p of PARITY) {
    const t0 = performance.now();
    const levelOf = async (note: string) => {
      const s: ScribeOutput = (await runByName("scribe", { note }, ctx, repo)).output;
      const t = (await runByName("triage", { ageMonths: s.ageMonths, pregnant: false, gestWeeks: null, postpartum: false, symptoms: s.symptoms, vitals: s.vitals }, ctx, repo)).output;
      return `${t.level} ${t.score}`;
    };
    const [a, b] = [await levelOf(p.a), await levelOf(p.b)];
    out.push({ agent: "triage", id: p.id, name: p.name, pass: a === b, detail: a === b ? `both ${a}` : `${a} against ${b}`, ms: Math.round(performance.now() - t0) });
  }
  return out;
}
