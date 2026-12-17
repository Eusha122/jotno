import type { ReactNode } from "react";

/** Section with a stable anchor and an optional side heading on wide screens. */
export function Section({ id, title, children, wide }: { id: string; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={`scroll-mt-20 border-t py-8 ${wide ? "" : "lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8"}`}>
      <h2 id={`${id}-h`} className="mb-3 text-xl font-semibold tracking-tight">{title}</h2>
      <div className="min-w-0 space-y-4 leading-relaxed">{children}</div>
    </section>
  );
}

export function AnchorNav({ items, label = "On this page" }: { items: [string, string][]; label?: string }) {
  return (
    <nav aria-label={label} className="no-print mb-6 flex flex-wrap gap-x-1 gap-y-1">
      {items.map(([id, t]) => <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary underline underline-offset-4 hover:bg-muted">{t}</a>)}
    </nav>
  );
}

export function SimpleTable({ caption, head, rows, numeric = [] }: { caption: string; head: string[]; rows: ReactNode[][]; numeric?: number[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card" tabIndex={0} role="group" aria-label={caption}>
      <table className="w-full min-w-[40rem] text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted text-left"><tr>{head.map((h, i) => <th key={h} scope="col" className={`px-3 py-2 font-semibold ${numeric.includes(i) ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
        <tbody className="divide-y">{rows.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k} className={`px-3 py-2 align-top ${numeric.includes(k) ? "text-right tabular-nums" : ""}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
