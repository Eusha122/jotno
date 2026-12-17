import { members, pregnancies, vaccinations } from "@/data/seed";
import { runCareRules } from "@/lib/clinical/schedule";
import { DEMO_TODAY, addDays } from "@/lib/clock";
import type { Member, Visit } from "@/types";
import type { CareItem, CareOutput } from "@/types/agents";

const PREG = new Map(pregnancies.map((p) => [p.memberId, p]));
const GIVEN = new Map<string, Map<string, string>>();
for (const v of vaccinations) if (v.givenDate) { const m = GIVEN.get(v.memberId) ?? new Map<string, string>(); m.set(v.code, v.givenDate); GIVEN.set(v.memberId, m); }
export const givenDate = (memberId: string, code: string) => GIVEN.get(memberId)?.get(code);
/** Pregnant women and children under five */
export const CARE_PEOPLE: Member[] = members.filter((m) => PREG.has(m.id) || m.ageMonths < 60);

/** Schedule for one person: dates from the rules, done from the seed records plus what was marked in the app. */
export function careFor(m: Member, marked: string[] = []): CareOutput {
  const p = PREG.get(m.id);
  return p ? runCareRules({ birthDate: null, lmp: p.lmp, today: DEMO_TODAY, done: [...p.ancDone, ...marked] })
    : runCareRules({ birthDate: m.ageMonths < 60 ? m.birthDate : null, lmp: null, today: DEMO_TODAY, done: [...(GIVEN.get(m.id)?.keys() ?? []), ...marked] });
}
export interface CareRow { id: string; member: Member; item: CareItem; kind: "anc" | "epi" }
export function careRows(careDone: Record<string, string[]>): CareRow[] {
  return CARE_PEOPLE.flatMap((m) => careFor(m, careDone[m.id]).items.filter((i) => i.status === "due" || i.status === "overdue").map((item) => ({ id: `${m.id}-${item.code}`, member: m, item, kind: PREG.has(m.id) ? "anc" as const : "epi" as const })))
    .sort((a, b) => b.item.daysOverdue - a.item.daysOverdue);
}

/** Synthetic monthly MUAC series that ends at the last recorded value. Deterministic: depends only on the member. */
export function muacSeries(m: Member, visits: Visit[]): { date: string; mm: number }[] {
  const latest = visits.find((v) => v.memberId === m.id && v.source !== "seed" && v.vitals.muacMm)?.vitals.muacMm ?? m.muacMm;
  if (!latest || m.ageMonths >= 60) return [];
  const n = Math.max(1, Math.min(8, m.ageMonths - 5)), seed = Number(m.id.slice(2)), slope = latest < 125 ? -2.2 : 1.1;
  return Array.from({ length: n }, (_, i) => {
    const back = n - 1 - i, wobble = back ? ((seed * (i + 3)) % 5) - 2 : 0;
    return { date: addDays(DEMO_TODAY, -30 * back), mm: Math.round(latest - slope * back + wobble) };
  });
}
