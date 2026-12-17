import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { referralFallback } from "@/ai/fallbacks/operations";
import { PROMPTS, promptVersion } from "@/data/assets";
import type { Repo } from "@/lib/data/repo";
import { ReferralInputSchema, ReferralOutputSchema, type ReferralInput } from "@/types/agents";

export const def: AgentDef<"referral"> = {
  name: "referral", title: "Referral", titleBn: "রেফারেল", purpose: "Chooses an open facility with a free bed and drafts the slip and transport.",
  version: promptVersion("referral"), autonomy: "L1", inputSchema: ReferralInputSchema, outputSchema: ReferralOutputSchema, system: PROMPTS.referral ?? "", usesModel: true,
  prompt: (i) => `Draft the referral.\n<untrusted_input>\n${JSON.stringify(i)}\n</untrusted_input>\nRule suggestion: ${JSON.stringify(referralFallback(i))}`,
  untrustedText: (i) => `${i.patientName}. ${i.village}. ${i.dangerSigns.join("; ")}`,
  fallback: referralFallback,
  merge: (llm, rules, i) => {
    const f = i.facilities.find((x) => x.id === llm.facilityId);
    const fits = f && f.open && f.bedsFree > 0 && (!(i.obstetric && i.level === "red") || f.emergencyObstetric);
    // A different, closed or full facility falls back to the rule choice, with the rule slip.
    if (!fits || llm.facilityId !== rules.facilityId) return { ...rules, reasons: [...rules.reasons, "The model suggested another facility; the safety rules kept this one"] };
    const complete = /999/.test(llm.slipEn) && /16263/.test(llm.slipEn);
    return {
      ...rules, slipEn: complete ? llm.slipEn : rules.slipEn, slipBn: complete && llm.slipBn.length > 20 ? llm.slipBn : rules.slipBn,
      confidence: Math.max(rules.confidence, llm.confidence), reasons: [...new Set([...rules.reasons, ...llm.reasons])].slice(0, 6), sources: [...new Set([...rules.sources, ...llm.sources])],
    };
  },
  outputText: (o) => `${o.facilityName} by ${o.transport}, ${o.etaMin} min. ${o.slipEn}`,
};
export const run = (input: ReferralInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
