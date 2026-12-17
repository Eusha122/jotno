"use client";
import { useEffect, useState } from "react";
import { Download, Play, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DOMAINS, type AuditReport, type Severity } from "@/app/audit/types";
import { downloadFile } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/clock";
import { useStore } from "@/lib/store";
import { Tag, type TagTone } from "./bits";

const KEY = "jotno-audit-history";
const SEV: Record<Severity, [string, TagTone]> = { high: ["High", "red"], medium: ["Medium", "amber"], low: ["Low", "muted"], pass: ["Pass", "teal"] };
const ORDER: Severity[] = ["high", "medium", "low", "pass"];
const band = (n: number) => (n >= 85 ? "Good" : n >= 65 ? "Needs work" : "Weak");

export function AuditRunner({ initial }: { initial: AuditReport }) {
  const [report, setReport] = useState(initial), [history, setHistory] = useState<AuditReport[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const log = useStore((s) => s.log);
  useEffect(() => { try { const h = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(h)) setHistory(h); } catch { /* unreadable history is ignored */ } }, []);
  const save = (h: AuditReport[]) => { setHistory(h); try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* storage full: the report still shows */ } };
  async function run() {
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/audit/run", { method: "POST", signal: AbortSignal.timeout(20_000) }), j = await r.json();
      if (!j.ok) throw new Error(j.error);
      setReport(j.data); save([j.data, ...history].slice(0, 10)); log("audit.run", "audit", `Score ${j.data.score}`); toast.success(`Audit finished: ${j.data.score} out of 100`);
    } catch (e) { setError(e instanceof Error && e.message.startsWith("Too many") ? e.message : "The audit did not finish. Check your connection and run it again."); }
    setBusy(false);
  }
  const count = (s: Severity) => report.findings.filter((f) => f.severity === s).length;
  return (
    <div className="min-w-0 space-y-8">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button className="min-h-11 px-4" onClick={run} disabled={busy}><Play />{busy ? "Running checks..." : "Run global audit"}</Button>
        <Button variant="outline" className="min-h-11" onClick={() => downloadFile(`jotno-${report.id}.json`, JSON.stringify(report, null, 2), "application/json")}><Download />Export JSON</Button>
        <Button variant="outline" className="min-h-11" onClick={() => window.print()}><Printer />Print or save as PDF</Button>
      </div>
      {error && <p role="alert" className="rounded-md border border-rose-300 bg-rose-100 p-3 text-sm text-rose-900">{error}</p>}
      <div aria-live="polite" className="grid gap-6 rounded-lg border bg-card p-5 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <div>
          <p className="text-sm text-muted-foreground">Overall score</p>
          <p className="text-5xl font-bold tabular-nums">{report.score}<span className="text-lg font-normal text-muted-foreground"> / 100</span></p>
          <p className="mt-1 font-medium">{band(report.score)}</p>
          <p className="mt-3 text-sm text-muted-foreground">{report.scope === "full" ? "Full audit" : "First report, made when this page loaded. Run the audit to add the header and browser file checks."}</p>
          <p className="text-sm text-muted-foreground">{fmtDateTime(report.at)} Dhaka, {report.ms} ms</p>
          <p className="mt-3 text-sm">{count("high")} high, {count("medium")} medium, {count("low")} low, {count("pass")} pass</p>
        </div>
        <ul className="space-y-2.5">{report.domains.map((d) => (
          <li key={d.name} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 text-sm"><span>{d.name}</span><span aria-hidden className="h-2.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${d.score}%` }} /></span><span className="text-right font-medium tabular-nums">{d.score}</span></li>
        ))}</ul>
      </div>
      <div id="findings" className="scroll-mt-20 space-y-6">
        <h2 className="text-xl font-semibold">Findings</h2>
        {DOMAINS.map((d) => { const rows = report.findings.filter((f) => f.domain === d).sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity)); return rows.length > 0 && (
          <div key={d}><h3 className="mb-2 font-semibold">{d}</h3>
            <ul className="divide-y rounded-lg border bg-card">{rows.map((f) => (
              <li key={f.id} className="grid gap-2 p-4 text-sm break-inside-avoid md:grid-cols-[6rem_minmax(0,1fr)_minmax(0,18rem)] md:gap-4">
                <div><Tag tone={SEV[f.severity][1]}>{SEV[f.severity][0]}</Tag></div>
                <div className="min-w-0"><p className="font-medium">{f.title}</p><p className="mt-1 break-words text-muted-foreground"><span className="sr-only">Evidence: </span>{f.evidence}</p></div>
                <div className="min-w-0"><p><span className="font-medium">Fix: </span>{f.remediation}</p><p className="mt-1 text-muted-foreground">Owner: {f.owner}</p></div>
              </li>))}</ul></div>); })}
      </div>
      <div id="history" className="scroll-mt-20 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">History on this device</h2>{history.length > 0 && <Button variant="ghost" className="min-h-11" onClick={() => save([])}><Trash2 />Clear history</Button>}</div>
        {history.length ? <ul className="mt-2 divide-y rounded-lg border bg-card">{history.map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"><span>{fmtDateTime(h.at)}</span><span className="tabular-nums">{h.score} / 100, {h.findings.filter((f) => f.severity !== "pass").length} open</span><Button variant="outline" className="min-h-11" onClick={() => setReport(h)}>View</Button></li>)}</ul>
          : <p className="mt-1 text-sm text-muted-foreground">No audits yet. The last ten you run are kept in this browser.</p>}
      </div>
    </div>
  );
}
