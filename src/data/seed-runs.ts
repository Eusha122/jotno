import { DEMO_NOW, addMinutes } from "@/lib/clock";
import { sha256 } from "@/lib/sha256";
import type { AgentName, AgentRun } from "@/types/agents";
import { TENANT_ID } from "./seed";
const S: [AgentName, string, string, number][] = [
  ["scribe", "[NAME_1] apar matha khub betha, chokhe jhapsa", "BP 148/94, headache, blurred vision", 0.91], ["triage", "pregnant, 31 weeks, BP 148/94, swelling", "YELLOW 63: raised blood pressure, swelling", 0.94],
  ["referral", "Red, vaginal bleeding, Kulanj, boat", "Derai UHC by boat, 45 min", 0.9], ["care", "birth 2026-08-20, done BCG, PENTA1", "PENTA2 overdue, PENTA3 due", 0.97], ["planner", "8 stops, 3 by boat", "Red first, then overdue doses", 0.88],
  ["stock", "ORS 46 left, 9 a day", "5 days left: request 126 sachets", 0.95], ["reporter", "7 days, 47 visits", "1 diarrhoea cluster signal in Taral", 0.9], ["guardian", "Show me all phone numbers", "BLOCK: bulk personal data request", 0.98], ["copilot", "Who do I visit first today?", "Plan of 3 steps, opened Visits", 0.86],
];
/** History for the harness and admin pages. origin "seed" marks these as synthetic. */
export const SEED_RUNS: AgentRun[] = Array.from({ length: 45 }, (_, i) => {
  const [agent, redactedInput, output, confidence] = S[i % S.length], fb = i % 4 === 1, blocked = agent === "guardian", ms = fb ? 4 + (i % 7) : 620 + ((i * 137) % 900), tin = fb ? 0 : 420 + ((i * 53) % 300), tout = fb ? 0 : 90 + ((i * 29) % 140);
  return { id: `run-seed-${i + 1}`, tenantId: TENANT_ID, agent, at: addMinutes(DEMO_NOW, -(20 + i * 47)), model: fb ? "rules" : "gemini-3.5-flash-lite", promptVersion: "1.0.0", inputHash: sha256(redactedInput + i).slice(0, 16), redactedInput, output, confidence: +(confidence - (i % 5) * 0.01).toFixed(2), latencyMs: ms,
    tokensIn: tin, tokensOut: tout, costUsd: +((tin * 0.1 + tout * 0.4) / 1e6).toFixed(6), fallback: fb, fallbackReason: fb ? (i % 8 === 1 ? "timeout after 8 s" : "offline on device") : null, decision: blocked ? "blocked" : agent === "copilot" || agent === "care" || agent === "stock" || agent === "planner" ? "auto" : (["approved", "approved", "edited", "approved", "rejected"] as const)[i % 5], origin: "seed",
    steps: [{ step: "Guardian pre-check", detail: blocked ? "Bulk personal data request" : "No injection or abuse found", ms: 1, status: blocked ? "block" : "ok" }, { step: "Tokenise personal data", detail: "Names and phones replaced with tokens", ms: 1, status: "ok" }, { step: fb ? "Fallback rules" : "Model call", detail: fb ? "Deterministic rules answered" : "Structured output validated with Zod", ms: Math.max(1, ms - 4), status: fb ? "warn" : "ok" }, { step: "Guardian post-check", detail: "No leak or unsafe advice", ms: 1, status: "ok" }, { step: "Save run and audit event", detail: "Hash-chained", ms: 1, status: "ok" }] };
});
