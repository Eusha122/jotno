"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Check, Pencil, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Tag } from "@/components/evidence/bits";
import { SAMPLES } from "@/components/harness/samples";
import { ORIGIN } from "@/components/harness/trace";
import { EmptyState, KpiTile, Panel, Why } from "@/components/shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { callAgent } from "@/lib/agent-client";
import { fmtDateTime } from "@/lib/clock";
import { useStore } from "@/lib/store";
import { AGENT_NAMES, type AgentName, type AgentRun, type Autonomy } from "@/types/agents";
import { field, useGuard } from "./use-guard";

export interface AgentInfo { name: AgentName; title: string; purpose: string; version: string; usesModel: boolean }
const LEVELS: Record<Autonomy, string> = { L0: "Suggest only", L1: "Draft, a person approves", L2: "Act, with undo", L3: "Act, logged" };

export function Agents({ info, model }: { info: AgentInfo[]; model: string }) {
  const guard = useGuard(), enabled = useStore((s) => s.agentEnabled), autonomy = useStore((s) => s.autonomy), patch = useStore((s) => s.patch), log = useStore((s) => s.log);
  const setOn = (a: AgentName, on: boolean) => guard("agents.configure", () => { patch({ agentEnabled: { ...enabled, [a]: on } }); log(on ? "agent.enabled" : "agent.killed", a, on ? "Switched on" : "Kill switch used", on ? "info" : "critical"); toast.success(`${a} is ${on ? "on" : "off"}`); });
  const setLevel = (a: AgentName, l: Autonomy) => guard("agents.configure", () => { patch({ autonomy: { ...autonomy, [a]: l } }); log("agent.autonomy_changed", a, `${autonomy[a]} to ${l}`, "warn"); });
  return (
    <Panel title="AI agents" desc="Switching an agent off stops it at once in this browser. Red referrals always need a person, whatever level is set.">
      <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-4">{Object.entries(LEVELS).map(([l, d]) => <div key={l} className="rounded-md bg-muted px-3 py-2"><dt className="font-semibold">{l}</dt><dd className="text-muted-foreground">{d}</dd></div>)}</dl>
      <ul className="divide-y">{info.map((a) => (
        <li key={a.name} className="grid items-center gap-3 py-3 md:grid-cols-[minmax(0,1fr)_14rem_7rem]">
          <div className="min-w-0"><p className="font-medium">{a.title}{!enabled[a.name] && <span className="ml-2"><Tag tone="red">Off</Tag></span>}</p><p className="text-sm text-muted-foreground">{a.purpose}</p><p className="mt-1 text-xs text-muted-foreground">{a.usesModel ? `${model}, rules as backup` : "Rules only"}, prompt v{a.version}</p></div>
          <label className="text-sm"><span className="sr-only">Autonomy for {a.title}</span><select className={`${field} w-full`} value={autonomy[a.name]} onChange={(e) => setLevel(a.name, e.target.value as Autonomy)}>{Object.entries(LEVELS).map(([l, d]) => <option key={l} value={l}>{l}: {d}</option>)}</select></label>
          <div className="flex min-h-11 items-center gap-3 text-sm"><Switch aria-label={`${a.title} enabled`} checked={enabled[a.name]} onCheckedChange={(v) => setOn(a.name, v)} />{enabled[a.name] ? "On" : "Off"}</div>
        </li>))}</ul>
    </Panel>
  );
}

export function Workflows() {
  const guard = useGuard(), rules = useStore((s) => s.automations), runs = useStore((s) => s.automationRuns), patch = useStore((s) => s.patch), log = useStore((s) => s.log);
  const toggle = (id: string, on: boolean) => guard("automations.write", () => { patch({ automations: rules.map((r) => (r.id === id ? { ...r, enabled: on } : r)) }); log(on ? "automation.enabled" : "automation.disabled", "automation", id, "warn"); });
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Workflows" desc="Each rule runs once per event." action={<Link href="/app/automations" className={buttonVariants({ variant: "outline", className: "min-h-11" })}>Open rule builder</Link>}>
        <ul className="divide-y">{rules.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="font-medium">{r.name}</p><p className="text-sm break-words text-muted-foreground">{r.trigger}: {r.actions.join(", ").replaceAll("_", " ")}. {r.runs} runs</p></div><div className="flex min-h-11 items-center gap-2 text-sm"><Switch aria-label={`${r.name} enabled`} checked={r.enabled} onCheckedChange={(v) => toggle(r.id, v)} />{r.enabled ? "On" : "Off"}</div></li>)}</ul>
      </Panel>
      <Panel title="Run history"><ul className="max-h-[32rem] divide-y overflow-y-auto text-sm" tabIndex={0} aria-label="Workflow run history">{runs.slice(0, 40).map((r) => <li key={r.id} className="py-2"><p className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{rules.find((x) => x.id === r.automationId)?.name ?? r.automationId}</span><Tag tone={r.result === "executed" ? "teal" : "muted"}>{r.result}</Tag></p><p className="text-muted-foreground">{fmtDateTime(r.at)}. {r.detail}</p></li>)}</ul></Panel>
    </div>
  );
}

function ReviewItem({ run }: { run: AgentRun }) {
  const decide = useStore((s) => s.decideRun), guard = useGuard(), [edit, setEdit] = useState(false), [text, setText] = useState(run.output);
  const act = (d: AgentRun["decision"], note?: string) => guard("agents.configure", () => { decide(run.id, d, note); toast.success(`Saved: ${d}`); });
  const reasons = run.steps.map((s) => `${s.step}: ${s.detail}`);
  return (
    <li className="space-y-3 py-4">
      <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{run.agent}</span><Tag tone="teal">AI draft</Tag>{run.fallback && <Tag tone="amber">Fallback</Tag>}<Tag>{ORIGIN[run.origin]}</Tag><span className="text-sm text-muted-foreground">{fmtDateTime(run.at)}</span></p>
      <p className="text-sm break-words text-muted-foreground">Input (redacted): {run.redactedInput}</p>
      {edit ? <Textarea aria-label={`Edit the ${run.agent} draft`} value={text} onChange={(e) => setText(e.target.value)} rows={4} /> : <p className="break-words">{run.output}</p>}
      <Why confidence={run.confidence} reasons={reasons} sources={[`${run.model}, prompt ${run.promptVersion}`]} />
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" onClick={() => (edit ? act("edited", `Preferred wording: ${text.slice(0, 160)}`) : act("approved"))}><Check />{edit ? "Save edit and approve" : "Approve"}</Button>
        <Button variant="outline" className="min-h-11" onClick={() => setEdit(!edit)}><Pencil />{edit ? "Cancel edit" : "Edit"}</Button>
        <Button variant="ghost" className="min-h-11" onClick={() => act("rejected")}><X />Reject</Button>
      </div>
    </li>
  );
}
export function Reviews() {
  const runs = useStore((s) => s.runs), pending = useMemo(() => runs.filter((r) => r.decision === "pending"), [runs]), [busy, setBusy] = useState(false);
  const recent = runs.filter((r) => ["approved", "edited", "rejected"].includes(r.decision)).slice(0, 6);
  async function load() {
    setBusy(true);
    const out = await Promise.all((["scribe", "triage", "reporter"] as const).map((a) => callAgent(a, SAMPLES[a].input as never, { forceFallback: true })));
    const n = out.filter((r) => r.ok).length; if (n) toast.success(`${n} sample drafts are ready to review`); else toast.error("No sample could be made. Check that the agents are switched on.");
    setBusy(false);
  }
  const btn = <Button variant="outline" className="min-h-11" disabled={busy} onClick={load}><Sparkles />{busy ? "Preparing..." : "Load sample reviews"}</Button>;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Panel title={`Waiting for a person (${pending.length})`} desc="Drafts stay here until someone decides. Edits become examples for the agent." action={pending.length ? btn : undefined}>
        {pending.length ? <ul className="divide-y">{pending.slice(0, 12).map((r) => <ReviewItem key={r.id} run={r} />)}</ul> : <EmptyState title="Nothing is waiting" body="Load three synthetic drafts to try the review steps." action={btn} />}
      </Panel>
      <Panel title="Recent decisions"><ul className="divide-y text-sm">{recent.map((r) => <li key={r.id} className="py-2"><p className="flex justify-between gap-2"><span className="font-medium">{r.agent}</span><Tag tone={r.decision === "rejected" ? "red" : "teal"}>{r.decision}</Tag></p><p className="break-words text-muted-foreground">{r.output}</p></li>)}</ul></Panel>
    </div>
  );
}

export function Cost() {
  const runs = useStore((s) => s.runs), [src, setSrc] = useState<"all" | "live" | "seed">("all");
  const rows = useMemo(() => runs.filter((r) => src === "all" || (src === "seed") === (r.origin === "seed")), [runs, src]);
  const by = useMemo(() => AGENT_NAMES.map((agent) => { const a = rows.filter((r) => r.agent === agent); return { agent, runs: a.length, tokens: a.reduce((n, r) => n + r.tokensIn + r.tokensOut, 0), cost: a.reduce((n, r) => n + r.costUsd, 0) }; }), [rows]);
  const tokens = by.reduce((n, b) => n + b.tokens, 0), cost = by.reduce((n, b) => n + b.cost, 0), fb = rows.filter((r) => r.fallback).length, top = [...by].sort((a, b) => b.tokens - a.tokens)[0];
  return (
    <div className="space-y-5">
      <label className="inline-block text-sm">Runs to count<select className={`${field} mt-1 block`} value={src} onChange={(e) => setSrc(e.target.value as typeof src)}><option value="all">All runs</option><option value="live">Live and simulated</option><option value="seed">Synthetic history</option></select></label>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><KpiTile label="Runs" value={rows.length} hint={`${rows.filter((r) => r.origin !== "seed").length} live or simulated`} /><KpiTile label="Tokens" value={tokens.toLocaleString("en-US")} /><KpiTile label="Cost (Estimate)" value={`$${cost.toFixed(4)}`} hint="Assumed list price, check before budgeting" /><KpiTile label="Answered by rules" value={rows.length ? `${Math.round((fb / rows.length) * 100)}%` : "0%"} hint="No token cost" /></div>
      <Panel title="Tokens by agent" desc={tokens ? `${top.agent} uses the most: ${top.tokens.toLocaleString("en-US")} of ${tokens.toLocaleString("en-US")} tokens.` : "These runs used rules only, so no tokens were spent."}>
        <div className="h-80 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={by} layout="vertical" margin={{ left: 8, right: 48 }}><CartesianGrid horizontal={false} stroke="var(--border)" /><XAxis type="number" tick={{ fontSize: 12 }} /><YAxis type="category" dataKey="agent" width={72} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="tokens" name="Tokens" fill="var(--chart-1)" radius={[0, 4, 4, 0]} isAnimationActive={false}><LabelList dataKey="tokens" position="right" fontSize={12} /></Bar></BarChart></ResponsiveContainer></div>
        <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Usage by agent</caption><thead className="text-left"><tr>{["Agent", "Runs", "Tokens", "Cost (Estimate)"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead><tbody>{by.map((b) => <tr key={b.agent} className="border-t tabular-nums"><th scope="row" className="py-2 pr-4 text-left font-normal">{b.agent}</th><td>{b.runs}</td><td>{b.tokens.toLocaleString("en-US")}</td><td>${b.cost.toFixed(5)}</td></tr>)}</tbody></table></div>
      </Panel>
    </div>
  );
}
