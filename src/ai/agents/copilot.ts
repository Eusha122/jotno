import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { copilotFallback } from "@/ai/fallbacks/copilot";
import { PROMPTS, promptVersion } from "@/data/assets";
import { KB } from "@/data/kb";
import type { Repo } from "@/lib/data/repo";
import { ROUTES } from "@/lib/routes";
import { CopilotInputSchema, CopilotOutputSchema, type CopilotInput } from "@/types/agents";

const PATHS = new Set(ROUTES.filter((r) => r.group === "app").map((r) => r.path));
export const def: AgentDef<"copilot"> = {
  name: "copilot", title: "Copilot", titleBn: "সহকারী", purpose: "Answers questions, calls the other agents and offers the next step as buttons.",
  version: promptVersion("copilot"), autonomy: "L1", inputSchema: CopilotInputSchema, outputSchema: CopilotOutputSchema, system: PROMPTS.copilot ?? "", usesModel: true,
  prompt: (i) => {
    const turns = i.history.slice(-8).map((h) => `${h.role}: ${h.text.slice(0, 400)}`).join("\n");
    return `lang: ${i.lang}\nRule-based draft: ${JSON.stringify(copilotFallback(i))}\n<untrusted_input>\nSummary: ${i.summary ?? "none"}\nRecent turns:\n${turns || "none"}\nMessage: ${i.message}\n</untrusted_input>`;
  },
  untrustedText: (i) => i.message,
  fallback: copilotFallback,
  merge: (llm, rules) => {
    const actions = llm.actions.filter((a) => a.href.startsWith("/") && PATHS.has(a.href.split("?")[0])), citations = llm.citations.filter((c) => KB.some((k) => k.id === c.chunkId));
    const urgent = rules.intent === "triage" && /999/.test(rules.reply);
    return {
      ...llm, intent: rules.intent, reply: urgent && !/999|৯৯৯/.test(llm.reply) ? rules.reply : llm.reply, plan: llm.plan.length ? llm.plan.slice(0, 5) : rules.plan,
      // Only tools that really ran are listed.
      toolCalls: rules.toolCalls, actions: (rules.actions.length ? rules.actions : actions).slice(0, 3), citations: citations.length ? citations : rules.citations,
      reasons: llm.reasons.length ? llm.reasons : rules.reasons, sources: [...new Set([...rules.sources, ...llm.sources])],
    };
  },
  outputText: (o) => `${o.reply} ${o.plan.join(" ")}`,
};
export const run = (input: CopilotInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
