import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { scribeFallback } from "@/ai/fallbacks/scribe";
import { PROMPTS, promptVersion } from "@/data/assets";
import type { Repo } from "@/lib/data/repo";
import { SYMPTOMS, type Vitals } from "@/types";
import { ScribeInputSchema, ScribeOutputSchema, type ScribeInput } from "@/types/agents";

export const def: AgentDef<"scribe"> = {
  name: "scribe", title: "Scribe", titleBn: "নোট লেখক", purpose: "Turns a Bangla, Banglish or English note into visit fields and vitals.",
  version: promptVersion("scribe"), autonomy: "L1", inputSchema: ScribeInputSchema, outputSchema: ScribeOutputSchema, system: PROMPTS.scribe ?? "", usesModel: true,
  prompt: (i) => `Allowed symptom codes: ${SYMPTOMS.join(", ")}\nStructure this visit note.\n<untrusted_input>\n${i.note}\n</untrusted_input>`,
  untrustedText: (i) => i.note,
  fallback: scribeFallback,
  merge: (llm, rules) => {
    // Digits that the regex read are exact, so they win over the model.
    const vitals: Vitals = { ...llm.vitals };
    for (const [k, v] of Object.entries(rules.vitals)) if (v != null) vitals[k as keyof Vitals] = v;
    const exact = new Set(["bp", "rr", "muac", "temp", "weight", "duration", "age"]);
    const fields = new Map(rules.fields.map((f) => [f.key, f]));
    for (const f of llm.fields) {
      const old = fields.get(f.key);
      if (!old || (!exact.has(f.key) && f.confidence > old.confidence)) fields.set(f.key, f);
    }
    // The rule rows already name these vitals and symptoms; drop the model's duplicates under other keys.
    const taken = new Set(rules.fields.map((f) => f.label.toLowerCase()));
    const ruleKeys = new Set(rules.fields.map((f) => f.key));
    const topics: [RegExp, string][] = [[/patient|name/i, "patient"], [/systolic|diastolic|pressure|\bbp\b/i, "bp"], [/resp|breath/i, "rr"], [/muac|arm/i, "muac"], [/temp/i, "temp"], [/weight/i, "weight"], [/duration|days/i, "duration"], [/\bage/i, "age"], [/visit|type/i, "type"]];
    const merged = [...fields.values()].filter((f) => {
      if (ruleKeys.has(f.key)) return true;
      if (taken.has(f.label.toLowerCase()) || /symptom/i.test(f.key + f.label) || /[a-z]_[a-z]/.test(f.value)) return false;
      const topic = topics.find(([re]) => re.test(`${f.key.replace(/([A-Z_])/g, " $1")} ${f.label}`))?.[1];
      return !topic || !ruleKeys.has(topic);
    });
    const low = merged.filter((f) => f.confidence < 0.75).map((f) => f.key);
    return {
      ...llm, vitals, fields: merged, ageMonths: rules.ageMonths ?? llm.ageMonths, patientName: llm.patientName ?? rules.patientName,
      symptoms: [...new Set([...rules.symptoms, ...llm.symptoms])], needsConfirm: [...new Set([...rules.needsConfirm, ...low])],
      warnings: [...new Set([...rules.warnings, ...llm.warnings])], confidence: Math.max(llm.confidence, rules.confidence),
      sources: [...new Set([...rules.sources, ...llm.sources])],
    };
  },
  outputText: (o) => `${o.summaryEn} ${o.summaryBn} ${o.warnings.join(" ")}`,
};
export const run = (input: ScribeInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
