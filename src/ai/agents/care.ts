import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { PROMPTS, promptVersion } from "@/data/assets";
import { runCareRules } from "@/lib/clinical/schedule";
import type { Repo } from "@/lib/data/repo";
import { CareInputSchema, CareOutputSchema, type CareInput } from "@/types/agents";

export const def: AgentDef<"care"> = {
  name: "care", title: "Care Schedule", titleBn: "সেবার সূচি", purpose: "Works out due ANC contacts, vaccine doses and catch-up dates. Deterministic: no model call.",
  version: promptVersion("care"), autonomy: "L2", inputSchema: CareInputSchema, outputSchema: CareOutputSchema, system: PROMPTS.care ?? "", usesModel: false,
  prompt: (i) => JSON.stringify(i), untrustedText: () => "", fallback: runCareRules,
  outputText: (o) => `${o.summaryEn} ${o.reasons.join("; ")}`,
};
export const run = (input: CareInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
