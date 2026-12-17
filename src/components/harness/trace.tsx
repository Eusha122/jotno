import { Tag } from "@/components/evidence/bits";
import { fmtDateTime } from "@/lib/clock";
import type { AgentRun } from "@/types/agents";

export const ORIGIN: Record<AgentRun["origin"], string> = { live: "Live", seed: "Synthetic history", simulation: "Simulated" };
const STATUS = { ok: ["OK", "teal"], warn: ["Fallback or warning", "amber"], block: ["Blocked", "red"] } as const;
const DECISION: Record<AgentRun["decision"], string> = { pending: "Waiting for a person", approved: "Approved by a person", edited: "Edited by a person", rejected: "Rejected by a person", auto: "Automatic, logged", blocked: "Blocked by Guardian" };

/** One run as a closed <details>, so the whole trace is in the HTML. */
export function RunTrace({ run: r, open }: { run: AgentRun; open?: boolean }) {
  return (
    <details open={open} className="group min-w-0 bg-card">
      <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm hover:bg-muted/60">
        <span className="w-20 font-semibold">{r.agent}</span><span className="text-muted-foreground tabular-nums">{fmtDateTime(r.at)}</span>
        <Tag tone={r.origin === "live" ? "teal" : "muted"}>{ORIGIN[r.origin]}</Tag>{r.fallback && <Tag tone="amber">Fallback</Tag>}{r.decision === "blocked" && <Tag tone="red">Blocked</Tag>}
        <span className="ml-auto tabular-nums">{r.latencyMs} ms</span>
      </summary>
      <div className="space-y-3 border-t px-4 py-3 text-sm">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          {([["Model", r.model], ["Prompt version", r.promptVersion], ["Tokens", `${r.tokensIn} in, ${r.tokensOut} out`], ["Cost (estimate)", `$${r.costUsd.toFixed(6)}`], ["Confidence", `${Math.round(r.confidence * 100)}%`], ["Decision", DECISION[r.decision]], ["Fallback reason", r.fallbackReason ?? "none"], ["Input hash", r.inputHash]] as const).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
        </dl>
        <p className="break-words"><span className="font-medium">Redacted input: </span>{r.redactedInput}</p>
        <p className="break-words"><span className="font-medium">Output: </span>{r.output}</p>
        <ol className="divide-y rounded-md border">{r.steps.map((s, i) => <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-2 px-3 py-2"><span className="text-muted-foreground tabular-nums">{i + 1}</span><span className="min-w-0 break-words"><span className="font-medium">{s.step}</span><span className="block text-muted-foreground">{s.detail}</span></span><span className="flex flex-col items-end gap-1"><Tag tone={STATUS[s.status][1]}>{STATUS[s.status][0]}</Tag><span className="text-xs text-muted-foreground tabular-nums">{s.ms} ms</span></span></li>)}</ol>
      </div>
    </details>
  );
}
