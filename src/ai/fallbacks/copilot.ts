import type { CopilotInput, CopilotOutput } from "@/types/agents";
import { searchLocal } from "@/data/kb";
export function copilotFallback(i: CopilotInput): CopilotOutput {
  const hit = searchLocal(i.message, 1)[0]?.chunk;
  return { reply: hit ? (i.lang === "bn" ? hit.textBn : hit.text) : "I can help with visits, triage, care dates, referrals and stock.", intent: hit ? "protocol" : "help", plan: [], toolCalls: [], actions: [{ label: "Open visits", href: "/app/visits" }], citations: hit ? [{ chunkId: hit.id, title: hit.docTitle, quote: hit.heading }] : [], confidence: 0.7, reasons: ["Keyword match"], sources: hit ? [hit.source] : [] };
}
