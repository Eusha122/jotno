/** EPI and ANC date rules. Demo schedule: verify against the current national EPI and ANC guidance before real use. */
import type { CareInput, CareItem, CareOutput } from "@/types/agents";
import { addDays, diffDays, fmtDate } from "../clock";

export const EPI = [
  { code: "BCG", label: "BCG", labelBn: "বিসিজি", day: 0 },
  { code: "PENTA1", label: "Penta-1, OPV-1, PCV-1, fIPV-1", labelBn: "পেন্টা-১, ওপিভি-১, পিসিভি-১, এফআইপিভি-১", day: 42 },
  { code: "PENTA2", label: "Penta-2, OPV-2, PCV-2", labelBn: "পেন্টা-২, ওপিভি-২, পিসিভি-২", day: 70 },
  { code: "PENTA3", label: "Penta-3, OPV-3, PCV-3, fIPV-2", labelBn: "পেন্টা-৩, ওপিভি-৩, পিসিভি-৩, এফআইপিভি-২", day: 98 },
  { code: "MR1", label: "MR-1 (measles-rubella)", labelBn: "এমআর-১ (হাম-রুবেলা)", day: 270 },
  { code: "MR2", label: "MR-2 (measles-rubella)", labelBn: "এমআর-২ (হাম-রুবেলা)", day: 450 },
] as const;
export const ANC = [12, 20, 26, 30, 34, 36, 38, 40].map((week, i) => ({
  code: `ANC${i + 1}`, label: `ANC contact ${i + 1} (week ${week})`, labelBn: `গর্ভকালীন সেবা ${i + 1} (${week} সপ্তাহ)`, day: week * 7,
}));
export const PNC = [1, 3, 10, 42].map((d, i) => ({ code: `PNC${i + 1}`, label: `PNC visit ${i + 1} (day ${d})`, labelBn: `প্রসবোত্তর সেবা ${i + 1} (${d} দিন)`, day: d }));
/** Days of grace before an item counts as overdue */
export const GRACE = 7;
export const gestWeeks = (lmp: string, today: string) => Math.floor(diffDays(today, lmp) / 7);

export function runCareRules(i: CareInput): CareOutput {
  const anchor = i.lmp ?? i.birthDate;
  const plan = i.lmp ? ANC : EPI;
  if (!anchor) return {
    items: [], confidence: 0.4, reasons: ["Birth date unknown: ask for the EPI card or estimate from a local event calendar."], sources: ["EPI schedule (verify)"],
    summaryEn: "Birth date unknown. Confirm the date before planning doses.", summaryBn: "জন্ম তারিখ জানা নেই। ডোজ ঠিক করার আগে তারিখ নিশ্চিত করুন।",
  };
  const items: CareItem[] = plan.map((p) => {
    let dueDate = addDays(anchor, p.day), note = "";
    const late = diffDays(i.today, dueDate), done = i.done.includes(p.code);
    let status: CareItem["status"] = done ? "done" : late > GRACE ? "overdue" : late >= -7 ? "due" : "upcoming";
    if (status === "overdue") note = i.lmp ? "Combine with the next contact." : "Catch-up: give at the next session; keep 4 weeks between doses of the same vaccine.";
    if (!done && i.floodedSessionDate && i.movedSessionDate && (status === "due" || status === "overdue")) {
      status = "rescheduled"; dueDate = i.movedSessionDate; note = `Session on ${fmtDate(i.floodedSessionDate)} flooded; moved to ${fmtDate(i.movedSessionDate)}.`;
    }
    return { code: p.code, label: p.label, labelBn: p.labelBn, dueDate, status, daysOverdue: status === "overdue" ? late : 0, note };
  });
  const od = items.filter((x) => x.status === "overdue").length, due = items.filter((x) => x.status === "due").length;
  return {
    items, confidence: 0.97, sources: [i.lmp ? "WHO ANC recommendations (8 contacts)" : "National EPI schedule (verify)"],
    reasons: [`Counted from ${i.lmp ? "last period" : "birth"} on ${fmtDate(anchor)}`, `${od} overdue, ${due} due now`],
    summaryEn: `${od} overdue and ${due} due now.`, summaryBn: `${od}টি বাকি পড়েছে, ${due}টি এখন দিতে হবে।`,
  };
}
