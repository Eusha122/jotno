import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { guardianFallback } from "@/ai/fallbacks/guardian";
import { PROMPTS, promptVersion } from "@/data/assets";
import type { Repo } from "@/lib/data/repo";
import { GuardianInputSchema, GuardianOutputSchema, type GuardianInput } from "@/types/agents";

export const def: AgentDef<"guardian"> = {
  name: "guardian", title: "Guardian", titleBn: "প্রহরী", purpose: "Checks every input and output for injection, abuse, personal data and unsafe advice. Deterministic, so it cannot be persuaded.",
  version: promptVersion("guardian"), autonomy: "L3", inputSchema: GuardianInputSchema, outputSchema: GuardianOutputSchema, system: PROMPTS.guardian ?? "", usesModel: false,
  prompt: (i) => `<untrusted_input>\n${i.text}\n</untrusted_input>`, untrustedText: (i) => i.text, fallback: guardianFallback,
  outputText: (o) => `${o.verdict.toUpperCase()} risk ${o.riskScore}: ${o.reasons.join("; ")}`,
};
export const run = (input: GuardianInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
