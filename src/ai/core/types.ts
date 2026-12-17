import type { z } from "zod";
import type { AgentIO, AgentName, Autonomy } from "@/types/agents";

export interface AgentCtx {
  tenantId: string; role: string; actor: string;
  /** skip the model and use the rules */
  forceFallback?: boolean;
  /** names to tokenise before the model call */
  knownNames?: string[];
  origin?: "live" | "simulation";
}
export interface AgentDef<N extends AgentName> {
  name: N; title: string; titleBn: string; purpose: string; version: string; autonomy: Autonomy;
  inputSchema: z.ZodType<AgentIO[N][0], unknown>; outputSchema: z.ZodType<AgentIO[N][1], unknown>;
  /** full system prompt text (from src/ai/prompts/<name>.md) */
  system: string;
  /** user prompt; wrap untrusted text in <untrusted_input> tags */
  prompt: (input: AgentIO[N][0]) => string;
  /** the free text Guardian pre-screens; empty string = structured input only */
  untrustedText: (input: AgentIO[N][0]) => string;
  fallback: (input: AgentIO[N][0]) => AgentIO[N][1];
  /** combine the model output with the rules, e.g. Triage may only raise urgency */
  merge?: (llm: AgentIO[N][1], rules: AgentIO[N][1], input: AgentIO[N][0]) => AgentIO[N][1];
  /** text that Guardian post-screens */
  outputText: (o: AgentIO[N][1]) => string;
  /** false = deterministic agent that never calls the model */
  usesModel: boolean;
}
