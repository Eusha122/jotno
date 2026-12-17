import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { scribeFallback } from "@/ai/fallbacks/scribe";
import { households, members } from "@/data/seed";
import type { Repo } from "@/lib/data/repo";
import type { AgentIO, AgentName, AgentResult } from "@/types/agents";
import { def as care } from "./care";
import { def as copilot } from "./copilot";
import { def as guardian } from "./guardian";
import { def as planner } from "./planner";
import { def as referral } from "./referral";
import { def as reporter } from "./reporter";
import { def as scribe } from "./scribe";
import { def as stock } from "./stock";
import { def as triage } from "./triage";

const DEFS: { [N in AgentName]: AgentDef<N> } = { scribe, triage, referral, care, planner, stock, reporter, copilot, guardian };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const AGENTS: Record<AgentName, AgentDef<any>> = DEFS;

/** Names in the register are replaced with tokens before any model call, even when the caller forgets to list them. */
const REGISTER = [...new Set([...members.flatMap((m) => [m.name, m.nameBn]), ...households.flatMap((h) => [h.headName, h.headNameBn])])];
function namesFor(input: unknown, given: string[] = []) {
  const i = (input ?? {}) as Record<string, unknown>, text = [i.note, i.message].filter((x): x is string => typeof x === "string").join(" ");
  const spoken = text ? scribeFallback({ note: text }).patientName : null;
  return [...given, ...(spoken ? [spoken] : []), ...(typeof i.patientName === "string" ? [i.patientName] : []), ...REGISTER];
}

/** Validates the input with the agent's own schema, then runs the full pipeline. */
export function runByName<N extends AgentName>(name: N, input: unknown, ctx: AgentCtx, repo?: Repo): Promise<AgentResult<AgentIO[N][1]>> {
  return runAgent(DEFS[name] as AgentDef<N>, input, { ...ctx, knownNames: namesFor(input, ctx.knownNames) }, repo);
}
