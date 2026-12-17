"use client";
import { useMemo, useState, type ReactNode } from "react";
import { Check, ChevronDown, Download, Pencil, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Level } from "@/types";
import type { AgentRun } from "@/types/agents";

export function Panel({ title, desc, action, children, className, id }: { title?: ReactNode; desc?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("min-w-0 scroll-mt-20 rounded-lg border bg-card p-4 sm:p-5", className)}>
      {(title || action) && <div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div className="min-w-0">{title && <h2 className="text-base font-semibold">{title}</h2>}{desc && <p className="text-sm text-muted-foreground">{desc}</p>}</div>{action}</div>}
      {children}
    </section>
  );
}

export function KpiTile({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: string; tone?: "default" | "red" | "yellow" | "green" }) {
  return (
    <div className="min-w-0 rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", tone === "red" && "text-triage-red", tone === "yellow" && "text-amber-700", tone === "green" && "text-primary")}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const LV: Record<Level, [string, string, string]> = {
  red: ["Red", "লাল", "bg-rose-100 text-rose-900 border-rose-300"], yellow: ["Yellow", "হলুদ", "bg-amber-100 text-amber-950 border-amber-300"], green: ["Green", "সবুজ", "bg-emerald-100 text-emerald-950 border-emerald-300"],
};
/** Always text plus colour, never colour alone. */
export function RiskBadge({ level, score, className }: { level: Level; score?: number; className?: string }) {
  const t = useT(), [en, bn, c] = LV[level];
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap", c, className)}><span aria-hidden className={cn("size-2 rounded-full", level === "red" ? "bg-triage-red" : level === "yellow" ? "bg-triage-yellow" : "bg-triage-green")} />{t(en, bn)}{score !== undefined && <span className="tabular-nums">{score}</span>}</span>;
}

export function Pill({ children, tone = "muted", title }: { children: ReactNode; tone?: "muted" | "teal" | "amber" | "red"; title?: string }) {
  return <span title={title} className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", tone === "muted" && "bg-muted text-foreground", tone === "teal" && "border-teal-300 bg-accent text-accent-foreground", tone === "amber" && "border-amber-300 bg-amber-100 text-amber-950", tone === "red" && "border-rose-300 bg-rose-100 text-rose-900")}>{children}</span>;
}
export const SimulatedPill = () => <Pill tone="amber">Simulated</Pill>;

/** Reasons, confidence and sources for any AI output. */
export function Why({ confidence, reasons, sources, defaultOpen = false }: { confidence: number; reasons: string[]; sources: string[]; defaultOpen?: boolean }) {
  const t = useT();
  return (
    <details open={defaultOpen} className="group rounded-md border bg-muted/50 text-sm">
      <summary className="flex min-h-10 cursor-pointer items-center justify-between gap-2 px-3 font-medium"><span>{t("Why?", "কেন?")} <span className="font-normal text-muted-foreground">{t("confidence", "নিশ্চয়তা")} {Math.round(confidence * 100)}%</span></span><ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
      <div className="space-y-2 border-t px-3 py-2">
        <ul className="list-disc space-y-1 pl-5">{reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
        <p className="text-xs text-muted-foreground">{t("Sources", "উৎস")}: {sources.join("; ") || "none"}</p>
      </div>
    </details>
  );
}

/** Output of one agent with Why?, Fallback pill, and Approve / Edit / Reject. Decisions are audited; edits become few-shot memory. */
export function AgentCard({ title, run, output, children, onApprove, onReject, editText, onEdit, approveLabel }: {
  title: string; run?: AgentRun; output: { confidence: number; reasons: string[]; sources: string[] }; children: ReactNode;
  onApprove?: () => void; onReject?: () => void; editText?: string; onEdit?: (text: string) => void; approveLabel?: string;
}) {
  const t = useT(), decideRun = useStore((s) => s.decideRun), stored = useStore((s) => s.runs.find((r) => r.id === run?.id)?.decision);
  const [editing, setEditing] = useState(false), [text, setText] = useState(editText ?? "");
  const decided = stored && stored !== "pending" && stored !== "auto" ? stored : null;
  const word = { approved: t("Approved", "অনুমোদিত"), edited: t("Edited and approved", "সম্পাদিত"), rejected: t("Rejected", "বাতিল"), blocked: t("Blocked", "আটকানো") } as Record<string, string>;
  return (
    <article className="pop-in min-w-0 rounded-lg border border-teal-200 bg-card p-4">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">{title}</h3>
        <Pill tone="teal" title="This text was prepared by AI or by safety rules. A person decides.">{t("AI draft", "এআই খসড়া")}</Pill>
        {run?.fallback && <Pill tone="amber" title={`The rules answered: ${run.fallbackReason ?? "no model"}`}>Fallback</Pill>}
        {run && <span className="ml-auto text-xs text-muted-foreground tabular-nums">{run.model} · {run.latencyMs} ms</span>}
      </header>
      <div className="space-y-3">{editing ? <Textarea aria-label={t("Edit the draft", "খসড়া সম্পাদনা")} value={text} onChange={(e) => setText(e.target.value)} rows={5} /> : children}
        <Why {...output} />
        {(onApprove || onReject || onEdit) && (decided ? <p className="text-sm font-medium text-primary" role="status">{word[decided]}</p> : (
          <div className="flex flex-wrap gap-2">
            {onApprove && <Button className="min-h-11" onClick={() => {
              if (editing && onEdit) { onEdit(text); if (run) decideRun(run.id, "edited", `Preferred wording: ${text.slice(0, 160)}`); } else { if (run) decideRun(run.id, "approved"); onApprove(); }
              setEditing(false);
            }}><Check />{approveLabel ?? t("Approve", "অনুমোদন")}</Button>}
            {onEdit && <Button variant="outline" className="min-h-11" onClick={() => setEditing((v) => !v)}><Pencil />{editing ? t("Cancel edit", "সম্পাদনা বাতিল") : t("Edit", "সম্পাদনা")}</Button>}
            {onReject && <Button variant="ghost" className="min-h-11" onClick={() => { if (run) decideRun(run.id, "rejected"); onReject(); }}><X />{t("Reject", "বাতিল")}</Button>}
          </div>))}
      </div>
    </article>
  );
}

export interface TimelineItem { id: string; title: ReactNode; meta?: ReactNode; body?: ReactNode; tone?: Level | "muted" }
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative space-y-4 border-l pl-5">
      {items.map((i) => (
        <li key={i.id} className="relative"><span aria-hidden className={cn("absolute top-1.5 -left-[26px] size-3 rounded-full border-2 border-card", i.tone === "red" ? "bg-triage-red" : i.tone === "yellow" ? "bg-triage-yellow" : i.tone === "green" ? "bg-triage-green" : "bg-slate-400")} />
          <div className="flex flex-wrap items-baseline justify-between gap-x-3"><p className="font-medium">{i.title}</p>{i.meta && <p className="text-xs text-muted-foreground">{i.meta}</p>}</div>{i.body && <div className="mt-1 text-sm text-muted-foreground">{i.body}</div>}</li>
      ))}
    </ol>
  );
}

export function downloadFile(name: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([type.startsWith("text/csv") ? "\uFEFF" + text : text], { type })), a = document.createElement("a");
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Quotes every cell and defuses spreadsheet formulas. */
export const toCsv = (rows: (string | number | null | undefined)[][]) => rows.map((r) => r.map((c) => { const s = String(c ?? ""); return `"${(/^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? "'" + s : s).replaceAll('"', '""')}"`; }).join(",")).join("\r\n");

export interface Column<T> { key: string; label: string; /** plain value for search, sort and CSV */ value: (row: T) => string | number; render?: (row: T) => ReactNode; className?: string }
export function DataTable<T>({ rows, columns, rowKey, csvName, pageSize = 10, empty, caption }: { rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; csvName?: string; pageSize?: number; empty?: ReactNode; caption: string }) {
  const t = useT(), [q, setQ] = useState(""), [page, setPage] = useState(0), [sort, setSort] = useState<{ k: string; d: 1 | -1 } | null>(null);
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase(), f = n ? rows.filter((r) => columns.some((c) => String(c.value(r)).toLowerCase().includes(n))) : rows, col = columns.find((c) => c.key === sort?.k);
    return col && sort ? [...f].sort((a, b) => { const x = col.value(a), y = col.value(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.d; }) : f;
  }, [rows, columns, q, sort]);
  const pages = Math.max(1, Math.ceil(shown.length / pageSize)), p = Math.min(page, pages - 1);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-44 flex-1"><Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label={`${t("Search", "খুঁজুন")}: ${caption}`} placeholder={t("Search", "খুঁজুন")} value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} className="h-10 pl-9" /></div>
        {csvName && <Button variant="outline" className="h-10" onClick={() => downloadFile(csvName, toCsv([columns.map((c) => c.label), ...shown.map((r) => columns.map((c) => c.value(r)))]))}><Download />CSV</Button>}
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm"><caption className="sr-only">{caption}</caption>
          <thead className="bg-muted text-left"><tr>{columns.map((c) => <th key={c.key} scope="col" aria-sort={sort?.k === c.key ? (sort.d === 1 ? "ascending" : "descending") : undefined} className="px-3 py-2 font-medium whitespace-nowrap"><button className="min-h-8 hover:underline" onClick={() => setSort((s) => ({ k: c.key, d: s?.k === c.key && s.d === 1 ? -1 : 1 }))}>{c.label}{sort?.k === c.key ? (sort.d === 1 ? " ↑" : " ↓") : ""}</button></th>)}</tr></thead>
          <tbody>{shown.slice(p * pageSize, (p + 1) * pageSize).map((r) => <tr key={rowKey(r)} className="border-t">{columns.map((c) => <td key={c.key} className={cn("px-3 py-2 align-top", c.className)}>{c.render ? c.render(r) : c.value(r)}</td>)}</tr>)}
            {!shown.length && <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-muted-foreground">{empty ?? t("Nothing matches. Clear the search to see every row.", "কিছু পাওয়া যায়নি। খোঁজ মুছে দিন।")}</td></tr>}</tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground"><span className="tabular-nums">{shown.length} {t("rows", "সারি")}</span>{pages > 1 && <span className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={p === 0} onClick={() => setPage(p - 1)}>{t("Previous", "আগে")}</Button><span className="tabular-nums">{p + 1}/{pages}</span><Button variant="outline" size="sm" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>{t("Next", "পরে")}</Button></span>}</div>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return <div className="rounded-lg border border-dashed p-8 text-center"><p className="font-medium">{title}</p>{body && <p className="mx-auto mt-1 max-w-prose text-sm text-muted-foreground">{body}</p>}{action && <div className="mt-4 flex justify-center">{action}</div>}</div>;
}
