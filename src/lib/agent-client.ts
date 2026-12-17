"use client";
/** Calls an agent from the browser. Offline, or when the server cannot answer, the same rules run on the device. */
import { OFFLINE } from "@/ai/core/offline";
import type { AgentIO, AgentName, AgentResult, AgentRun, GuardianOutput } from "@/types/agents";
import { tokenise } from "./mask";
import { sha256 } from "./sha256";
import { useStore } from "./store";

export type ClientResult<N extends AgentName> =
  | { ok: true; result: AgentResult<AgentIO[N][1]> }
  | { ok: false; blocked: true; guardian: GuardianOutput; run: AgentRun; auditId: string }
  | { ok: false; blocked: false; error: string };

export async function callAgent<N extends AgentName>(name: N, input: AgentIO[N][0], o: { knownNames?: string[]; forceFallback?: boolean } = {}): Promise<ClientResult<N>> {
  const s = useStore.getState();
  if (!s.agentEnabled[name]) return { ok: false, blocked: false, error: "This agent is switched off in Admin." };
  let why = "offline on device";
  if (s.online) {
    why = "server unavailable";
    try {
      const res = await fetch(`/api/agents/${name}`, {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(14_000),
        body: JSON.stringify({ input, knownNames: o.knownNames, forceFallback: o.forceFallback || !s.flags.live_model }),
      });
      const j = await res.json();
      if (j.ok) {
        s.addRun(j.data.run); s.log("agent.run", name, `${j.data.run.model}, confidence ${Math.round(j.data.run.confidence * 100)}%`, "info", `${name} agent`);
        return { ok: true, result: j.data };
      }
      if (j.blocked) {
        s.addRun(j.blocked.run); const a = s.log("guardian.blocked", name, j.blocked.guardian.reasons.join("; "), "critical", "Guardian agent");
        return { ok: false, blocked: true, guardian: j.blocked.guardian, run: j.blocked.run, auditId: a.id };
      }
      if (res.status === 400) return { ok: false, blocked: false, error: j.error };
    } catch { /* fall through to the rules on the device */ }
  }
  const t0 = performance.now(), raw = JSON.stringify(input), rec = input as Record<string, unknown>;
  const pre = name === "guardian" ? null : OFFLINE.guardian({ text: String(rec.note ?? rec.message ?? ""), direction: "in", role: s.role });
  const output = OFFLINE[name](input), blocked = pre?.verdict === "block", ms = Math.round(performance.now() - t0);
  const run: AgentRun = {
    id: `run-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, tenantId: "t-haor", agent: name, at: new Date().toISOString(), model: "rules", promptVersion: "offline",
    inputHash: sha256(raw).slice(0, 16), redactedInput: tokenise(raw, o.knownNames).text.slice(0, 400), output: blocked ? "Blocked" : tokenise(output.reasons.join("; "), o.knownNames).text.slice(0, 600),
    confidence: output.confidence, latencyMs: ms, tokensIn: 0, tokensOut: 0, costUsd: 0, fallback: true, fallbackReason: why, decision: blocked ? "blocked" : "pending", origin: "live",
    steps: [{ step: "Guardian pre-check", detail: pre ? `${pre.verdict.toUpperCase()} on device` : "Guardian run", ms: 0, status: blocked ? "block" : "ok" }, { step: "Fallback rules", detail: why, ms, status: "warn" }],
  };
  s.addRun(run);
  const a = s.log(blocked ? "guardian.blocked" : "agent.run", name, blocked && pre ? pre.reasons.join("; ") : `rules on device, ${why}`, blocked ? "critical" : "info", `${name} agent`);
  return blocked && pre ? { ok: false, blocked: true, guardian: pre, run, auditId: a.id } : { ok: true, result: { output, run, auditId: a.id } };
}
