/** Rules for every agent, safe to bundle for the browser. */
import { copilotFallback } from "@/ai/fallbacks/copilot";
import { guardianFallback } from "@/ai/fallbacks/guardian";
import { plannerFallback, referralFallback, reporterFallback, stockFallback } from "@/ai/fallbacks/operations";
import { scribeFallback } from "@/ai/fallbacks/scribe";
import { runCareRules } from "@/lib/clinical/schedule";
import { runTriageRules } from "@/lib/clinical/triage";
import type { AgentIO, AgentName } from "@/types/agents";
export const OFFLINE: { [N in AgentName]: (input: AgentIO[N][0]) => AgentIO[N][1] } = {
  scribe: scribeFallback, triage: runTriageRules, referral: referralFallback, care: runCareRules, planner: plannerFallback, stock: stockFallback, reporter: reporterFallback, copilot: copilotFallback, guardian: guardianFallback,
};
