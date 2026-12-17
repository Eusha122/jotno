import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { plannerFallback } from "@/ai/fallbacks/operations";
import { PROMPTS, promptVersion } from "@/data/assets";
import type { Repo } from "@/lib/data/repo";
import { PlannerInputSchema, PlannerOutputSchema, type PlannerInput } from "@/types/agents";

export const def: AgentDef<"planner"> = {
  name: "planner", title: "Planner", titleBn: "পথ পরিকল্পনা", purpose: "Orders today's home visits by urgency, delay and distance. Deterministic: no model call.",
  version: promptVersion("planner"), autonomy: "L2", inputSchema: PlannerInputSchema, outputSchema: PlannerOutputSchema, system: PROMPTS.planner ?? "", usesModel: false,
  prompt: (i) => JSON.stringify(i), untrustedText: () => "", fallback: plannerFallback,
  outputText: (o) => `${o.summaryEn} ${o.reasons.join("; ")}`,
};
export const run = (input: PlannerInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
