import "server-only";
import { GROUPS, RUBRIC, type GroupId } from "@/components/judge/rubric";
import { CHECKS } from "./checks";

export interface JudgeCriterion { id: string; title: string; group: GroupId; status: "pass" | "fail"; claim: string; detail: string; promptSections: string; evidence: { label: string; href: string }[] }
export interface JudgeReport {
  generatedAt: string; note: string; summary: { pass: number; total: number };
  groups: { id: GroupId; title: string; weight: number; pass: number; total: number }[]; criteria: JudgeCriterion[];
}
/** Runs every check now. A check that throws counts as a failure, so the report always arrives. */
export async function judgeReport(): Promise<JudgeReport> {
  const criteria = await Promise.all(RUBRIC.map(async ({ check, ...c }): Promise<JudgeCriterion> => {
    const r = await Promise.resolve().then(() => CHECKS[check]()).catch((e: unknown) => ({ pass: false, detail: `The check could not run: ${e instanceof Error ? e.message.slice(0, 160) : "unknown error"}` }));
    return { ...c, status: r.pass ? "pass" : "fail", detail: r.detail };
  }));
  return {
    generatedAt: new Date().toISOString(), note: "Automated self-checks run by the app itself. They are evidence, not a score from the judges.",
    summary: { pass: criteria.filter((c) => c.status === "pass").length, total: criteria.length },
    groups: GROUPS.map((g) => { const own = criteria.filter((c) => c.group === g.id); return { ...g, pass: own.filter((c) => c.status === "pass").length, total: own.length }; }), criteria,
  };
}
