import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { PROMPTS, promptVersion } from "@/data/assets";
import { HOTLINES, maxLevel, runTriageRules } from "@/lib/clinical/triage";
import type { Repo } from "@/lib/data/repo";
import type { Level } from "@/types";
import { TriageInputSchema, TriageOutputSchema, type TriageInput } from "@/types/agents";

/** Score range of each level, so that the number never contradicts the colour. */
export const BAND: Record<Level, [number, number]> = { red: [70, 100], yellow: [40, 69], green: [0, 39] };
/** Next steps always come from the reviewed rule table, also when the model raised the level. */
const stepFor = (level: Level) => runTriageRules({ ageMonths: null, pregnant: false, gestWeeks: null, postpartum: false, symptoms: level === "red" ? ["convulsion"] : level === "yellow" ? ["fever"] : [], vitals: {} });
const clamp = (n: number, [lo, hi]: [number, number]) => Math.min(hi, Math.max(lo, Math.round(n)));

export const def: AgentDef<"triage"> = {
  name: "triage", title: "Triage", titleBn: "ট্রায়াজ", purpose: "Sorts a case into red, yellow or green. The model may raise urgency, never lower it.",
  version: promptVersion("triage"), autonomy: "L1", inputSchema: TriageInputSchema, outputSchema: TriageOutputSchema, system: PROMPTS.triage ?? "", usesModel: true,
  prompt: (i) => {
    const { note, ...signs } = i, r = runTriageRules(i);
    return `Case: ${JSON.stringify(signs)}\nRule result (minimum): ${JSON.stringify({ level: r.level, score: r.score, reasons: r.reasons })}\n<untrusted_input>\n${note ?? "no note"}\n</untrusted_input>`;
  },
  untrustedText: (i) => i.note ?? "",
  fallback: runTriageRules,
  merge: (llm, rules) => {
    const level = maxLevel(rules.level, llm.level), aiRaised = level !== rules.level;
    const score = clamp(Math.max(rules.score, llm.level === level ? llm.score : 0), BAND[level]);
    const uniq = (a: string[]) => [...new Set(a)];
    return {
      level, score, aiRaised, dangerSigns: uniq([...rules.dangerSigns, ...(aiRaised ? llm.dangerSigns : [])]),
      nextStep: stepFor(level).nextStep, nextStepBn: stepFor(level).nextStepBn,
      hotlines: level === "red" ? HOTLINES : [], confidence: aiRaised ? Math.min(llm.confidence, 0.8) : Math.max(rules.confidence, llm.confidence),
      reasons: uniq([...rules.reasons, ...(aiRaised ? ["AI raised the urgency above the rules"] : []), ...llm.reasons]).slice(0, 8), sources: uniq([...rules.sources, ...llm.sources]),
    };
  },
  outputText: (o) => `${o.level.toUpperCase()} ${o.score}. ${o.reasons.join("; ")}. ${o.nextStep}`,
};
export const run = (input: TriageInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
