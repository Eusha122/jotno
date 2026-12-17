import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { AnchorNav } from "@/components/story/section";
import provenance from "@/data/provenance.json";
import { fmtDateTime, fmtTime } from "@/lib/clock";
import { pageMeta } from "@/lib/routes";

export const metadata = pageMeta("/prompt");
type L = [string, string][];
/** What each prompt section produced. Keys are section numbers. */
const LIVE: Record<string, L> = {
  "0": [["Build record", "#provenance"], ["Health status", "/api/health"]], "1.1": [["Problem", "/presentation#problem"]], "1.2": [["People", "/presentation#personas"], ["Roles", "/security#authz"]],
  "1.3": [["Target KPIs", "/presentation#kpis"]], "1.4": [["ER diagram", "/data#er"]], "1.5": [["Visits", "/app/visits"], ["Triage", "/app/triage"], ["Care", "/app/care"], ["Referrals", "/app/referrals"], ["Offline & sync", "/app/sync"], ["Stock", "/app/stock"], ["Reports", "/app/reports"], ["Automations", "/app/automations"]],
  "1.6": [["Agent mesh", "/architecture#mesh"], ["AI harness", "/harness"]], "1.7": [["Autopilot", "/app/autopilot?play=1"], ["Guided tour", "/app?tour=1"]], "1.8": [["Today", "/app"], ["Data sources", "/data#sources"]],
  "1.9": [["Compliance map", "/security#compliance"], ["Sovereignty", "/security#sovereignty"]], "1.10": [["Pitch deck", "/pitchdeck"]], "2": [["Containers", "/architecture#containers"]], "3": [["Judge Hub", "/"], ["Sitemap", "/sitemap.xml"]],
  "4": [["Autopilot", "/app/autopilot?play=1"], ["Try to break it", "/security#red-team"], ["judge.json", "/judge.json"], ["llms.txt", "/llms.txt"]], "5": [["AI harness", "/harness"], ["Agent settings", "/admin?tab=agents"]], "6": [["Memory", "/app/memory"], ["Learn", "/app/learn"], ["Knowledge base", "/data#kb"]],
  "7": [["Automations", "/app/automations"]], "8": [["Data dictionary", "/data#dictionary"], ["ER diagram", "/data#er"]], "9": [["Admin", "/admin"]], "10": [["Security", "/security"]], "11": [["Data", "/data"]], "12": [["Global audit", "/audit"]], "13": [["Architecture", "/architecture"]],
  "14": [["Presentation", "/presentation"], ["Pitch deck", "/pitchdeck"]], "15": [["Docs", "/docs"], ["This page", "/prompt"]], "16": [["Today", "/app"]], "17": [["Decisions", "/architecture#adrs"]], "18": [["Commit timeline", "#timeline"]], "19": [["Self-checks", "/api/judge"]], "20": [["judge.json", "/judge.json"]],
};

interface Part { num: string; title: string; body: string; level: 2 | 3 }
/** Splits on ## and ### headings. Text before the first section (title and challenge) is kept as the intro. */
function parse(text: string): { intro: string; parts: Part[] } {
  const parts: Part[] = []; let intro = "";
  for (const line of text.split("\n")) {
    const m = line.match(/^(#{2,3}) (\d+(?:\.\d+)?)\.? (.*)$/);
    if (m) parts.push({ level: m[1].length as 2 | 3, num: m[2], title: m[3], body: "" });
    else if (parts.length) parts[parts.length - 1].body += `${line}\n`;
    else intro += `${line}\n`;
  }
  return { intro: intro.trim(), parts: parts.map((p) => ({ ...p, body: p.body.trim() })) };
}
const cls = "inline-flex min-h-9 items-center font-medium text-primary underline underline-offset-4";
const To = ({ href, children }: { href: string; children: string }) => (/^\/(app|admin|security|data|architecture|docs|presentation|pitchdeck|prompt|harness|audit)?([/?#]|$)/.test(href) ? <Link href={href} className={cls}>{children}</Link> : <a href={href} className={cls}>{children}</a>);

export default function Page() {
  const p = provenance, { intro, parts } = parse(p.promptText), commits = p.commits as { hash: string; at: string; subject: string }[];
  return (
    <>
      <PageHeader path="/prompt" />
      <AnchorNav items={[["provenance", "Provenance"], ["timeline", "Commits"], ["sections", "The prompt"]]} />

      <section id="provenance" aria-labelledby="prov-h" className="scroll-mt-20 rounded-lg bg-foreground p-5 text-background sm:p-7">
        <h2 id="prov-h" className="text-2xl font-semibold tracking-tight sm:text-3xl">One prompt · {p.followUpPrompts === 0 ? "zero" : p.followUpPrompts} follow-up prompts</h2>
        <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-3">
          <div><dt className="text-sm opacity-80">Words in the prompt</dt><dd className="text-xl font-semibold tabular-nums">{p.promptWords.toLocaleString("en-US")}</dd></div>
          <div><dt className="text-sm opacity-80">Minutes from start to this record</dt><dd className="text-xl font-semibold tabular-nums">{p.buildMinutes ?? "Not recorded"}</dd></div>
          <div><dt className="text-sm opacity-80">Record written (Dhaka time)</dt><dd className="text-xl font-semibold tabular-nums">{fmtDateTime(p.generatedAt)}</dd></div>
          <div className="min-w-0 sm:col-span-3"><dt className="text-sm opacity-80">SHA-256 of MASTER_PROMPT.md (line endings as LF)</dt><dd className="font-mono text-sm break-all">{p.promptSha256}</dd></div>
        </dl>
        <p className="mt-4 max-w-3xl text-sm opacity-90">The prompt count is declared by the builder. The fingerprint is checked live by <a className="underline underline-offset-4" href="/api/judge">the Judge API</a>, and you can check it yourself: <code>sha256sum MASTER_PROMPT.md</code> in <a className="underline underline-offset-4" href={p.repo}>the repository</a>.</p>
      </section>

      <section id="timeline" aria-labelledby="time-h" className="scroll-mt-20 py-8">
        <h2 id="time-h" className="text-xl font-semibold">Commit timeline</h2>
        <p className="mt-1 text-muted-foreground">{p.startedAt ? `Started at ${fmtTime(p.startedAt)} Dhaka time. ` : ""}{commits.length} commit{commits.length === 1 ? "" : "s"} when this record was written. The record is made before its own commit, so the last one is not listed.</p>
        <ol className="mt-3 divide-y border-y">{commits.map((c) => <li key={c.hash} className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 py-2 text-sm"><time dateTime={c.at} className="w-12 tabular-nums">{fmtTime(c.at)}</time><a href={`${p.repo}/commit/${c.hash}`} className="font-mono text-primary underline underline-offset-4">{c.hash}</a><span className="min-w-0 break-words">{c.subject}</span></li>)}</ol>
      </section>

      <section id="sections" aria-labelledby="sec-h" className="scroll-mt-20 border-t pt-8">
        <h2 id="sec-h" className="text-xl font-semibold">The prompt, section by section</h2>
        <p className="mt-1 max-w-3xl text-muted-foreground">This is the full text. Links under each heading open what that section produced.</p>
        <pre className="mt-4 text-sm whitespace-pre-wrap break-words font-sans">{intro}</pre>
        <div className="mt-4">{parts.map((s) => {
          const H = s.level === 2 ? "h3" : "h4", links = LIVE[s.num] ?? [];
          return (
            <article key={s.num} id={`s${s.num.replace(".", "-")}`} className={`scroll-mt-20 border-t py-4 ${s.level === 3 ? "sm:ml-8" : ""}`}>
              <H className={s.level === 2 ? "text-lg font-semibold" : "font-semibold"}>§{s.num} {s.title}</H>
              {links.length > 0 && <p className="flex flex-wrap items-center gap-x-4 text-sm"><span className="text-muted-foreground">See it live:</span>{links.map(([t, href]) => <To key={t} href={href}>{t}</To>)}</p>}
              {s.body && <details open={s.num.startsWith("1")} className="mt-1"><summary className="min-h-9 cursor-pointer py-1.5 text-sm font-medium">Prompt text</summary><pre className="mt-1 rounded-md bg-muted p-3 font-sans text-sm leading-relaxed whitespace-pre-wrap break-words">{s.body}</pre></details>}
            </article>
          );
        })}</div>
      </section>
    </>
  );
}
