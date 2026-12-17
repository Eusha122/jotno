import Link from "next/link";
import { AGENTS } from "@/ai/agents";
import { TOUR_STEPS } from "@/components/judge/tour-steps";
import { PageHeader } from "@/components/shared/page-header";
import { Markdown } from "@/components/story/markdown";
import { AnchorNav, Section, SimpleTable } from "@/components/story/section";
import { buttonVariants } from "@/components/ui/button";
import { DOCS } from "@/data/assets";
import { REPO_URL, pageMeta, siteUrl } from "@/lib/routes";
import { AGENT_NAMES } from "@/types/agents";

export const metadata = pageMeta("/docs");
const A = "font-medium text-primary underline underline-offset-4";
const CODE = "overflow-x-auto rounded-md bg-foreground p-4 text-sm text-background";
const API: [string, string, string][] = [
  ["GET /api/health", "Which database and AI mode is active, and the error rate", "None"],
  ["GET /api/judge", "Runs every rubric self-check now", "None"],
  ["GET /judge.json", "The same checks with full URLs", "None"],
  ["GET /api/agents/{name}", "What one agent does, its version and autonomy", "None"],
  ["POST /api/agents/{name}", "Runs one agent", "{ input, knownNames?, forceFallback? }"],
  ["POST /api/redteam", "Sends a message through Guardian, then Copilot if it is allowed", "{ message, lang? }"],
  ["GET /api/evals", "Runs the golden cases on the rules", "None"],
  ["GET /api/runs", "Recent agent runs and audit events, already redacted", "None"],
  ["POST /api/audit/run", "Runs the global audit", "None"],
  ["POST /api/session", "Starts a signed demo session", "{ role }"],
];
const FAQ: [string, string][] = [
  ["Is this ready for real patients?", "No. It is a working demo on synthetic data. Clinicians must review the rules, and it needs real sign-in, a connected database, a security test and a supervised pilot."],
  ["Does it diagnose?", "No. It sorts cases by urgency and shows the reasons. A health worker decides, and a clinician diagnoses and treats."],
  ["What happens with no internet?", "The same rules run on the phone. Work waits in an outbox and is sent when signal returns. Load the app once before you lose signal."],
  ["What does the \"Fallback\" label mean?", "Rules answered instead of the language model, because there was no key, no signal, a timeout or a quota limit. The feature still works."],
  ["Can the AI make a Red case Green?", "No. The final level is the higher of the rules and the model."],
  ["What does the model see?", "The note, with known names, phone numbers, emails and ID numbers replaced by tokens. Unusual spellings of a name can slip through, so workers should keep names out of free text."],
  ["Is anything sent to DGHS, DHIS2 or a hospital?", "No. The hospital desk is simulated and the report is a CSV file that you download."],
  ["Which languages work?", "Bangla, English and Banglish for notes. App pages switch between Bangla and English. Evidence pages are in English."],
  ["My changes disappeared. Why?", "Demo changes are kept in your browser. Another browser, cleared data or \"Reset demo data\" starts again."],
];

export default function Page() {
  return (
    <>
      <PageHeader path="/docs"><a href={REPO_URL} className={buttonVariants({ variant: "outline", className: "h-11 px-4" })}>Source code</a></PageHeader>
      <AnchorNav items={[["quick-start", "Quick start"], ["user-guide", "User guide"], ["admin-guide", "Admin guide"], ["agents", "Agents"], ["api", "API"], ["faq", "FAQ"]]} />

      <Section id="quick-start" title="Quick start">
        <p>There is nothing to install and no password. Choose a role:</p>
        <p className="flex flex-wrap gap-2"><a href="/demo-user" className={buttonVariants({ className: "h-11 px-4" })}>Try as user</a><a href="/demo-admin" className={buttonVariants({ variant: "outline", className: "h-11 px-4" })}>Try as admin</a></p>
        <p>Then follow the main story in five steps:</p>
        <ol className="list-decimal space-y-2 pl-5">{TOUR_STEPS.map((s) => <li key={s.href}><Link href={s.href} className={A}>{s.title}</Link>. {s.text}</li>)}</ol>
        <p>To run it on your own computer you need Node.js 20.9 or later:</p>
        <pre className={CODE}><code>{`git clone ${REPO_URL}\ncd jotno\nnpm install\nnpm run dev`}</code></pre>
        <p>Keys are optional. With no keys, rules answer and seeded memory holds the data. The README lists every variable.</p>
      </Section>
      <Section id="user-guide" title="User guide">{DOCS["user-guide"] ? <Markdown text={DOCS["user-guide"]} prefix="user" /> : <p><a className={A} href={`${REPO_URL}/blob/main/docs/user-guide.md`}>Read the user guide on GitHub</a></p>}</Section>
      <Section id="admin-guide" title="Admin guide">{DOCS["admin-guide"] ? <Markdown text={DOCS["admin-guide"]} prefix="admin" /> : <p><a className={A} href={`${REPO_URL}/blob/main/docs/admin-guide.md`}>Read the admin guide on GitHub</a></p>}</Section>

      <Section id="agents" title="Agent catalogue">
        <p>Every answer carries its reasons, confidence and sources. L1 agents draft and a person approves. L2 agents act and can be undone. L3 acts and is logged.</p>
        <SimpleTable caption="Agent catalogue" head={["Agent", "Purpose", "Autonomy", "Prompt", "Uses the model"]} rows={AGENT_NAMES.map((n) => { const a = AGENTS[n]; return [<span key="n"><strong>{a.title}</strong> <span lang="bn" className="text-muted-foreground">{a.titleBn}</span></span>, a.purpose, a.autonomy, `v${a.version}`, a.usesModel ? "Yes, rules as backup" : "No"]; })} />
        <p>Model cards and prompt changes are in the <Link href="/harness" className={A}>AI harness</Link> and in <code className="rounded bg-muted px-1.5 py-0.5 text-sm">docs/model-cards.md</code>.</p>
      </Section>

      <Section id="api" title="API reference">
        <p>Responses use <code className="rounded bg-muted px-1.5 py-0.5 text-sm">{"{ ok: true, data }"}</code> or <code className="rounded bg-muted px-1.5 py-0.5 text-sm">{"{ ok: false, error }"}</code>. The exception is <code className="rounded bg-muted px-1.5 py-0.5 text-sm">/judge.json</code>, which returns the report itself. Limits are counted per server instance, and a busy caller gets status 429.</p>
        <SimpleTable caption="API endpoints" head={["Endpoint", "What it does", "Body"]} rows={API.map(([e, d, b]) => [<code key="e" className="whitespace-nowrap">{e}</code>, d, <code key="b">{b}</code>])} />
        <p>Example: run triage for Salma. The expected level is red with a score of at least 96.</p>
        <pre className={CODE} tabIndex={0}><code>{`curl -X POST ${siteUrl()}/api/agents/triage \\
  -H "content-type: application/json" \\
  -d '{"input":{"ageMonths":312,"pregnant":true,"gestWeeks":34,
       "symptoms":["severe_headache","blurred_vision"],
       "vitals":{"systolic":168,"diastolic":112}}}'`}</code></pre>
        <p>Sample payloads for the data model are on the <Link href="/data#api" className={A}>Data page</Link>.</p>
      </Section>

      <Section id="faq" title="FAQ">
        <dl className="divide-y">{FAQ.map(([q, a]) => <div key={q} className="py-3 first:pt-0"><dt className="font-semibold">{q}</dt><dd className="mt-0.5">{a}</dd></div>)}</dl>
      </Section>
    </>
  );
}
