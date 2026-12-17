"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlaskConical, RefreshCw, ShieldCheck } from "lucide-react";
import { Tag } from "@/components/evidence/bits";
import { DataTable, KpiTile, Panel, type Column } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { verifyChain } from "@/lib/audit";
import { fmtDateTime } from "@/lib/clock";
import { useStore } from "@/lib/store";
import type { AuditEvent } from "@/types";
import { AGENT_NAMES } from "@/types/agents";
import { field, useGuard } from "./use-guard";

interface Health { status: string; time: string; region: string; commit: string | null; db: { mode: string; note: string }; ai: { mode: string; model: string; keyPresent: boolean; liveRuns: number; fallbackRuns: number; errorRate: number }; latencyMs: number }
export function HealthPanel() {
  const [h, setH] = useState<Health | null>(null), [err, setErr] = useState(false), [ms, setMs] = useState(0);
  const load = useCallback(async () => {
    const t = performance.now();
    try { const j = await (await fetch("/api/health", { cache: "no-store" })).json(); setH(j.data); setErr(false); setMs(Math.round(performance.now() - t)); } catch { setErr(true); }
  }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  return (
    <Panel title="System health" desc="Read from /api/health on this server." action={<Button variant="outline" className="min-h-11" onClick={load}><RefreshCw />Check again</Button>}>
      {err && <p role="alert" className="mb-3 text-sm text-rose-800">The server did not answer. The app keeps working from this device. Check your signal, then try again.</p>}
      {h ? <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Status" value={h.status === "ok" ? "Working" : h.status} tone="green" hint={`Round trip ${ms} ms`} /><KpiTile label="Database" value={h.db.mode} hint={h.db.note} />
        <KpiTile label="AI mode" value={h.ai.mode} hint={h.ai.keyPresent ? h.ai.model : "No model key, rules answer"} /><KpiTile label="Error rate" value={`${(h.ai.errorRate * 100).toFixed(1)}%`} hint={`${h.ai.liveRuns} runs on this server, ${h.ai.fallbackRuns} by rules`} />
        <KpiTile label="Region" value={h.region} hint="Target: sin1, Singapore" /><KpiTile label="Build" value={h.commit ?? "local"} hint={`Checked ${fmtDateTime(h.time)}`} />
      </div> : !err && <p className="text-sm text-muted-foreground">Checking the server...</p>}
    </Panel>
  );
}

const SEV = { info: "muted", warn: "amber", critical: "red" } as const;
export function AuditLog() {
  const local = useStore((s) => s.audit), log = useStore((s) => s.log), [server, setServer] = useState<AuditEvent[] | null>(null), [src, setSrc] = useState<"device" | "server">("device");
  const [action, setAction] = useState("all"), [sev, setSev] = useState("all"), [actor, setActor] = useState("all"), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const chain = src === "server" && server ? server : local;
  const uniq = (f: (e: AuditEvent) => string) => [...new Set(chain.map(f))].sort();
  const rows = useMemo(() => chain.filter((e) => (action === "all" || e.action === action) && (sev === "all" || e.severity === sev) && (actor === "all" || e.actor === actor)).slice().reverse(), [chain, action, sev, actor]);
  const cols = useMemo<Column<AuditEvent>[]>(() => [
    { key: "seq", label: "No.", value: (e) => e.seq }, { key: "at", label: "Time", value: (e) => e.at, render: (e) => <span className="whitespace-nowrap">{fmtDateTime(e.at)}</span> }, { key: "actor", label: "Actor", value: (e) => e.actor },
    { key: "action", label: "Action", value: (e) => e.action }, { key: "detail", label: "Detail", value: (e) => e.detail, className: "min-w-52" }, { key: "sev", label: "Severity", value: (e) => e.severity, render: (e) => <Tag tone={SEV[e.severity]}>{e.severity}</Tag> }, { key: "hash", label: "Hash", value: (e) => e.hash, render: (e) => <code className="text-xs">{e.hash.slice(0, 10)}</code> },
  ], []);
  async function pick(v: "device" | "server") {
    setMsg(null); setAction("all"); setActor("all"); setSev("all");
    if (v === "server") { try { const j = await (await fetch("/api/runs", { cache: "no-store" })).json(); if (!j.ok) throw new Error(); setServer(j.data.audit); } catch { setMsg({ ok: false, text: "The server log could not be loaded. Showing this device." }); return; } }
    setSrc(v);
  }
  const verify = () => { const r = verifyChain(chain); setMsg({ ok: r.valid, text: r.valid ? `Chain is intact: ${r.checked} events checked.` : `Chain breaks at event ${r.brokenAt}.` }); if (src === "device") log("audit.verified", "audit", r.valid ? `${r.checked} events intact` : `Broken at ${r.brokenAt}`, r.valid ? "info" : "critical"); };
  const tamper = () => { const i = Math.floor(chain.length / 2), r = verifyChain(chain.map((e, j) => (j === i ? { ...e, detail: "Changed by an attacker" } : e))); setMsg({ ok: false, text: `Simulated: event ${chain[i].seq} was changed in a copy, and the check failed at event ${r.brokenAt}. Nothing was saved. The real log is ${verifyChain(chain).valid ? "still intact" : "broken too"}.` }); };
  const pickBox = (label: string, v: string, set: (v: string) => void, opts: string[]) => <label className="min-w-0 text-sm">{label}<select className={`${field} mt-1 block w-full`} value={v} onChange={(e) => set(e.target.value)}><option value="all">All</option>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>;
  return (
    <Panel title="Audit log" desc="Each event carries the hash of the one before it, so a change or deletion breaks the chain." action={<div className="flex flex-wrap gap-2"><Button className="min-h-11" onClick={verify}><ShieldCheck />Verify chain</Button><Button variant="outline" className="min-h-11" onClick={tamper}><FlaskConical />Simulate tampering</Button></div>}>
      {msg && <p role="status" className={`mb-4 rounded-md border p-3 text-sm ${msg.ok ? "border-teal-300 bg-accent text-accent-foreground" : "border-rose-300 bg-rose-100 text-rose-900"}`}>{msg.text}</p>}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="min-w-0 text-sm">Log<select className={`${field} mt-1 block w-full`} value={src} onChange={(e) => void pick(e.target.value as "device" | "server")}><option value="device">This device</option><option value="server">Server, last 100</option></select></label>
        {pickBox("Action", action, setAction, uniq((e) => e.action))}{pickBox("Severity", sev, setSev, ["info", "warn", "critical"])}{pickBox("Actor", actor, setActor, uniq((e) => e.actor))}
      </div>
      <DataTable rows={rows} columns={cols} rowKey={(e) => e.id} caption="Audit events" csvName="jotno-audit-log.csv" />
    </Panel>
  );
}

const FLAG: Record<string, [string, string]> = {
  autopilot: ["Autopilot", "The simulated flood day"], voice_input: ["Voice input", "Bangla speech to text on the visit form"], daily_brief: ["Daily brief", "Morning summary from the scheduled job"],
  live_model: ["Live model", "Off means every agent answers with rules"], red_team_box: ["Red-team box", "Public attack test"], dhis2_export: ["DHIS2-style export", "CSV on the reports page"],
};
export function Flags() {
  const guard = useGuard(), flags = useStore((s) => s.flags), enabled = useStore((s) => s.agentEnabled), patch = useStore((s) => s.patch), log = useStore((s) => s.log);
  const set = (k: string, v: boolean) => guard("flags.write", () => { patch({ flags: { ...flags, [k]: v } }); log("flag.changed", "feature_flag", `${k}: ${v ? "on" : "off"}`, "warn"); });
  const kill = (a: (typeof AGENT_NAMES)[number], v: boolean) => guard("flags.write", () => { patch({ agentEnabled: { ...enabled, [a]: v } }); log(v ? "agent.enabled" : "agent.killed", a, v ? "Switched on" : "Kill switch used", v ? "info" : "critical"); });
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Feature flags" desc="Saved in this browser and audited."><ul className="divide-y">{Object.entries(flags).map(([k, v]) => <li key={k} className="flex min-h-14 items-center justify-between gap-3 py-2"><div><p className="font-medium">{FLAG[k]?.[0] ?? k}</p><p className="text-sm text-muted-foreground">{FLAG[k]?.[1] ?? "Custom flag"}</p></div><span className="flex items-center gap-2 text-sm"><Switch aria-label={FLAG[k]?.[0] ?? k} checked={v} onCheckedChange={(x) => set(k, x)} />{v ? "On" : "Off"}</span></li>)}</ul></Panel>
      <Panel title="Agent kill switches" desc="Stops one agent without touching the rest."><ul className="divide-y">{AGENT_NAMES.map((a) => <li key={a} className="flex min-h-12 items-center justify-between gap-3"><span className="font-medium">{a}</span><span className="flex items-center gap-2 text-sm"><Switch aria-label={`${a} kill switch`} checked={enabled[a]} onCheckedChange={(v) => kill(a, v)} />{enabled[a] ? "On" : "Off"}</span></li>)}</ul></Panel>
    </div>
  );
}
