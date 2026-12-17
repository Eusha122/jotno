import { judgeReport } from "@/app/api/judge/report";
import { TOUR_STEPS } from "@/components/judge/tour-steps";
import provenance from "@/data/provenance.json";
import { REPO_URL, siteUrl } from "@/lib/routes";
export const dynamic = "force-dynamic";
/** Flat, absolute-URL version of /api/judge for AI evaluators. */
export async function GET() {
  const base = siteUrl(), r = await judgeReport(), group = new Map(r.groups.map((g) => [g.id, g]));
  return Response.json({
    product: "Jotno", challenge: "AI Community Health Worker Copilot",
    summary: "Offline-first AI copilot for community health workers in Bangladesh. The worker speaks once in Bangla; agents fill the register, catch danger signs, draft the referral and write the report; the worker decides.",
    notes: [r.note, "All people and records are synthetic demo data. Autopilot is a simulation. The product has no users yet.", "Decision support only: Jotno never diagnoses or prescribes."],
    links: { home: base, demoUser: `${base}/demo-user`, demoAdmin: `${base}/demo-admin`, autopilot: `${base}/app/autopilot?play=1`, kiosk: `${base}/?kiosk=1`, prompt: `${base}/prompt`, llms: `${base}/llms.txt`, sitemap: `${base}/sitemap.xml`, repository: REPO_URL },
    provenance: { promptSha256: provenance.promptSha256, promptWords: provenance.promptWords, buildMinutes: provenance.buildMinutes, prompts: provenance.prompts, followUpPrompts: provenance.followUpPrompts },
    tour: TOUR_STEPS.map((s, i) => ({ step: i + 1, title: s.title, url: base + s.href })),
    generatedAt: r.generatedAt, selfChecks: r.summary,
    criteria: r.criteria.map((c) => ({
      id: c.id, group: group.get(c.group)?.title, groupWeight: group.get(c.group)?.weight, criterion: c.title, claim: c.claim, status: c.status, checked: c.detail, promptSections: c.promptSections,
      evidenceUrl: base + c.evidence[0].href, evidence: c.evidence.map((e) => ({ label: e.label, url: base + e.href })),
    })),
  });
}
