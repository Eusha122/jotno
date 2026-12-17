import Link from "next/link";
import { AGENTS } from "@/ai/agents";
import { MODEL_ID, PRICE } from "@/ai/core/run";
import { ContainerDiagram, ContextDiagram, DeploymentDiagram, MeshDiagram, SequenceDiagram } from "@/components/architecture/diagrams";
import { PageHeader } from "@/components/shared/page-header";
import { AnchorNav, Section, SimpleTable } from "@/components/story/section";
import { pageMeta } from "@/lib/routes";
import { AGENT_NAMES, type AgentName } from "@/types/agents";

export const metadata = pageMeta("/architecture");
const A = "font-medium text-primary underline underline-offset-4";

/** Planning assumptions: calls per worker per month (26 working days) and tokens per call. Not measurements. */
const USE: Partial<Record<AgentName, { calls: number; tin: number; tout: number }>> = {
  scribe: { calls: 520, tin: 900, tout: 350 }, triage: { calls: 520, tin: 800, tout: 250 }, referral: { calls: 12, tin: 1100, tout: 350 },
  reporter: { calls: 8, tin: 1500, tout: 500 }, copilot: { calls: 130, tin: 1200, tout: 300 },
};
const cost = (u: { calls: number; tin: number; tout: number }) => (u.calls * (u.tin * PRICE.in + u.tout * PRICE.out)) / 1e6;
const ADRS: [string, string, string][] = [
  ["Rules first, model second", "Triage, dates and stock run as code on the phone. The model adds language skills.", "A model-only design fails with no signal."],
  ["AI may raise urgency, never lower it", "A missed danger sign is worse than an extra referral.", "Trusting the model's level."],
  ["Guardian is deterministic", "A safety gate must work with no key, quota or network, and cannot be talked round.", "A second model as the only gate."],
  ["One repository interface, two stores", "The demo runs with no database. The same calls work with Supabase.", "Making a database a condition for starting."],
  ["Outbox on the device", "Work is saved first and sent later, so the worker never waits for signal.", "Online-only forms."],
  ["Hash-chained audit log", "A changed record is visible without special hardware.", "A plain log table."],
  ["No field for sex, religion or income in triage", "Bias cannot enter through a field that does not exist.", "Filtering such fields later."],
];

export default function Page() {
  const total = Object.values(USE).reduce((s, u) => s + cost(u), 0);
  return (
    <>
      <PageHeader path="/architecture" />
      <AnchorNav items={[["context", "Context"], ["containers", "Containers"], ["mesh", "Agent mesh"], ["sequence", "Sequence"], ["deployment", "Deployment"], ["models", "Models"], ["cost", "Cost"], ["scale", "Scaling"], ["adrs", "Decisions"]]} />

      <Section id="context" title="System context" wide>
        <p className="max-w-3xl">Four kinds of people use Jotno. Two outside services are optional: Gemini for language and Supabase for storage. The hospital desk and the DHIS2-style report are simulated here, so no data leaves the demo for a health authority. Emergency numbers are phone links on every Red case.</p>
        <ContextDiagram />
      </Section>
      <Section id="containers" title="Containers" wide>
        <p className="max-w-3xl">The same rule table is shipped to the phone and to the server. With signal, the phone asks the server, which may use the model. With no signal, or if the server does not answer, the phone runs the rules itself. One interface hides whether records sit in Supabase or in seeded memory. <Link className={A} href="/api/health">The health API</Link> says which one is active.</p>
        <ContainerDiagram />
      </Section>
      <Section id="mesh" title="Agent mesh" wide>
        <p className="max-w-3xl">Nine agents share one pipeline. Guardian sees every input before an agent does and every output before a person does. Scribe feeds Triage, and Triage feeds Referral. Care Schedule feeds Planner. Reporter&apos;s cluster signal feeds Stock. Agents at level L1 only draft: a person approves. You can watch each step in the <Link className={A} href="/harness">AI harness</Link>.</p>
        <MeshDiagram />
      </Section>
      <Section id="sequence" title="Sequence: Salma's referral" wide>
        <p className="max-w-3xl">Salma is 34 weeks pregnant with a blood pressure of 168/112, a severe headache and blurred vision. The phone scores her 96 Red with no network. Rahima approves the draft slip. It waits in the outbox and leaves when signal returns. <Link className={A} href="/app/autopilot?play=1">Autopilot</Link> plays this as a simulation.</p>
        <SequenceDiagram />
      </Section>
      <Section id="deployment" title="Deployment" wide>
        <p className="max-w-3xl">Functions are pinned to Vercel&apos;s Singapore region, the same city as the planned Supabase region. Gemini is a global service and its processing location is not pinned, so names and phones are replaced with tokens before any call. Keys stay in server environment variables.</p>
        <DeploymentDiagram />
      </Section>

      <Section id="models" title="Models and fallback">
        <p>The model is <code className="rounded bg-muted px-1.5 py-0.5 text-sm">{MODEL_ID}</code>, set by the <code className="rounded bg-muted px-1.5 py-0.5 text-sm">AI_MODEL</code> variable. A small, fast model fits short notes and a tight cost per worker. Knowledge search is planned on <code className="rounded bg-muted px-1.5 py-0.5 text-sm">gemini-embedding-001</code> with 768 dimensions; keyword search answers without it.</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Guardian checks the input. An attack stops here.</li>
          <li>The rules compute an answer first, every time.</li>
          <li>If a key exists and the phone is online, the model gets 8 seconds to answer in a fixed schema.</li>
          <li>Safety rules are applied on top. In triage the higher level wins.</li>
          <li>A timeout, quota error, bad key or invalid answer means the rules answer is used and marked &quot;Fallback&quot;. After a quota or key error the model is skipped for 60 seconds.</li>
          <li>With no signal, steps 1 and 2 run on the phone.</li>
        </ol>
        <SimpleTable caption="Which agents call the model" head={["Agent", "What it does", "Autonomy", "Answers with"]}
          rows={AGENT_NAMES.map((n) => [<span key="n" className="font-medium">{AGENTS[n].title}</span>, AGENTS[n].purpose, AGENTS[n].autonomy, AGENTS[n].usesModel ? "Model, with rules as backup" : "Rules only"])} />
        <p className="text-sm text-muted-foreground">L0 suggests. L1 drafts and a person approves. L2 acts and can be undone. L3 acts and is logged.</p>
      </Section>

      <Section id="cost" title="Cost per health worker">
        <p>This is a planning estimate, not a bill. It assumes list prices of ${PRICE.in.toFixed(2)} per million input tokens and ${PRICE.out.toFixed(2)} per million output tokens, 26 working days a month and 20 visits a day. Check current prices before you budget.</p>
        <SimpleTable caption="Estimated model cost per worker per month" numeric={[1, 2, 3, 4]} head={["Agent", "Calls a month", "Tokens in", "Tokens out", "USD a month"]}
          rows={[...AGENT_NAMES.map((n) => { const u = USE[n]; return u ? [AGENTS[n].title, u.calls, u.tin, u.tout, cost(u).toFixed(3)] : [AGENTS[n].title, "Rules only", 0, 0, "0.000"]; }), [<strong key="t">Total</strong>, "", "", "", <strong key="c">{total.toFixed(2)}</strong>]]} />
        <p>That is about {total.toFixed(2)} US dollars per worker per month for the model. Hosting, database, support and training are extra and are not estimated here. If the budget runs out, the rules keep answering at no model cost.</p>
      </Section>

      <Section id="scale" title="Scaling plan">
        <p>Today this is a demo for one project area. Demo state lives in the browser, and server records are kept in memory per instance unless Supabase is connected. Rate limits also count per instance. Those limits are fine for judging and not for a district.</p>
        <SimpleTable caption="Scaling plan by stage" head={["Stage", "Load to plan for", "What changes"]} rows={[
          ["Now: demo", "One synthetic project, 6 workers", "Stateless functions, seeded memory, rules on the phone"],
          ["Upazila pilot (planned)", "Up to 100 workers", "Connect Supabase, real sign-in, server-side sync with version checks, shared rate limits per tenant"],
          ["District (planned)", "Up to 2,000 workers", "Queue for model calls and automations, connection pooling, read replica for reports, partition visits by month"],
          ["Several countries (planned)", "Many tenants", "One regional stack per country, protocol packs with their own version and reviewer, per-tenant budgets"],
        ]} />
        <p>The phone does most of the work, so server load follows syncs and model calls, not screen views. Stage sizes are planning assumptions, not test results. No load test has been run.</p>
      </Section>

      <Section id="adrs" title="Architecture decisions">
        <dl className="divide-y">{ADRS.map(([t, why, no], i) => <div key={t} className="py-3 first:pt-0"><dt className="font-semibold">{i + 1}. {t}</dt><dd>{why} <span className="text-muted-foreground">Rejected: {no}</span></dd></div>)}</dl>
        <p>The full log is in <code className="rounded bg-muted px-1.5 py-0.5 text-sm">docs/adr.md</code> and <code className="rounded bg-muted px-1.5 py-0.5 text-sm">docs/DECISIONS.md</code> in the repository.</p>
      </Section>
    </>
  );
}
