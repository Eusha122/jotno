import { AGENTS } from "@/ai/agents";
import { runEvals } from "@/ai/evals/suite";
import { MODEL_ID, aiMode } from "@/ai/core/run";
import { AnchorNav, Grid, Section, Tag } from "@/components/evidence/bits";
import { lineDiff } from "@/components/harness/diff";
import { EvalRunner, RunConsole } from "@/components/harness/harness-console";
import { PageHeader } from "@/components/shared/page-header";
import { PROMPTS, promptVersion } from "@/data/assets";
import { getRepo } from "@/lib/data";
import { pageMeta } from "@/lib/routes";
import { AGENT_NAMES } from "@/types/agents";

export const metadata = pageMeta("/harness");
export const dynamic = "force-dynamic";

async function firstEvals() {
  try {
    const results = await runEvals(), byAgent = AGENT_NAMES.map((agent) => { const a = results.filter((r) => r.agent === agent), passed = a.filter((r) => r.pass).length; return { agent, total: a.length, passed, passRate: a.length ? passed / a.length : 0 }; });
    return { ranAt: "", total: results.length, passed: results.filter((r) => r.pass).length, byAgent, results };
  } catch { return null; }
}

export default async function Page() {
  const runs = (await (await getRepo()).runs(100)).slice(0, 60), evals = await firstEvals();
  const diffs = Object.keys(PROMPTS).flatMap((k) => { const m = k.match(/^(\w+)\.v([\d.]+)$/); return m && PROMPTS[m[1]] ? [{ agent: m[1], from: m[2], to: promptVersion(m[1]), lines: lineDiff(PROMPTS[k], PROMPTS[m[1]]) }] : []; });
  return (
    <>
      <PageHeader path="/harness" />
      <AnchorNav items={[["agents", "Agents"], ["runs", "Runs"], ["evals", "Evals"], ["prompts", "Prompt versions"]]} />
      <div className="space-y-10">
        <Section id="agents" title="Nine agents, one runner" lead={<>Every agent goes through the same steps: Guardian check, personal data removed, model or rules, Guardian check, saved run and audit event. Model: {MODEL_ID}. AI mode now: {aiMode()}.</>}>
          <Grid caption="Agent catalogue" head={["Agent", "Purpose", "Autonomy", "Prompt", "Answers with"]} rows={AGENT_NAMES.map((n) => { const a = AGENTS[n]; return [a.title, a.purpose, a.autonomy, `v${a.version}`, a.usesModel ? "Model, then rules if it fails" : "Rules only"]; })} />
          <p className="max-w-prose text-sm text-muted-foreground">L0 suggests. L1 drafts and a person approves. L2 acts and can be undone. L3 acts and is logged.</p>
        </Section>
        <Section id="runs" title="Runs, step by step" lead="Open a run to see each step, tokens, estimated cost and the Guardian result. Synthetic history fills the list until you run an agent.">
          <RunConsole serverRuns={runs} />
        </Section>
        <Section id="evals" title="Golden cases" lead="At least three cases per agent. This button tests the rules, with no model call, so the result is free and repeatable. Run npm run eval from the repository for the command line version.">
          <EvalRunner initial={evals} />
        </Section>
        <Section id="prompts" title="Prompt versions" lead="Each prompt is a file with a version. Older versions are kept, so a change in behaviour can be traced to a change in words.">
          {diffs.length === 0 && <p className="text-sm text-muted-foreground">No older prompt version is stored.</p>}
          {diffs.map((d) => { const add = d.lines.filter((l) => l.kind === "add").length, del = d.lines.filter((l) => l.kind === "del").length; return (
            <details key={d.agent} open={d.agent === "triage"} className="rounded-lg border bg-card">
              <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-3 px-4 text-sm"><span className="font-semibold">{d.agent}</span>v{d.from} to v{d.to}<Tag tone="teal">{add} added</Tag><Tag tone="red">{del} removed</Tag></summary>
              <pre tabIndex={0} aria-label={`${d.agent} prompt changes`} className="max-h-96 overflow-auto border-t py-2 text-xs leading-relaxed">{d.lines.map((l, i) => <span key={i} className={`block px-4 whitespace-pre-wrap ${l.kind === "add" ? "bg-emerald-100 text-emerald-950" : l.kind === "del" ? "bg-rose-100 text-rose-950" : ""}`}>{l.kind === "add" ? "+ " : l.kind === "del" ? "- " : "  "}{l.text}</span>)}</pre>
            </details>); })}
        </Section>
      </div>
    </>
  );
}
