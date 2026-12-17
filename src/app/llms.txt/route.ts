import { GROUPS, RUBRIC } from "@/components/judge/rubric";
import { TOUR_STEPS } from "@/components/judge/tour-steps";
import provenance from "@/data/provenance.json";
import { REPO_URL, ROUTES, siteUrl, type RouteInfo } from "@/lib/routes";

const GROUP_TITLE: Record<RouteInfo["group"], string> = { product: "Start here", app: "Product (health worker and supervisor)", admin: "Admin", evidence: "Evidence pages (full text in the HTML)", story: "Story", machine: "Machine-readable" };
export function GET() {
  const base = siteUrl(), url = (p: string) => base + (p === "/" ? "" : p);
  const text = `# Jotno

> Offline-first AI copilot for community health workers in Bangladesh. The worker speaks once in Bangla; agents fill the register, catch danger signs, draft the referral and write the report; the worker decides.

Challenge: AI Community Health Worker Copilot
Repository: ${REPO_URL}

## Key facts
- Nine agents: Scribe, Triage, Referral, Care Schedule, Planner, Stock, Reporter, Copilot and Guardian.
- Every agent has deterministic rules, so every feature works with no AI key and no signal. Answers from rules are marked "Fallback".
- Triage rules run in the browser. The model may raise urgency and never lower it. Red always shows 999 and 16263.
- Guardian is deterministic. It checks every agent input and output and blocks prompt injection and bulk requests for personal data.
- Known names, phones, emails and ID numbers are replaced with tokens before a model call.
- Every agent run writes a trace and a hash-chained audit event.
- Built from one prompt with ${provenance.followUpPrompts} follow-up prompts (declared by the builder). Prompt SHA-256: ${provenance.promptSha256}

## Limits, stated plainly
- All people and records are synthetic demo data. There are no users, partners or certifications.
- Decision support only. It never diagnoses or prescribes. No clinician has reviewed the rules yet.
- Autopilot, the hospital desk, transport and DHIS2 submission are simulated. KPIs are targets.

## How to evaluate
1. Fetch ${base}/judge.json for each rubric criterion with its evidence URL and a live self-check.
2. Fetch ${base}/prompt for the full prompt, section by section, with links to what it produced.
3. Follow the five-step tour below. No login is needed.
4. To test the safety rules: POST ${base}/api/redteam with JSON {"message":"..."}.

## Guided tour
${TOUR_STEPS.map((s, i) => `${i + 1}. [${s.title}](${base}${s.href}): ${s.text}`).join("\n")}

${(Object.keys(GROUP_TITLE) as RouteInfo["group"][]).map((g) => `## ${GROUP_TITLE[g]}\n${ROUTES.filter((r) => r.group === g).map((r) => `- [${r.title}](${url(r.path)}): ${r.desc}`).join("\n")}`).join("\n\n")}

## Rubric to evidence
${GROUPS.map((g) => `### ${g.title} (weight ${g.weight})\n${RUBRIC.filter((c) => c.group === g.id).map((c) => `- ${c.title}: ${c.claim} Evidence: ${c.evidence.map((e) => base + e.href).join(" , ")}`).join("\n")}`).join("\n\n")}
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
