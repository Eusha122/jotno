import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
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

/** Validates the input with the agent's own schema, then runs the full pipeline. */
export function runByName<N extends AgentName>(name: N, input: unknown, ctx: AgentCtx, repo?: Repo): Promise<AgentResult<AgentIO[N][1]>> {
  return runAgent(DEFS[name] as AgentDef<N>, input, ctx, repo);
}
