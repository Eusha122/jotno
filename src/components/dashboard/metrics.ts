/** Pure numbers shared by the dashboard, reports, team view and the daily brief route. No React, no browser APIs. */
import { VILLAGES, households, members, vaccinations } from "@/data/seed";
import { DEMO_NOW, DEMO_TODAY, addDays, addMinutes, diffDays } from "@/lib/clock";
import { GRACE } from "@/lib/clinical/schedule";
import type { Household, Level, Medicine, Member, Visit } from "@/types";
import type { ReporterInput, StockInput } from "@/types/agents";

export const hhById = new Map<string, Household>(households.map((h) => [h.id, h]));
export const memberById = new Map<string, Member>(members.map((m) => [m.id, m]));
export const villageOf = (householdId: string) => hhById.get(householdId)?.village ?? "Unknown";
/** Bangla village names in report text that the agents write with English place names. */
export const villagesBn = (text: string) => VILLAGES.reduce((x, v) => x.replaceAll(v.name, v.bn), text);
export const chwOfMember = (memberId: string) => hhById.get(memberById.get(memberId)?.householdId ?? "")?.chwId;

/** Dhaka calendar day. Visits saved live carry the real clock, so anything after the demo day counts as today. */
export const visitDay = (iso: string) => {
  const d = addMinutes(iso, 360).slice(0, 10);
  return d > DEMO_TODAY ? DEMO_TODAY : d;
};
export const lastDays = (n: number) => Array.from({ length: n }, (_, i) => addDays(DEMO_TODAY, i - n + 1));
export const inLastDays = (v: Visit, n: number) => diffDays(DEMO_TODAY, visitDay(v.date)) < n;

export interface LevelRow extends Record<Level, number> { key: string; label: string }
export function countByLevel<T>(rows: T[], keys: { key: string; label: string }[], keyOf: (r: T) => string, levelOf: (r: T) => Level): LevelRow[] {
  const out = new Map(keys.map((k) => [k.key, { ...k, red: 0, yellow: 0, green: 0 }]));
  for (const r of rows) { const row = out.get(keyOf(r)); if (row) row[levelOf(r)] += 1; }
  return [...out.values()];
}

/** Doses past the 7-day grace period, not yet given here or on the card. */
export function overdueDoses(careDone: Record<string, string[]>, chwId?: string) {
  return vaccinations.filter((x) => !x.givenDate && diffDays(DEMO_TODAY, x.dueDate) > GRACE && !careDone[x.memberId]?.includes(x.code) && (!chwId || chwOfMember(x.memberId) === chwId));
}

export const stockInput = (medicines: Medicine[]): StockInput => ({
  today: DEMO_TODAY,
  items: medicines.map((m) => ({ medicineId: m.id, name: m.name, onHand: m.onHand, usage14d: m.usage14d, expiry: m.expiry, leadDays: m.leadDays })),
});

/** Village counts only: no names, phones or member ids leave the register. Dates are shifted to Dhaka time. */
export function reporterInput(visits: Visit[], periodDays = 7): ReporterInput {
  return {
    periodDays, today: DEMO_TODAY,
    visits: visits.filter((v) => inLastDays(v, periodDays)).map((v) => ({
      date: addMinutes(v.date > DEMO_NOW ? DEMO_NOW : v.date, 360), village: villageOf(v.householdId), type: v.type, level: v.level, symptoms: v.symptoms,
    })),
  };
}

/** ISO 8601 week in DHIS2 form, e.g. 2026W51. */
export function isoWeek(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const year = d.getUTCFullYear(), week = Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7);
  return `${year}W${String(week).padStart(2, "0")}`;
}
