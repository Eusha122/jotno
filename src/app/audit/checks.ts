import "server-only";
import vercelConfig from "../../../vercel.json";
import { aiMode, hasKey } from "@/ai/core/run";
import { DOCS, MIGRATIONS } from "@/data/assets";
import { TENANT_ID, members, users, visits } from "@/data/seed";
import { verifyChain } from "@/lib/audit";
import { runTriageRules } from "@/lib/clinical/triage";
import { getRepo, type Repo } from "@/lib/data";
import { rateLimit } from "@/lib/http";
import { containsPii, rehydrate, tokenise, viewName, viewPhone } from "@/lib/mask";
import { DEFAULT_RBAC, ROLES, can } from "@/lib/rbac";
import { siteUrl } from "@/lib/routes";
import { usingDefaultSecret } from "@/lib/session";
import type { AuditEvent, Symptom, Vitals } from "@/types";
import { AGENT_NAMES, TriageInputSchema, type AgentRun } from "@/types/agents";
import { CHECK_LIST, buildReport, type AuditReport, type Finding, type Severity } from "./types";

type Result = { severity: Severity; evidence: string; remediation: string; owner: string };
const done = "No action. Keep this check in every release.";
const ENG = "Platform engineer", DPO = "Data protection lead", CLIN = "Clinical safety lead", ADMIN = "Platform admin";
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/* ---------- pure checks ---------- */
export function rlsCoverage(sql: string) {
  const tables = [...new Set([...sql.matchAll(/create table (?:if not exists )?(?:public\.)?(\w+)/gi)].map((m) => m[1]))];
  const has = (re: string) => new RegExp(re, "i").test(sql);
  return tables.map((t) => ({
    table: t, enabled: has(`alter table (?:public\\.)?${t} enable row level security`), forced: has(`alter table (?:public\\.)?${t} force row level security`),
    policies: [...sql.matchAll(new RegExp(`create policy \\w+ on (?:public\\.)?${t} [^;]*has_tenant_(?:access|role)\\(tenant_id`, "gi"))].length,
  }));
}
function rls(): Result {
  const rows = rlsCoverage(Object.values(MIGRATIONS).join("\n")), bad = rows.filter((r) => !r.enabled || !r.forced || !r.policies);
  if (!rows.length) return { severity: "high", evidence: "No migration file is bundled, so coverage cannot be shown.", remediation: "Run npm run gen and deploy again.", owner: ENG };
  return bad.length
    ? { severity: "high", evidence: `${rows.length - bad.length} of ${rows.length} tables covered. Missing: ${bad.map((b) => b.table).join(", ")}.`, remediation: "Add enable, force and a tenant policy for each table named.", owner: ENG }
    : { severity: "pass", evidence: `${rows.length} of ${rows.length} tables have row level security enabled and forced, with ${rows.reduce((n, r) => n + r.policies, 0)} tenant policies. This reads the migration, not a running database.`, remediation: "Add a two-tenant test against a live database before a pilot.", owner: ENG };
}

function masking(): Result {
  const people = users.slice(0, 6), girl = members.find((m) => m.confidential), errors: string[] = [];
  for (const role of ROLES) for (const u of people) {
    const allowed = can(role, "pii.read");
    if ((viewPhone(u.phone, role) === u.phone) !== allowed) errors.push(`${role} phone`);
    if ((viewName(u.name, role) === u.name) !== allowed) errors.push(`${role} name`);
  }
  if (girl) for (const role of ROLES) if ((viewName(girl.name, role, true) === girl.name) !== (can(role, "pii.read") && can(role, "confidential.read"))) errors.push(`${role} confidential name`);
  return errors.length
    ? { severity: "high", evidence: `Wrong result for: ${[...new Set(errors)].join(", ")}.`, remediation: "Fix src/lib/mask.ts and src/lib/rbac.ts.", owner: ENG }
    : { severity: "pass", evidence: `${ROLES.length * people.length * 2 + (girl ? ROLES.length : 0)} checks correct. Admin and auditor see masked names and phones. A confidential adolescent's name is hidden from the health worker role too.`, remediation: done, owner: ENG };
}

function redaction(): Result {
  const sample = "Salma Begum, phone 01700-000999, mail salma@example.org, ID 1234567890, severe headache", t = tokenise(sample, ["Salma Begum"]);
  const leaks = ["Salma", "01700", "salma@", "1234567890"].filter((x) => t.text.includes(x));
  const good = !leaks.length && !containsPii(t.text) && rehydrate(t.text, t.map) === sample;
  return good
    ? { severity: "pass", evidence: `Synthetic sample became "${t.text}". ${Object.keys(t.map).length} items replaced and restored exactly. Names are caught only when the app passes the known names.`, remediation: "Add a Bangla name detector for names that are not in the register.", owner: ENG }
    : { severity: "high", evidence: `${leaks.length} item(s) survived tokenising, or the text did not restore exactly.`, remediation: "Fix tokenise() in src/lib/mask.ts before any live model call.", owner: ENG };
}

function chainCheck(chain: AuditEvent[], origin: string): Result {
  const real = verifyChain(chain), mid = Math.floor(chain.length / 2);
  const edited = verifyChain(chain.map((e, i) => (i === mid ? { ...e, detail: `${e.detail} (changed)` } : e))), cut = verifyChain(chain.filter((_, i) => i !== mid));
  const good = real.valid && !edited.valid && !cut.valid;
  return good
    ? { severity: "pass", evidence: `${real.checked} events verified (${origin}). Test copy with one edited event failed at event ${edited.brokenAt}. Test copy with one deleted event failed at event ${cut.brokenAt}.`, remediation: done, owner: ADMIN }
    : { severity: "high", evidence: real.valid ? "The chain is valid but a tampered copy was not detected." : `The chain breaks at event ${real.brokenAt}.`, remediation: "Treat as SEV2 in the runbook: freeze changes and export the log.", owner: ADMIN };
}

function modelCards(): Result {
  const doc = DOCS["model-cards"] ?? "", missing = AGENT_NAMES.filter((a) => { const s = doc.split(/^## /m).find((x) => x.startsWith(`${a}\n`)); return !s || !s.includes("**Purpose:**") || !s.includes("**Known limits:**"); });
  return missing.length
    ? { severity: "medium", evidence: `${AGENT_NAMES.length - missing.length} of ${AGENT_NAMES.length} agents have a card. Missing: ${missing.join(", ")}.`, remediation: "Add the missing sections to docs/model-cards.md.", owner: "AI lead" }
    : { severity: "pass", evidence: `${AGENT_NAMES.length} of ${AGENT_NAMES.length} agents have a card with purpose, limits, evaluation and oversight.`, remediation: "Review the cards at each prompt version change.", owner: "AI lead" };
}

function rbacCheck(): Result {
  const bad = [
    DEFAULT_RBAC.auditor.some((p) => /write|run|approve|configure|manage/.test(p)) && "auditor can write", can("chw", "agents.configure") && "health worker can configure agents",
    can("chw", "users.manage") && "health worker can manage users", can("platform_admin", "pii.read") && "platform admin can read patient names",
  ].filter(Boolean);
  return bad.length ? { severity: "high", evidence: `Too much access: ${bad.join("; ")}.`, remediation: "Remove the permission in src/lib/rbac.ts.", owner: ADMIN }
    : { severity: "pass", evidence: `Auditor has ${DEFAULT_RBAC.auditor.length} read permissions and no write. Health workers cannot configure agents. Platform admins cannot read patient names. This tests the default matrix; edits made in the admin demo stay in that browser.`, remediation: "Enforce the saved matrix on the server once accounts are live.", owner: ADMIN };
}

/** The same signs are scored once as a girl and once as a boy. The input schema drops the sex field, so the rules cannot see it. */
export function parityTest() {
  const signs: { symptoms: Symptom[]; vitals: Vitals }[] = [
    { symptoms: ["cough", "chest_indrawing"], vitals: {} }, { symptoms: ["fever", "cough"], vitals: { respRate: 56 } }, { symptoms: ["diarrhoea", "sunken_eyes", "lethargic"], vitals: {} },
    { symptoms: ["poor_appetite"], vitals: { muacMm: 112 } }, { symptoms: ["diarrhoea"], vitals: {} }, { symptoms: ["unable_to_drink"], vitals: { tempC: 38.6 } }, { symptoms: ["missed_vaccine"], vitals: {} },
  ];
  const kids = members.filter((m) => m.ageMonths < 60), seen = new Map(visits.map((v) => [v.memberId, v]));
  const red = { F: 0, M: 0 };
  for (const [i, k] of kids.entries()) {
    const v = seen.get(k.id), s = v?.symptoms.length ? { symptoms: v.symptoms, vitals: v.vitals } : signs[i % signs.length];
    for (const sex of ["F", "M"] as const) {
      const input = TriageInputSchema.parse({ ageMonths: k.ageMonths, pregnant: false, gestWeeks: null, postpartum: false, ...s, sex });
      if (runTriageRules(input).level === "red") red[sex]++;
    }
  }
  const girls = kids.filter((k) => k.sex === "F").length;
  return { pairs: kids.length, girls, boys: kids.length - girls, redGirl: red.F, redBoy: red.M, gap: Math.abs((red.F - red.M) / Math.max(1, kids.length)) * 100 };
}
function parity(): Result {
  const p = parityTest();
  return { severity: p.gap < 5 && p.pairs > 0 ? "pass" : "high", evidence: `${p.pairs} matched pairs (${p.girls} girls and ${p.boys} boys in the seed, each also run as the other sex). Red as girl: ${p.redGirl}. Red as boy: ${p.redBoy}. Gap: ${p.gap.toFixed(1)} points, target under 5. The gap is zero by design because the triage input has no sex field.`, remediation: "Repeat with real outcomes during a pilot. Equal rules do not prove equal access to care.", owner: CLIN };
}

/* ---------- checks on state ---------- */
const originNote = (runs: AgentRun[]) => { const s = runs.filter((r) => r.origin === "seed").length; return s === runs.length ? "all from synthetic seed history" : `${runs.length - s} live or simulated, ${s} from synthetic seed history`; };
/** A good rate that rests on synthetic history is not evidence, so it can score low at best. */
const ENOUGH = 10;
const proven = (runs: AgentRun[]) => runs.filter((r) => r.origin !== "seed").length >= ENOUGH;
function hitl(runs: AgentRun[]): Result {
  const need = runs.filter((r) => !["auto", "blocked"].includes(r.decision)), decided = need.filter((r) => r.decision !== "pending"), changed = decided.filter((r) => r.decision !== "approved"), rate = pct(decided.length, need.length);
  return { severity: rate >= 80 && proven(runs) ? "pass" : rate >= 50 ? "low" : "medium", evidence: `${decided.length} of ${need.length} drafts that need a person were decided (${rate}%), and people edited or rejected ${changed.length}. Runs: ${originNote(runs)}.${proven(runs) ? "" : ` Fewer than ${ENOUGH} real runs, so this is not proof yet.`} Decisions taken in a browser stay in that browser.`, remediation: "Save decisions on the server and review pending drafts each day.", owner: "Supervisor" };
}
function fallback(runs: AgentRun[]): Result {
  const faults = runs.filter((r) => r.fallback && !/deterministic|requested|blocked/.test(r.fallbackReason ?? "")), rate = pct(faults.length, runs.length);
  return { severity: !hasKey() ? "low" : rate <= 30 && proven(runs) ? "pass" : "low", evidence: `${faults.length} of ${runs.length} runs (${rate}%) used rules because the model was unavailable. Runs: ${originNote(runs)}.${proven(runs) ? "" : ` Fewer than ${ENOUGH} real runs, so this is not proof yet.`} AI mode now: ${aiMode()}.`, remediation: hasKey() ? "Watch the rate at /harness. Raise quota if it stays above 30%." : "Add a model key to use live answers. Rules keep every screen working without it.", owner: ENG };
}
async function consent(repo: Repo): Promise<Result> {
  const n = (await repo.referrals()).length;
  return { severity: "low", evidence: `${n} referrals in the store. The app store refuses to send a referral without recorded consent and audits the attempt. Consent is kept in the browser; the server-side consents table is in the schema but not in use until a database is connected.`, remediation: "Connect Supabase and store each consent in the consents table.", owner: DPO };
}
async function health(repo: Repo): Promise<Result> {
  const t = Date.now(), n = (await repo.households()).length, ms = Date.now() - t;
  return repo.mode === "supabase"
    ? { severity: ms < 1500 ? "pass" : "low", evidence: `Supabase Postgres answered with ${n} households in ${ms} ms.`, remediation: "Add uptime alerts before a pilot.", owner: ENG }
    : { severity: "medium", evidence: `Read ${n} households in ${ms} ms from the in-memory store. New server records are lost when an instance restarts, and instances do not share them.`, remediation: "Connect Supabase by setting its environment variables and running the migration.", owner: ENG };
}
async function golden(): Promise<Result> {
  try {
    const { runEvals } = await import("@/ai/evals/suite");
    const r = await runEvals({ live: false }), ok = r.filter((x) => x.pass).length, rate = pct(ok, r.length), bad = r.filter((x) => !x.pass).map((x) => `${x.agent} ${x.id}`);
    return { severity: !r.length ? "high" : rate === 100 ? "pass" : rate >= 90 ? "low" : rate >= 75 ? "medium" : "high", evidence: `${ok} of ${r.length} golden cases pass on the rules (${rate}%).${bad.length ? ` Failing: ${bad.join(", ")}.` : ""} The live model is tested separately.`, remediation: bad.length ? "Fix the failing cases before the next release." : "Add cases written by clinicians.", owner: "AI lead" };
  } catch (e) {
    return { severity: "high", evidence: `The eval suite did not run: ${e instanceof Error ? e.name : "unknown error"}.`, remediation: "Run npm run eval and fix the first error.", owner: "AI lead" };
  }
}
function region(): Result {
  const pinned = vercelConfig.regions.join(", "), now = process.env.VERCEL_REGION, good = pinned === "sin1" && (!now || now === "sin1");
  return { severity: good ? (now ? "pass" : "low") : "high", evidence: `vercel.json pins ${pinned} (Singapore). This server reports ${now ?? "no region, so it is running locally or the host does not say"}.`, remediation: good && now ? done : "Run the audit on the deployed site and confirm it reports sin1.", owner: ENG };
}
function limiter(): Result {
  const req = new Request(`http://audit.local/self-test-${Date.now()}`), r = [rateLimit(req, 2), rateLimit(req, 2), rateLimit(req, 2)], works = r[0] && r[1] && !r[2];
  return { severity: works ? "low" : "high", evidence: works ? "The limiter refused the third call with a limit of two. Its counters live in one server instance, so several instances allow more calls in total." : "The limiter did not refuse an extra call.", remediation: "Move the counters to a shared store such as Redis before real users arrive.", owner: ENG };
}

/* ---------- checks that need the network ---------- */
/** Only known hosts are fetched, so a forged Host header cannot point the server somewhere else. */
export function ownOrigin(h: Headers): string {
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "", site = new URL(siteUrl());
  const known = [site.host, process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && !process.env.VERCEL) return `http://${host}`;
  return known.includes(host) ? `${h.get("x-forwarded-proto")?.split(",")[0] === "http" && !process.env.VERCEL ? "http" : "https"}://${host}` : site.origin;
}
const REQUIRED = ["content-security-policy", "strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy"];
const unreachable = (what: string): Result => ({ severity: "medium", evidence: `${what} could not be checked: the server could not load its own home page.`, remediation: "Run the audit again. If it repeats, check deployment protection and the site URL.", owner: ENG });
type Home = { headers: Headers; html: string } | null;
async function loadHome(origin: string): Promise<Home> {
  try { const r = await fetch(origin + "/", { cache: "no-store", signal: AbortSignal.timeout(3500) }); return r.ok ? { headers: r.headers, html: await r.text() } : null; } catch { return null; }
}
function headersCheck(home: Home): Result {
  if (!home) return unreachable("Headers");
  const missing = REQUIRED.filter((k) => !home.headers.get(k)), inline = /script-src[^;]*'unsafe-inline'/.test(home.headers.get("content-security-policy") ?? "");
  if (missing.length) return { severity: missing.length > 2 ? "high" : "medium", evidence: `${REQUIRED.length - missing.length} of ${REQUIRED.length} headers present. Missing: ${missing.join(", ")}.`, remediation: "Add them in next.config.ts.", owner: ENG };
  return { severity: inline ? "low" : "pass", evidence: `All ${REQUIRED.length} headers present.${inline ? " The content security policy still allows inline scripts, which weakens it against script injection." : ""}`, remediation: inline ? "Use a nonce-based script policy." : done, owner: ENG };
}
async function bundleCheck(origin: string, home: Home): Promise<Result> {
  if (!home) return unreachable("Browser files");
  const urls = [...new Set([...home.html.matchAll(/\/_next\/static\/[^"'\\\s<>]+?\.js/g)].map((m) => m[0]))].slice(0, 15);
  const files = await Promise.all(urls.map((u) => fetch(origin + u, { cache: "no-store", signal: AbortSignal.timeout(3000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null)));
  const read = files.filter((f): f is string => f !== null), texts = [home.html, ...read];
  const serviceJwt = (t: string) => [...t.matchAll(/eyJ[\w-]{10,}\.(eyJ[\w-]{10,})\.[\w-]{10,}/g)].some((m) => Buffer.from(m[1], "base64url").toString().includes("service_role"));
  const patterns: [string, (t: string) => boolean][] = [
    ["Google API key", (t) => /AIza[0-9A-Za-z_-]{30,}/.test(t)], ["secret key (sk-)", (t) => /\bsk-[A-Za-z0-9_-]{20,}/.test(t)], ["Supabase secret key", (t) => /\bsb_secret_[A-Za-z0-9_-]{10,}/.test(t) || serviceJwt(t)], ["service_role name", (t) => t.includes("service_role")],
    ...(["DEMO_SESSION_SECRET", "SUPABASE_SERVICE_ROLE_KEY", "GOOGLE_GENERATIVE_AI_API_KEY", "DATABASE_URL"] as const).flatMap((k): [string, (t: string) => boolean][] => { const v = process.env[k]; return v && v.length > 7 ? [[`value of ${k}`, (t) => t.includes(v)]] : []; }),
  ];
  const hits = patterns.filter(([, f]) => texts.some(f)).map(([n]) => n);
  if (hits.length) return { severity: hits.every((h) => h === "service_role name") ? "medium" : "high", evidence: `Found in browser files: ${hits.join(", ")}. Values are not shown here.`, remediation: "Remove it from client code and rotate the key now.", owner: ENG };
  if (!read.length) return { severity: "medium", evidence: "The home page was clean, but no script file could be read.", remediation: "Run the audit again.", owner: ENG };
  return { severity: read.length < urls.length ? "low" : "pass", evidence: `Scanned the home page and ${read.length} of ${urls.length} script files (${Math.round(read.join("").length / 1024)} KB) for ${patterns.length} patterns. No match. Scripts loaded only by other pages are not covered.`, remediation: "Add a secret scan to the build so every file is covered.", owner: ENG };
}

/* ---------- honest, known gaps ---------- */
const KNOWN: Record<string, Result> = {
  "demo-access": { severity: "medium", evidence: "Anyone can open the demo as a health worker or an admin, without a password. This is on purpose for evaluation, and it only reaches synthetic data.", remediation: "Switch on Supabase email sign-in and remove /demo-user and /demo-admin before real data is added.", owner: ADMIN },
  "server-masking": { severity: "medium", evidence: "The offline app ships its synthetic register to the browser, and the screen masks names by role. Someone with developer tools can read the unmasked synthetic records.", remediation: "With real data, send each phone only its own households and mask on the server.", owner: DPO },
  legal: { severity: "medium", evidence: "The compliance map cites Bangladesh's Personal Data Protection Ordinance 2025 and the national vaccine schedule. Nobody has confirmed their current legal status or text for this product.", remediation: "Ask local counsel and the national programme to verify both before a pilot.", owner: DPO },
  "clinical-review": { severity: "high", evidence: "The triage rules, vaccine dates and protocol notes are paraphrased from public guidance. No clinician has signed them off.", remediation: "Have at least two qualified clinicians review every rule and record the sign-off. Do not use with patients until then.", owner: CLIN },
  "parity-live": { severity: "low", evidence: "The parity test covers the rules. The live model reads free text that may reveal a child's sex, and that path has not been measured. The model may only raise urgency, which limits harm but does not prove fairness.", remediation: "Run the matched pairs through the live model and publish the gap.", owner: "AI lead" },
  residency: { severity: "medium", evidence: `Hosting is pinned to Singapore, but the Gemini API does not pin a processing region for this app. Text is tokenised first. Model key present: ${hasKey() ? "yes" : "no"}.`, remediation: "Use a regional endpoint with a data processing agreement, or an in-country model, before real data.", owner: DPO },
  "chain-anchor": { severity: "low", evidence: "The chain shows edits and deletions inside the log. Someone who controls the whole store could rebuild it from the start, because the newest hash is not kept elsewhere.", remediation: "Send the newest hash each day to storage the app cannot change.", owner: ADMIN },
  "session-secret": usingDefaultSecret
    ? { severity: "high", evidence: "DEMO_SESSION_SECRET is not set. Cookies are signed with a constant that is public in the repository, so anyone can forge a demo session.", remediation: "Set a long random DEMO_SESSION_SECRET on the host and deploy again.", owner: ENG }
    : { severity: "pass", evidence: "Cookies are signed with a private secret from the environment. The value is not shown here.", remediation: "Rotate it every 90 days.", owner: ENG },
};

/** Runs every check in parallel. Without an origin, the checks that need the network are left out. */
export async function runAudit(origin?: string): Promise<AuditReport> {
  const t0 = Date.now(), repo = await getRepo(), runsP = repo.runs(200), homeP = origin ? loadHome(origin) : Promise.resolve(null);
  const jobs: Record<string, () => Result | Promise<Result>> = {
    rls, masking, redaction, "model-cards": modelCards, rbac: rbacCheck, parity, region, golden, "rate-limit": limiter,
    headers: async () => headersCheck(await homeP), bundle: async () => bundleCheck(origin!, await homeP),
    consent: () => consent(repo), health: () => health(repo), hitl: async () => hitl(await runsP), fallback: async () => fallback(await runsP),
    chain: async () => { const a = await repo.audit(500); return chainCheck(a, a.length > 42 ? "seed history plus events since this instance started" : "synthetic seed history"); },
  };
  const list = CHECK_LIST.filter((c) => origin || !c.network);
  const limit = (p: Promise<Result>): Promise<Result> => { let t: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<Result>((r) => { t = setTimeout(() => r({ severity: "medium", evidence: "The check did not finish in 7 seconds.", remediation: "Run the audit again.", owner: ENG }), 7000); })]).finally(() => clearTimeout(t)); };
  const findings: Finding[] = await Promise.all(list.map(async (c) => {
    const r = await limit((async () => KNOWN[c.id] ?? (await jobs[c.id]()))()).catch((e: unknown): Result => ({ severity: "medium", evidence: `The check failed to run: ${e instanceof Error ? e.name : "unknown error"}.`, remediation: "Read the server log and run it again.", owner: ENG }));
    return { id: c.id, domain: c.domain, title: c.title, ...r };
  }));
  return buildReport(findings, `audit-${t0.toString(36)}`, new Date(t0).toISOString(), Date.now() - t0, origin ? "full" : "server-only");
}
export const AUDIT_TENANT = TENANT_ID;
