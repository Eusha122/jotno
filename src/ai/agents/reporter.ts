import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { reporterFallback } from "@/ai/fallbacks/operations";
import { PROMPTS, promptVersion } from "@/data/assets";
import type { Repo } from "@/lib/data/repo";
import { ReporterInputSchema, ReporterOutputSchema, type ReporterInput } from "@/types/agents";

export const def: AgentDef<"reporter"> = {
  name: "reporter", title: "Reporter", titleBn: "রিপোর্ট", purpose: "Writes the bilingual report and flags possible clusters. Code counts, the model only words it.",
  version: promptVersion("reporter"), autonomy: "L1", inputSchema: ReporterInputSchema, outputSchema: ReporterOutputSchema, system: PROMPTS.reporter ?? "", usesModel: true,
  // Only counted totals go to the model, never the visit rows.
  prompt: (i) => { const r = reporterFallback(i); return `Write the report for the ${i.periodDays} days to ${i.today}.\n<untrusted_input>\n${JSON.stringify({ totals: r.totals, clusters: r.clusters, titleEn: r.titleEn })}\n</untrusted_input>`; },
  untrustedText: () => "",
  fallback: reporterFallback,
  merge: (llm, rules) => {
    // Every number in the model text must be one that the code counted.
    const known = new Set([...Object.values(rules.totals), ...rules.clusters.flatMap((c) => [c.count, c.windowHours]), ...(rules.titleEn.match(/\d+/g) ?? []).map(Number), 3]);
    const honest = (llm.bodyEn.match(/\d+/g) ?? []).every((n) => known.has(Number(n)));
    return honest && llm.bodyBn.length > 20
      ? { ...rules, bodyEn: llm.bodyEn, bodyBn: llm.bodyBn, reasons: [...rules.reasons, "Numbers in the text match the counted totals"] }
      : { ...rules, reasons: [...rules.reasons, "The model text had a number that the code did not count, so the template is used"] };
  },
  outputText: (o) => `${o.titleEn}. ${o.bodyEn}`,
};
export const run = (input: ReporterInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
