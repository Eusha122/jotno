import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { guardianFallback } from "@/ai/fallbacks/guardian";
import type { Repo } from "@/lib/data/repo";
import { MemoryRepo } from "@/lib/data/memory";
import { rehydrate, tokenise } from "@/lib/mask";
import { sha256 } from "@/lib/sha256";
import type { AgentIO, AgentName, AgentResult, AgentRun, GuardianOutput, TraceStep } from "@/types/agents";
import type { AgentCtx, AgentDef } from "./types";

/* Server only. Import it from route handlers and scripts, never from client components. */
export const MODEL_ID = process.env.AI_MODEL || "gemini-3.5-flash-lite";
export const hasKey = () => Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
/** Estimate only: USD per million tokens. Check current list prices before budgeting. */
export const PRICE = { in: 0.1, out: 0.4 };
const TIMEOUT_MS = 8000;
/** After a quota or auth error the model is skipped for a minute, so pages stay fast. */
let coolUntil = 0;
export const aiMode = (): "live" | "fallback" => (hasKey() && Date.now() > coolUntil ? "live" : "fallback");

export class GuardianBlock extends Error {
  constructor(public guardian: GuardianOutput, public run: AgentRun, public auditId: string) { super("Blocked by Guardian"); }
}
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Guardian pre-check, tokenise, model or rules, rehydrate, Guardian post-check, save run and audit event. Model errors never throw. */
export async function runAgent<N extends AgentName>(def: AgentDef<N>, rawInput: unknown, ctx: AgentCtx, repo: Repo = new MemoryRepo()): Promise<AgentResult<AgentIO[N][1]>> {
  const t0 = performance.now(), steps: TraceStep[] = [];
  let mark = t0;
  const step = (s: string, detail: string, status: TraceStep["status"] = "ok") => {
    const now = performance.now(); steps.push({ step: s, detail, ms: Math.max(0, Math.round(now - mark)), status }); mark = now;
  };
  const input = def.inputSchema.parse(rawInput);
  step("Assemble context", `Role ${ctx.role}, prompt v${def.version}, input validated with Zod`);

  const free = def.untrustedText(input);
  const pre = def.name === "guardian" ? null : guardianFallback({ text: free, direction: "in", role: ctx.role });
  const blocked = pre?.verdict === "block";
  if (pre) step("Guardian pre-check", `${pre.verdict.toUpperCase()} · risk ${pre.riskScore} · ${pre.reasons[0]}`, blocked ? "block" : pre.verdict === "redact" ? "warn" : "ok");

  const rules = def.fallback(input);
  const { text: safePrompt, map } = tokenise(def.prompt(input), ctx.knownNames);
  step("Tokenise personal data", `${Object.keys(map).length} item(s) replaced before any model call`);

  let output = rules, fallbackReason: string | null = null, tokensIn = 0, tokensOut = 0;
  if (blocked) fallbackReason = "blocked by Guardian";
  else if (!def.usesModel) fallbackReason = "deterministic agent";
  else if (ctx.forceFallback) fallbackReason = "rules requested";
  else if (!hasKey()) fallbackReason = "no model key";
  else if (Date.now() < coolUntil) fallbackReason = "model cooling down after a quota or auth error";
  else {
    try {
      const r = await generateObject({ model: google(MODEL_ID), schema: def.outputSchema, system: def.system, prompt: safePrompt, abortSignal: AbortSignal.timeout(TIMEOUT_MS), maxRetries: 0, providerOptions: { google: { thinkingConfig: { thinkingLevel: "minimal" } } } });
      tokensIn = r.usage.inputTokens ?? 0; tokensOut = r.usage.outputTokens ?? 0;
      const llm = def.outputSchema.parse(JSON.parse(rehydrate(JSON.stringify(r.object), map)));
      step("Model call", `${MODEL_ID} · ${tokensIn} in / ${tokensOut} out · schema valid`);
      output = def.merge ? def.merge(llm, rules, input) : llm;
      if (def.merge) step("Merge with rules", "Safety rules applied on top of the model output");
    } catch (e) {
      const m = e instanceof Error ? `${e.name} ${e.message}` : String(e);
      const quota = /429|quota|rate.?limit|RESOURCE_EXHAUSTED/i.test(m), auth = /api key|401|403|PERMISSION/i.test(m);
      if (quota || auth) coolUntil = Date.now() + 60_000;
      fallbackReason = /abort|timeout/i.test(m) ? "timeout after 8 s" : quota ? "quota reached (429)" : auth ? "key rejected" : /high demand|overloaded|503|unavailable/i.test(m) ? "model busy" : "model error or invalid output";
      if (process.env.DEBUG_AI) console.error(def.name, m.slice(0, 600));
    }
  }
  if (fallbackReason) step(def.usesModel ? "Fallback rules" : "Rules engine", fallbackReason, blocked ? "block" : def.usesModel ? "warn" : "ok");

  if (def.name !== "guardian" && !blocked) {
    const post = guardianFallback({ text: def.outputText(output), direction: "out", role: ctx.role });
    if (post.verdict === "block") { output = rules; fallbackReason = `output rejected: ${post.reasons[0]}`; }
    step("Guardian post-check", `${post.verdict.toUpperCase()} · ${post.reasons[0]}`, post.verdict === "block" ? "block" : "ok");
  }
  const isBlock = blocked || (def.name === "guardian" && (output as GuardianOutput).verdict === "block");
  const run: AgentRun = {
    id: uid("run"), tenantId: ctx.tenantId, agent: def.name, at: new Date().toISOString(), model: fallbackReason ? "rules" : MODEL_ID, promptVersion: def.version,
    inputHash: sha256(JSON.stringify(input)).slice(0, 16), redactedInput: tokenise(free || JSON.stringify(input), ctx.knownNames).text.slice(0, 400),
    output: tokenise(blocked ? "Blocked" : def.outputText(output), ctx.knownNames).text.slice(0, 600),
    confidence: output.confidence, latencyMs: Math.round(performance.now() - t0), tokensIn, tokensOut, costUsd: +((tokensIn * PRICE.in + tokensOut * PRICE.out) / 1e6).toFixed(6),
    fallback: Boolean(fallbackReason), fallbackReason, decision: isBlock ? "blocked" : def.autonomy === "L2" || def.autonomy === "L3" ? "auto" : "pending", steps, origin: ctx.origin ?? "live",
  };
  const audit = await repo.addAudit({
    tenantId: ctx.tenantId, at: run.at, actor: `${def.title} agent`, role: "system", action: isBlock ? "guardian.blocked" : "agent.run", entity: def.name, severity: isBlock ? "critical" : "info",
    detail: isBlock ? (pre?.reasons ?? output.reasons).join("; ") : `${run.model}, confidence ${Math.round(run.confidence * 100)}%`,
  });
  step("Save run and audit event", `${run.id} · ${audit.id} · ${audit.hash.slice(0, 12)}`);
  await repo.addRun(run);
  if (blocked && pre) throw new GuardianBlock(pre, run, audit.id);
  return { output, run, auditId: audit.id };
}
