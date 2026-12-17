"use client";
import { useMemo, useState } from "react";
import { FlaskConical, Play, RefreshCw } from "lucide-react";
import { Tag } from "@/components/evidence/bits";
import { Button } from "@/components/ui/button";
import { callAgent } from "@/lib/agent-client";
import { useStore } from "@/lib/store";
import { AGENT_NAMES, type AgentName, type AgentRun } from "@/types/agents";
import { SAMPLES } from "./samples";
import { RunTrace } from "./trace";

const field = "h-11 w-full rounded-md border bg-card px-3 text-sm";

export function RunConsole({ serverRuns }: { serverRuns: AgentRun[] }) {
  const local = useStore((s) => s.runs), [remote, setRemote] = useState(serverRuns);
  const [agent, setAgent] = useState<AgentName>("triage"), [rules, setRules] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [last, setLast] = useState<string | null>(null);
  const [fa, setFa] = useState("all"), [fo, setFo] = useState("all"), [limit, setLimit] = useState(15);
  const all = useMemo(() => [...new Map([...remote, ...local].map((r) => [r.id, r])).values()].sort((a, b) => b.at.localeCompare(a.at)), [remote, local]);
  const rows = all.filter((r) => (fa === "all" || r.agent === fa) && (fo === "all" || r.origin === fo || (fo === "fallback" && r.fallback) || (fo === "blocked" && r.decision === "blocked")));
  async function refresh() {
    try { const j = await (await fetch("/api/runs")).json(); if (j.ok) setRemote(j.data.runs); else setNote(j.error); } catch { setNote("Could not load server runs. Runs from this browser are still shown."); }
  }
  async function run() {
    setBusy(true); setNote("");
    const r = await callAgent(agent, SAMPLES[agent].input as never, { knownNames: ["Salma Begum", "সালমা"], forceFallback: rules });
    if (r.ok) { setLast(r.result.run.id); setNote(`${agent} finished in ${r.result.run.latencyMs} ms${r.result.run.fallback ? `, answered by rules (${r.result.run.fallbackReason})` : ""}. Its trace is open below.`); }
    else if (r.blocked) { setLast(r.run.id); setNote(`Guardian blocked this input: ${r.guardian.reasons.join("; ")}`); }
    else setNote(r.error);
    setFa("all"); setFo("all"); setBusy(false);
  }
  return (
    <div className="space-y-5">
      <form className="grid items-end gap-3 rounded-lg border bg-card p-4 md:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto]" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <label className="text-sm font-medium">Agent<select className={`${field} mt-1`} value={agent} onChange={(e) => setAgent(e.target.value as AgentName)}>{AGENT_NAMES.map((a) => <option key={a}>{a}</option>)}</select></label>
        <div className="min-w-0 text-sm"><p className="font-medium">Sample input (synthetic)</p><p className="mt-1 break-words text-muted-foreground">{SAMPLES[agent].label}</p><label className="mt-1 flex min-h-11 items-center gap-2"><input type="checkbox" className="size-4 accent-teal-700" checked={rules} onChange={(e) => setRules(e.target.checked)} />Use rules only, no model call</label></div>
        <Button type="submit" className="min-h-11 px-4" disabled={busy}><Play />{busy ? "Running..." : "Run agent"}</Button>
      </form>
      <p role="status" className="text-sm empty:hidden">{note}</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">Agent<select className={`${field} mt-1`} value={fa} onChange={(e) => setFa(e.target.value)}><option value="all">All agents</option>{AGENT_NAMES.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label className="text-sm">Show<select className={`${field} mt-1`} value={fo} onChange={(e) => setFo(e.target.value)}><option value="all">All runs</option><option value="live">Live</option><option value="simulation">Simulated</option><option value="seed">Synthetic history</option><option value="fallback">Fallback only</option><option value="blocked">Blocked only</option></select></label>
        <Button variant="outline" className="min-h-11" onClick={refresh}><RefreshCw />Refresh</Button>
        <p className="text-sm text-muted-foreground tabular-nums">{rows.length} runs</p>
      </div>
      {rows.length ? <div className="divide-y overflow-hidden rounded-lg border">{rows.slice(0, limit).map((r) => <RunTrace key={r.id === last ? `${r.id}-open` : r.id} run={r} open={r.id === last} />)}</div> : <p className="rounded-lg border border-dashed p-6 text-center text-sm">No runs match. Choose another filter or run an agent.</p>}
      {rows.length > limit && <Button variant="outline" className="min-h-11" onClick={() => setLimit(limit + 20)}>Show more runs</Button>}
    </div>
  );
}

interface EvalData { ranAt: string; total: number; passed: number; byAgent: { agent: string; total: number; passed: number; passRate: number }[]; results: { agent: string; id: string; name: string; pass: boolean; detail: string; ms: number }[] }
export function EvalRunner({ initial }: { initial: EvalData | null }) {
  const [data, setData] = useState(initial), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function run() {
    setBusy(true); setErr("");
    try { const j = await (await fetch("/api/evals", { cache: "no-store" })).json(); if (!j.ok) throw new Error(j.error); setData(j.data); } catch (e) { setErr(e instanceof Error && e.message ? `The evals did not run: ${e.message}` : "The evals did not run. Try again."); }
    setBusy(false);
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><Button className="min-h-11 px-4" onClick={run} disabled={busy}><FlaskConical />{busy ? "Running..." : "Run evals"}</Button>{data && <p aria-live="polite" className="font-medium tabular-nums">{data.passed} of {data.total} cases pass on the rules</p>}</div>
      {err && <p role="alert" className="text-sm text-rose-800">{err}</p>}
      {data && <>
        <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">{data.byAgent.map((a) => <li key={a.agent} className="grid grid-cols-[5rem_1fr_5rem] items-center gap-3 text-sm"><span>{a.agent}</span><span aria-hidden className="h-2.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${a.passRate * 100}%` }} /></span><span className="text-right tabular-nums">{a.passed}/{a.total} pass</span></li>)}</ul>
        <details className="rounded-lg border bg-card"><summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-medium">Every case</summary><ul className="divide-y border-t">{data.results.map((r) => <li key={`${r.agent}-${r.id}`} className="grid gap-1 px-4 py-2 text-sm sm:grid-cols-[5rem_minmax(0,1fr)_auto]"><span className="font-medium">{r.agent}</span><span className="min-w-0 break-words">{r.name}<span className="block text-muted-foreground">{r.detail}</span></span><span><Tag tone={r.pass ? "teal" : "red"}>{r.pass ? "Pass" : "Fail"}</Tag></span></li>)}</ul></details>
      </>}
    </div>
  );
}
