import type { ReactNode } from "react";

/** Small server-side renderer for our own docs: headings, lists, tables, paragraphs, bold, code and links. No raw HTML. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g).filter(Boolean).map((t, i) => {
    if (t.startsWith("**")) return <strong key={i}>{t.slice(2, -2)}</strong>;
    if (t.startsWith("`")) return <code key={i} className="rounded bg-muted px-1.5 py-0.5 text-sm break-words">{t.slice(1, -1)}</code>;
    const m = t.match(/^\[([^\]]+)\]\(((?:\/|https:\/\/|#)[^)]*)\)$/);
    return m ? <a key={i} href={m[2]} className="font-medium text-primary underline underline-offset-4">{m[1]}</a> : t;
  });
}
const cells = (l: string) => l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/** Skips the # title, because the page gives its own heading. `prefix` keeps heading ids unique on the page. */
export function Markdown({ text, prefix }: { text: string; prefix: string }) {
  const out: ReactNode[] = [], lines = text.split("\n");
  for (let i = 0; i < lines.length;) {
    const l = lines[i], take = (re: RegExp) => { const a: string[] = []; while (i < lines.length && re.test(lines[i])) a.push(lines[i++]); return a; };
    if (!l.trim() || l.startsWith("# ")) { i++; continue; }
    if (l.startsWith("## ")) { const t = l.slice(3); out.push(<h3 key={i} id={`${prefix}-${t.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="scroll-mt-20 pt-3 text-lg font-semibold">{t}</h3>); i++; continue; }
    const key = i;
    if (/^\d+\. /.test(l)) { out.push(<ol key={key} className="list-decimal space-y-1 pl-5">{take(/^\d+\. /).map((x) => <li key={x}>{inline(x.replace(/^\d+\. /, ""))}</li>)}</ol>); continue; }
    if (l.startsWith("- ")) { out.push(<ul key={key} className="list-disc space-y-1 pl-5">{take(/^- /).map((x) => <li key={x}>{inline(x.slice(2))}</li>)}</ul>); continue; }
    if (l.startsWith("|")) {
      const [head, , ...rows] = take(/^\|/).map(cells);
      out.push(<div key={key} className="overflow-x-auto rounded-lg border bg-card" tabIndex={0} role="group" aria-label={`Table: ${head.join(", ")}`}><table className="w-full min-w-[36rem] text-sm"><thead className="bg-muted text-left"><tr>{head.map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{inline(h)}</th>)}</tr></thead><tbody className="divide-y">{rows.map((r, n) => <tr key={n}>{r.map((c, k) => <td key={k} className="px-3 py-2 align-top">{inline(c)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    out.push(<p key={key}>{inline(take(/^(?!#|\||- |\d+\. )\S/).join(" ") || lines[i++])}</p>);
  }
  return <div className="space-y-3">{out}</div>;
}
