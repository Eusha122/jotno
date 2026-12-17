import { runAgent } from "@/ai/core/run";
import type { AgentCtx, AgentDef } from "@/ai/core/types";
import { stockFallback } from "@/ai/fallbacks/operations";
import { PROMPTS, promptVersion } from "@/data/assets";
import type { Repo } from "@/lib/data/repo";
import { StockInputSchema, StockOutputSchema, type StockInput } from "@/types/agents";

export const def: AgentDef<"stock"> = {
  name: "stock", title: "Stock", titleBn: "মজুদ", purpose: "Estimates days of supply left and reorder quantities. Deterministic: no model call.",
  version: promptVersion("stock"), autonomy: "L2", inputSchema: StockInputSchema, outputSchema: StockOutputSchema, system: PROMPTS.stock ?? "", usesModel: false,
  prompt: (i) => JSON.stringify(i), untrustedText: () => "", fallback: stockFallback,
  outputText: (o) => `${o.summaryEn} ${o.reasons.join("; ")}`,
};
export const run = (input: StockInput, ctx: AgentCtx, repo?: Repo) => runAgent(def, input, ctx, repo);
