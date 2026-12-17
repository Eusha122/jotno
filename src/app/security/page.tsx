import Link from "next/link";
import type { ReactNode } from "react";
import { RedTeamBox } from "@/components/autopilot/red-team-box";
import { AnchorNav, Code, Grid, Md, Section, StatusTag, Tag } from "@/components/evidence/bits";
import { PrivacyTools } from "@/components/evidence/privacy-tools";
import { RETENTION } from "@/components/evidence/retention";
import { PageHeader } from "@/components/shared/page-header";
import { DOCS, MIGRATIONS } from "@/data/assets";
import { DEFAULT_RBAC, PERMISSIONS, ROLES, ROLE_LABEL } from "@/lib/rbac";
import { pageMeta } from "@/lib/routes";
import { usingDefaultSecret } from "@/lib/session";
import { parityTest, rlsCoverage } from "../audit/checks";

export const metadata = pageMeta("/security");
export const dynamic = "force-dynamic";
const S = (s: "Live" | "In schema" | "Partial" | "Planned" | "Simulated") => <StatusTag key={s} s={s} />;
const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="font-medium text-primary underline underline-offset-2">{children}</Link>;
const STATUS_HEAD = ["Control", "How it works", "Status"];

export default function Page() {
  const sql = Object.values(MIGRATIONS).join("\n"), cover = rlsCoverage(sql), p = parityTest();
  const helper = sql.match(/create or replace function public\.has_tenant_access[\s\S]*?\$\$;/)?.[0] ?? "", visits = sql.split("\n").filter((l) => /on public\.visits for|table public\.visits (enable|force)/.test(l)).join("\n");
  const body = (s: string | undefined) => (s ?? "Run npm run gen to bundle this document.").replace(/^# .*\n/, "");
  return (
    <>
      <PageHeader path="/security" />
      <div className="mb-6 max-w-prose space-y-2"><p>This page says what works today, what exists only in the database schema and what is still planned. Jotno supports decisions. It never diagnoses or prescribes, and the clinical rules have not been reviewed by a clinician yet.</p><p className="flex flex-wrap items-center gap-2 text-sm">{S("Live")} runs in this demo {S("Partial")} works with a stated gap {S("In schema")} written in SQL, active once a database is connected {S("Planned")} not built</p></div>
      <AnchorNav items={[["authn", "Sign-in"], ["authz", "Permissions"], ["encryption", "Encryption"], ["privacy", "Privacy"], ["sovereignty", "Sovereignty"], ["compliance", "Compliance"], ["responsible-ai", "Responsible AI"], ["threat-model", "Threat model"], ["runbook", "Runbook"], ["red-team", "Red team"]]} />
      <div className="space-y-10">
        <Section id="authn" title="Sign-in">
          <Grid caption="Sign-in controls" head={STATUS_HEAD} rows={[
            ["Demo session", <>A cookie holds role, tenant and time, signed with HMAC-SHA256, hidden from scripts, valid for 12 hours. {usingDefaultSecret ? "This server uses the public demo constant as its secret, which the audit reports as a high finding." : "This server uses a private secret."}</>, S(usingDefaultSecret ? "Partial" : "Live")],
            ["Open demo access", "Anyone can pick the health worker or admin role. Evaluation needs this. It reaches synthetic data only.", S("Live")], ["Email sign-in with a one-time code", "Supabase Auth. Not connected in this demo.", S("Planned")], ["Second factor for admins", "Supabase Auth TOTP.", S("Planned")],
          ]} />
        </Section>
        <Section id="authz" title="Permissions" lead="Two layers. Roles decide what a person can do in the app. Database policies decide which tenant's rows a signed-in person can reach.">
          <Grid caption="Role permission matrix" head={["Permission", ...ROLES.map((r) => ROLE_LABEL[r])]} rows={PERMISSIONS.map((x) => [<code key="p" className="text-xs">{x}</code>, ...ROLES.map((r) => (DEFAULT_RBAC[r].includes(x) ? <span key={r} className="font-semibold text-primary">Yes</span> : <span key={r} className="text-muted-foreground">No</span>))])} />
          <p className="max-w-prose text-sm">This is the default matrix from <code>src/lib/rbac.ts</code>. The app uses it to mask names and limit buttons. Public demo API routes do not check it yet, because they return synthetic data only. You can edit a copy in <A href="/admin?tab=users">Admin</A>.</p>
          <h3 className="pt-2 font-semibold">Row level security {S("In schema")}</h3>
          <p className="max-w-prose text-sm">{cover.filter((c) => c.enabled && c.forced && c.policies).length} of {cover.length} tables have it enabled and forced, with a tenant policy. The tenant comes from the signed token or a membership row, never from the request.</p>
          <Code label="Row level security SQL excerpt">{`${helper}\n\n${visits}`.trim() || "Migration not bundled."}</Code>
        </Section>
        <Section id="encryption" title="Encryption and platform controls">
          <Grid caption="Encryption and platform controls" head={STATUS_HEAD} rows={[
            ["In transit", "The host serves HTTPS with TLS 1.2 or newer. A strict transport header keeps browsers on HTTPS.", S("Live")], ["At rest", "Supabase encrypts disks with AES-256. It applies once the database is connected.", S("In schema")],
            ["Field level", "Phone numbers and notes encrypted with a key per tenant.", S("Planned")], ["On the phone", "The demo keeps its state in browser storage without encryption. Real use needs an encrypted store and a device PIN.", S("Planned")],
            ["Secrets", <>Read from the environment on the server only. The <A href="/audit">global audit</A> scans browser files for them.</>, S("Live")], ["Security headers", "Content policy, transport, frame, type, referrer and permissions headers. Inline scripts are still allowed.", S("Partial")],
            ["Rate limiting", "Per address and route, counted inside one server instance. A shared counter is needed at scale.", S("Partial")], ["Audit log", "Hash-chained in the app. The schema also blocks update, delete and truncate on the log table.", S("Live")],
          ]} />
        </Section>
        <Section id="privacy" title="Privacy" lead="Collect little, ask first, keep it for a set time, and let people take it or remove it.">
          <Grid caption="Privacy controls" head={STATUS_HEAD} rows={[
            ["Collect less", "Voice audio is not stored. Triage has no field for religion, income or sex. Reports carry no names.", S("Live")], ["Remove names before AI", "Phones, emails, ID numbers and known names become tokens before a model call, then come back after. An unknown name in free text can slip through.", S("Partial")],
            ["Mask by role", "Admins and auditors see masked names. Adolescent records need an extra permission. The synthetic register still reaches the browser.", S("Partial")], ["Consent", "Recorded by purpose below. Sending a referral does not check it yet.", S("Partial")],
            ["Export and delete", "Work below on the demo data in this browser.", S("Live")], ["Automatic deletion", "Periods are proposed below. The scheduled job is not built.", S("Planned")],
          ]} />
          <h3 className="pt-2 font-semibold">Try it: consent, export and delete</h3>
          <PrivacyTools />
          <h3 className="pt-2 font-semibold">Proposed retention periods</h3>
          <Grid caption="Retention schedule" head={["Data", "Class", "Keep for", "Then"]} rows={RETENTION} />
        </Section>
        <Section id="sovereignty" title="Data sovereignty" lead="Hosting is pinned to Singapore, the closest supported region. The goal is to keep health records in Bangladesh when the programme requires it.">
          <Grid caption="Vendor data processing map" head={["Vendor", "What it does", "What it receives", "Where", "Now"]} rows={[
            ["Vercel", "Hosts the app", "Requests and synthetic demo state", "Functions pinned to sin1, Singapore. Static files are cached worldwide", S("Live")], ["Supabase", "Database and sign-in", "All tables", "ap-southeast-1, Singapore", S("In schema")],
            ["Google Gemini API", "Language model", "Tokenised text, no known names or phones", "Region not pinned. Check the terms for your plan", S("Partial")], ["Browser speech service", "Turns speech into text", "Audio of the voice note, handled by the browser maker", "Depends on the browser", S("Partial")], ["GitHub", "Source code", "Code and synthetic seed data", "Worldwide", S("Live")],
          ]} />
          <div className="max-w-prose space-y-2 text-sm"><p><strong>No training on customer data.</strong> Jotno does not train models. Edits become examples inside the same tenant. A pilot must use a paid model plan whose terms rule out training, because free plans may allow it.</p><p><strong>Residency roadmap (Target).</strong> First, Singapore with tokenised model calls. Next, a regional model endpoint under a signed processing agreement. Then, a database hosted in Bangladesh, with rules or a local model for triage and no health text leaving the country.</p></div>
        </Section>
        <Section id="compliance" title="Compliance map" lead="A working map, not legal advice and not a certification. Verify the current status of every law, schedule and guideline before real use.">
          <Grid caption="Compliance map" head={["Requirement", "Feature", "Evidence", "Status"]} rows={[
            ["Bangladesh Personal Data Protection Ordinance 2025", "Consent by purpose, export, delete, retention, audit log", <A key="e" href="#privacy">Privacy section</A>, <Tag key="s" tone="amber">Verify current status</Tag>], ["DGHS and DHIS2 reporting", "Weekly totals in a DHIS2-style CSV, not connected to DGHS", <A key="e" href="/app/reports">Reports</A>, <Tag key="s" tone="amber">Verify format</Tag>],
            ["National EPI vaccine schedule", "Date rules for doses and catch-up", <A key="e" href="/app/care">Care schedule</A>, <Tag key="s" tone="amber">Verify current table</Tag>], ["WHO IMCI and antenatal guidance", "Triage rules with a source on each, paraphrased", <A key="e" href="/app/triage">Triage</A>, <Tag key="s" tone="red">Needs clinical review</Tag>],
            ["WHO guidance on ethics of AI for health", "Human decision, reasons shown, parity test, model cards", <A key="e" href="#responsible-ai">Responsible AI</A>, <Tag key="s" tone="amber">Self-assessed</Tag>], ["HL7 FHIR", "Entities can map to Patient, Encounter, Observation, Immunization and ServiceRequest", <A key="e" href="/data#dictionary">Dictionary</A>, S("Planned")],
          ]} />
        </Section>
        <Section id="responsible-ai" title="Responsible AI">
          <Grid caption="Responsible AI controls" head={STATUS_HEAD} rows={[
            ["A person decides", "Any note field under 0.75 confidence must be confirmed. Referral slips always need approval. The worker can reject any draft.", S("Live")], ["Urgency only goes up", "Rules set the lowest triage level. The model may raise it and can never lower it.", S("Live")], ["Reasons on every answer", "Each AI answer has a Why? panel with reasons, confidence and sources, and a label that says it is an AI draft.", S("Live")],
            ["Red always shows help", <>Call <a className="font-medium underline" href="tel:999">999</a> or <a className="font-medium underline" href="tel:16263">16263</a>. These numbers appear on every Red case.</>, S("Live")], ["Prompt injection defence", "Guardian screens input and output. Untrusted text sits inside marked tags. Output must match a schema. Pattern rules can miss new wording.", S("Partial")], ["Content safety", "Guardian blocks bulk personal data requests and unsafe medical advice.", S("Partial")],
            ["Parity test", `${p.pairs} matched child cases, each scored as a girl and as a boy. Red as girl: ${p.redGirl}. Red as boy: ${p.redBoy}. Gap ${p.gap.toFixed(1)} points, target under 5. It is zero by design, because the rules cannot see sex. The live model path is not measured yet.`, S("Partial")],
          ]} />
          <h3 className="pt-2 font-semibold">Model cards</h3>
          <details className="rounded-lg border bg-card"><summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-medium">Nine agents: purpose, limits, evaluation and oversight</summary><div className="border-t p-4"><Md text={body(DOCS["model-cards"])} /></div></details>
        </Section>
        <Section id="threat-model" title="Threat model (STRIDE)">
          <Grid caption="STRIDE threat model" head={["Threat", "Example here", "What reduces it", "What is left"]} rows={[
            ["Spoofing", "Someone forges a session to act as a supervisor", "Signed cookie, checked in constant time", "Demo roles are open. Real sign-in is planned"], ["Tampering", "Someone edits a referral or the log after the fact", "State machine, hash chain, append-only table", "The newest hash has no outside copy"],
            ["Repudiation", "A user denies approving a slip", "Actor, role and time on every event", "Demo accounts are shared"], ["Information disclosure", "An attacker asks the copilot for all mothers' phones", "Guardian, tokenising, masking, tenant policies", "New attack wording. Lost phones without encryption"],
            ["Denial of service", "A flood of agent calls uses up the quota", "Rate limit, 8 second timeout, rules as backup", "The limit is per server instance"], ["Elevation of privilege", "A health worker opens admin controls", "Role matrix, role in signed token, policies per role", "Server routes must enforce roles before real data"],
          ]} />
        </Section>
        <Section id="runbook" title="Incident runbook"><Md text={body(DOCS.runbook)} /></Section>
        <RedTeamBox />
      </div>
    </>
  );
}
