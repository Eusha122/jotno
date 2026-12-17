import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Server-safe building blocks for the evidence pages. */
export function Section({ id, title, lead, children }: { id: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="min-w-0 scroll-mt-20 border-t pt-8 first:border-t-0 first:pt-0">
      <h2 id={`${id}-h`} className="text-xl font-semibold tracking-tight">{title}</h2>
      {lead && <p className="mt-1 max-w-prose text-muted-foreground">{lead}</p>}
      <div className="mt-4 min-w-0 space-y-4">{children}</div>
    </section>
  );
}
export function AnchorNav({ items }: { items: [id: string, label: string][] }) {
  return (
    <nav aria-label="On this page" className="mb-8 flex flex-wrap gap-2 print:hidden">
      {items.map(([id, label]) => <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md border bg-card px-3 text-sm font-medium hover:bg-muted">{label}</a>)}
    </nav>
  );
}
export function Grid({ head, rows, caption, className }: { head: string[]; rows: ReactNode[][]; caption: string; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border bg-card", className)} tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full min-w-[36rem] text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted text-left"><tr>{head.map((h) => <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t align-top">{r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="px-3 py-2 text-left font-medium">{c}</th> : <td key={j} className="px-3 py-2">{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
const TONE = { teal: "border-teal-300 bg-accent text-accent-foreground", amber: "border-amber-300 bg-amber-100 text-amber-950", red: "border-rose-300 bg-rose-100 text-rose-900", muted: "bg-muted text-foreground" } as const;
export type TagTone = keyof typeof TONE;
export const Tag = ({ children, tone = "muted" }: { children: ReactNode; tone?: TagTone }) => <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", TONE[tone])}>{children}</span>;
/** Implementation status: what runs now, what exists in the SQL schema, what is only planned. */
export const StatusTag = ({ s }: { s: "Live" | "In schema" | "Partial" | "Planned" | "Simulated" }) => <Tag tone={s === "Live" ? "teal" : s === "Planned" ? "muted" : "amber"}>{s}</Tag>;
export const Code = ({ children, label }: { children: string; label: string }) => <pre tabIndex={0} aria-label={label} className="max-h-96 overflow-auto rounded-lg border bg-slate-900 p-4 text-xs leading-relaxed text-slate-100"><code>{children}</code></pre>;

/** Minimal Markdown for our own docs: headings, bullets, numbered lists, tables, bold and code. */
const inline = (s: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((p, i) => (p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith("`") ? <code key={i} className="rounded bg-muted px-1 text-[0.9em]">{p.slice(1, -1)}</code> : p));
export function Md({ text }: { text: string }) {
  return <div className="space-y-3 text-sm">{text.trim().split(/\n{2,}/).map((b, i) => {
    const lines = b.split("\n"), l = lines[0];
    if (/^#{1,6} /.test(l)) return <div key={i}><h3 className="text-base font-semibold">{l.replace(/^#+ /, "")}</h3>{lines.length > 1 && <Md text={lines.slice(1).join("\n")} />}</div>;
    if (l.startsWith("|")) { const cells = (x: string) => x.split("|").slice(1, -1).map((c) => c.trim()); return <Grid key={i} caption="Table" head={cells(l)} rows={lines.slice(2).map((x) => cells(x).map((c) => inline(c)))} />; }
    if (l.startsWith("- ")) return <ul key={i} className="max-w-prose list-disc space-y-1 pl-5">{lines.map((x, j) => <li key={j}>{inline(x.slice(2))}</li>)}</ul>;
    if (/^\d+\. /.test(l)) return <ol key={i} className="max-w-prose list-decimal space-y-1 pl-5">{lines.map((x, j) => <li key={j}>{inline(x.replace(/^\d+\. /, ""))}</li>)}</ol>;
    return <p key={i} className="max-w-prose">{inline(lines.join(" "))}</p>;
  })}</div>;
}
