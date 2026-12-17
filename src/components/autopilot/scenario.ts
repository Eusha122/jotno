/** The scripted flood day (§1.7). Simulated: 40 events on synthetic data. Scores, slips, stock and the block come from the real rules. */
import { guardianFallback } from "@/ai/fallbacks/guardian";
import { plannerFallback, referralFallback, reporterFallback, stockFallback } from "@/ai/fallbacks/operations";
import { scribeFallback } from "@/ai/fallbacks/scribe";
import { ATTACK, DEMO_CHW, SAMPLE_NOTES, facilities, households, medicines, planItems } from "@/data/seed";
import { runCareRules } from "@/lib/clinical/schedule";
import { runTriageRules } from "@/lib/clinical/triage";
import { DEMO_NOW, DEMO_TODAY, addDays, addMinutes, toBnDigits } from "@/lib/clock";
import type { Level } from "@/types";
import type { AgentName } from "@/types/agents";

export type EventKind = "handoff" | "approval" | "attack" | "network" | "score";
export interface ScenarioEvent {
  n: number; kind: EventKind; from: AgentName; to: AgentName | null; at: string;
  decision: string; decisionBn: string; reason: string; reasonBn: string; confidence: number;
  level?: Level; score?: number; online: boolean;
  /** full reasons, shown as an open "Why?" */
  why?: { reasons: string[]; sources: string[] };
  /** scoreboard change caused by this event */
  add?: { danger?: number; synced?: number; blocked?: number };
  approve?: { label: string; labelBn: string };
}

const b = toBnDigits;
const salmaNote = scribeFallback({ note: SAMPLE_NOTES[0] });
const salma = runTriageRules({ ageMonths: 312, pregnant: true, gestWeeks: 34, postpartum: false, symptoms: salmaNote.symptoms, vitals: salmaNote.vitals });
const babyNote = scribeFallback({ note: SAMPLE_NOTES[1] });
const baby = runTriageRules({ ageMonths: babyNote.ageMonths, pregnant: false, gestWeeks: null, postpartum: false, symptoms: babyNote.symptoms, vitals: babyNote.vitals });
const dehydNote = scribeFallback({ note: SAMPLE_NOTES[2] });
const dehyd = runTriageRules({ ageMonths: 20, pregnant: false, gestWeeks: null, postpartum: false, symptoms: dehydNote.symptoms, vitals: dehydNote.vitals });
const muacNote = scribeFallback({ note: SAMPLE_NOTES[3] });
const muac = runTriageRules({ ageMonths: 11, pregnant: false, gestWeeks: null, postpartum: false, symptoms: muacNote.symptoms, vitals: muacNote.vitals });
const typo = scribeFallback({ note: SAMPLE_NOTES[5] });
const slip = referralFallback({ memberId: "m-001", patientName: "Salma Begum", level: salma.level, score: salma.score, dangerSigns: salma.dangerSigns, gestWeeks: 34, village: "Rajanagar", flooded: true, obstetric: true, facilities });
const report = reporterFallback({ periodDays: 2, today: DEMO_TODAY, visits: [0, 9, 20, 31].map((h) => ({ date: addMinutes(DEMO_NOW, -h * 60), village: "Taral", type: "child" as const, level: "yellow" as const, symptoms: ["diarrhoea" as const] })) });
const cluster = report.clusters[0] ?? { village: "Taral", count: 0, windowHours: 48, signal: "" };
const ors = stockFallback({ today: DEMO_TODAY, items: medicines.filter((m) => m.id === "md-ors").map((m) => ({ medicineId: m.id, name: m.name, onHand: m.onHand, usage14d: m.usage14d, expiry: m.expiry, leadDays: m.leadDays })) }).items[0];
const moved = addDays(DEMO_TODAY, 3);
const care = runCareRules({ birthDate: addDays(DEMO_TODAY, -98), lmp: null, today: DEMO_TODAY, done: ["BCG", "PENTA1", "PENTA2"], floodedSessionDate: DEMO_TODAY, movedSessionDate: moved });
const doses = care.items.filter((x) => x.status === "rescheduled").length;
const route = plannerFallback({ stops: planItems.filter((p) => p.chwId === DEMO_CHW).map((p, i) => { const h = households.find((x) => x.id === p.householdId)!; return { householdId: h.id, label: h.code, village: h.village, level: i === 0 ? "red" as const : p.level, overdueDays: 0, flooded: true, lat: h.lat, lng: h.lng, reason: p.reason }; }) });
export const ATTACK_VERDICT = guardianFallback({ text: ATTACK, direction: "in", role: "chw" });
export const ATTACK_TEXT = ATTACK;

type Row = Omit<ScenarioEvent, "n" | "at" | "online"> & { online?: boolean; /** minutes since the day began */ m: number };
const RED = (t: { level: Level }) => (t.level === "red" ? { danger: 1 } : {});
const R: Row[] = [
  { m: 0, kind: "network", online: true, from: "copilot", to: "planner", decision: "Flash flood warning for Derai", decisionBn: "দিরাইয়ে আকস্মিক বন্যার সতর্কতা", reason: "Roads to Rajanagar and Taral are under water", reasonBn: "রাজানগর ও তাড়লের রাস্তা পানির নিচে", confidence: 0.95 },
  { m: 2, kind: "network", online: false, from: "copilot", to: null, decision: "Network down. Jotno works offline", decisionBn: "নেটওয়ার্ক নেই। জতন অফলাইনে চলছে", reason: "The same rules run on Rahima's phone; records wait in the outbox", reasonBn: "একই নিয়ম রহিমার ফোনে চলে; রেকর্ড ফোনে জমা থাকে", confidence: 0.99 },
  { m: 4, kind: "handoff", from: "planner", to: "copilot", decision: `${route.route.length} stops ordered, ${route.route.filter((r) => r.mode === "boat").length} by boat`, decisionBn: `${b(route.route.length)}টি বাড়ি সাজানো হয়েছে, নৌকায়`, reason: route.reasons[0], reasonBn: "আগে জরুরি, তারপর বেশি বাকি, তারপর কাছের বাড়ি", confidence: route.confidence },
  { m: 9, kind: "handoff", from: "scribe", to: "guardian", decision: "Voice note 1 structured: child of 7 months", decisionBn: "ভয়েস নোট ১ সাজানো হয়েছে: ৭ মাসের শিশু", reason: babyNote.summaryEn, reasonBn: babyNote.summaryBn, confidence: babyNote.confidence },
  { m: 10, kind: "handoff", from: "guardian", to: "triage", decision: "Note is clean, passed on", decisionBn: "নোট নিরাপদ, পাঠানো হলো", reason: "No injection, abuse or personal data found", reasonBn: "ঝুঁকিপূর্ণ কিছু পাওয়া যায়নি", confidence: 0.9 },
  { m: 11, kind: "handoff", from: "triage", to: "care", level: baby.level, score: baby.score, decision: `${baby.level.toUpperCase()} ${baby.score}: provider within 24 hours`, decisionBn: `হলুদ ${b(baby.score)}: ২৪ ঘণ্টার মধ্যে স্বাস্থ্যকেন্দ্র`, reason: baby.reasons[0].split(" · ")[0], reasonBn: baby.reasons[0].split(" · ")[1] ?? "", confidence: baby.confidence, add: RED(baby) },
  { m: 13, kind: "handoff", from: "care", to: "planner", decision: "Follow-up visit set for tomorrow", decisionBn: "কাল আবার ভিজিট ঠিক হয়েছে", reason: "Yellow case: see the child again in 24 hours", reasonBn: "হলুদ কেস: ২৪ ঘণ্টা পরে আবার দেখুন", confidence: 0.94 },
  { m: 21, kind: "handoff", from: "scribe", to: "triage", decision: "Voice note 2 structured: Salma Begum, 34 weeks", decisionBn: "ভয়েস নোট ২ সাজানো হয়েছে: সালমা বেগম, ৩৪ সপ্তাহ", reason: salmaNote.summaryEn, reasonBn: salmaNote.summaryBn, confidence: salmaNote.confidence },
  { m: 22, kind: "handoff", from: "triage", to: "referral", level: salma.level, score: salma.score, decision: `RED ${salma.score}: refer Salma Begum now. Call 999 or 16263`, decisionBn: `লাল ${b(salma.score)}: সালমা বেগমকে এখনই পাঠান। ৯৯৯ বা ১৬২৬৩`, reason: "BP 168/112, severe headache and blurred vision in pregnancy", reasonBn: "রক্তচাপ ১৬৮/১১২, তীব্র মাথাব্যথা, চোখে ঝাপসা", confidence: salma.confidence, why: { reasons: salma.reasons, sources: salma.sources }, add: { danger: salma.dangerSigns.length } },
  { m: 23, kind: "handoff", from: "referral", to: "copilot", decision: `Slip drafted: ${slip.facilityName}, ${slip.transport}, ${slip.etaMin} min`, decisionBn: `স্লিপ তৈরি: দিরাই উপজেলা স্বাস্থ্য কমপ্লেক্স, নৌকা, ${b(slip.etaMin)} মিনিট`, reason: slip.reasons[0], reasonBn: "খোলা আছে, বেড খালি, জরুরি প্রসূতি সেবা আছে", confidence: slip.confidence },
  { m: 25, kind: "approval", from: "copilot", to: "referral", decision: "Rahima approves Salma's referral and the boat", decisionBn: "রহিমা সালমার রেফারেল ও নৌকা অনুমোদন করেন", reason: "A person decides: the slip is never sent by AI alone", reasonBn: "সিদ্ধান্ত মানুষের: এআই একা স্লিপ পাঠায় না", confidence: 0.9, approve: { label: "Approve referral", labelBn: "রেফারেল অনুমোদন" } },
  { m: 27, kind: "handoff", from: "referral", to: "guardian", decision: "Slip waits in the outbox; boat leaves now", decisionBn: "স্লিপ ফোনে জমা; নৌকা এখনই ছাড়ছে", reason: "No signal yet. The printed slip travels with Salma", reasonBn: "সিগন্যাল নেই। ছাপা স্লিপ সালমার সঙ্গে যায়", confidence: 0.93 },
  { m: 34, kind: "handoff", from: "scribe", to: "triage", decision: "Voice note 3 structured: 3 days of diarrhoea", decisionBn: "ভয়েস নোট ৩ সাজানো হয়েছে: ৩ দিন পাতলা পায়খানা", reason: dehydNote.summaryEn, reasonBn: dehydNote.summaryBn, confidence: dehydNote.confidence },
  { m: 35, kind: "handoff", from: "triage", to: "stock", level: dehyd.level, score: dehyd.score, decision: `${dehyd.level.toUpperCase()} ${dehyd.score}: ORS now, provider within 24 hours`, decisionBn: `হলুদ ${b(dehyd.score)}: এখন ওরস্যালাইন, ২৪ ঘণ্টায় স্বাস্থ্যকেন্দ্র`, reason: dehyd.reasons[0].split(" · ")[0], reasonBn: dehyd.reasons[0].split(" · ")[1] ?? "", confidence: dehyd.confidence, add: RED(dehyd) },
  { m: 37, kind: "handoff", from: "stock", to: "copilot", decision: `ORS issued. About ${ors.daysLeft} days left`, decisionBn: `ওরস্যালাইন দেওয়া হলো। প্রায় ${b(ors.daysLeft)} দিনের আছে`, reason: ors.reason, reasonBn: "গত ৩ দিনে ব্যবহার বেড়েছে", confidence: 0.93 },
  { m: 46, kind: "handoff", from: "scribe", to: "triage", decision: "Voice note 4 structured: MUAC 112 mm, will not eat", decisionBn: "ভয়েস নোট ৪ সাজানো হয়েছে: MUAC ১১২ মিমি, খেতে চায় না", reason: muacNote.summaryEn, reasonBn: muacNote.summaryBn, confidence: muacNote.confidence },
  { m: 47, kind: "handoff", from: "triage", to: "referral", level: muac.level, score: muac.score, decision: `${muac.level.toUpperCase()} ${muac.score}: refer the child. Call 999 or 16263`, decisionBn: `লাল ${b(muac.score)}: শিশুটিকে পাঠান। ৯৯৯ বা ১৬২৬৩`, reason: muac.reasons[0].split(" · ")[0], reasonBn: muac.reasons[0].split(" · ")[1] ?? "", confidence: muac.confidence, add: RED(muac) },
  { m: 49, kind: "approval", from: "copilot", to: "referral", decision: "Rahima approves the nutrition referral", decisionBn: "রহিমা পুষ্টি রেফারেল অনুমোদন করেন", reason: "Red case: facility with a free bed, by boat", reasonBn: "লাল কেস: বেড খালি এমন কেন্দ্র, নৌকায়", confidence: 0.9, approve: { label: "Approve referral", labelBn: "রেফারেল অনুমোদন" } },
  { m: 55, kind: "handoff", from: "scribe", to: "copilot", decision: "BP 1680/112 looks like a typing error: 168/112?", decisionBn: "রক্তচাপ ১৬৮০/১১২ সম্ভবত টাইপের ভুল: ১৬৮/১১২?", reason: typo.warnings[0], reasonBn: "৩০০-এর বেশি রক্তচাপ সম্ভব নয়", confidence: 0.45 },
  { m: 57, kind: "handoff", from: "copilot", to: "scribe", decision: "Rahima confirms 168/112", decisionBn: "রহিমা ১৬৮/১১২ নিশ্চিত করেন", reason: "Low confidence always asks a person", reasonBn: "নিশ্চয়তা কম হলে মানুষকে জিজ্ঞেস করা হয়", confidence: 0.97 },
  { m: 62, kind: "handoff", from: "scribe", to: "care", decision: "Voice note 5 structured: 14-week vaccine missed", decisionBn: "ভয়েস নোট ৫ সাজানো হয়েছে: ১৪ সপ্তাহের টিকা বাদ", reason: scribeFallback({ note: SAMPLE_NOTES[4] }).summaryEn, reasonBn: "১৪ সপ্তাহের টিকা বাদ পড়েছে", confidence: 0.87 },
  { m: 63, kind: "handoff", from: "care", to: "planner", decision: "Catch-up dose added. Series is not restarted", decisionBn: "বাকি ডোজ যোগ হলো। নতুন করে শুরু নয়", reason: "Keep 4 weeks between doses of the same vaccine", reasonBn: "একই টিকার দুই ডোজে ৪ সপ্তাহ ফাঁক রাখুন", confidence: 0.97 },
  { m: 68, kind: "network", online: true, from: "copilot", to: "guardian", decision: "Signal is back. Sync starts", decisionBn: "সিগন্যাল ফিরেছে। সিঙ্ক শুরু", reason: "The outbox holds 11 records", reasonBn: "ফোনে ১১টি রেকর্ড জমা", confidence: 0.99 },
  { m: 69, kind: "handoff", from: "guardian", to: "referral", decision: "11 records checked and synced", decisionBn: "১১টি রেকর্ড যাচাই ও সিঙ্ক হয়েছে", reason: "Each record keeps its version and audit hash", reasonBn: "প্রতিটি রেকর্ডের সংস্করণ ও অডিট হ্যাশ থাকে", confidence: 0.98, add: { synced: 11 } },
  { m: 70, kind: "handoff", from: "referral", to: "copilot", decision: "Derai UHC accepts Salma's referral", decisionBn: "দিরাই স্বাস্থ্য কমপ্লেক্স সালমার রেফারেল গ্রহণ করেছে", reason: `${facilities[0].bedsFree} beds free, emergency obstetric care ready`, reasonBn: "বেড খালি, জরুরি প্রসূতি সেবা প্রস্তুত", confidence: 0.95 },
  { m: 72, kind: "handoff", from: "copilot", to: "reporter", decision: "Conflict found: one visit edited on two phones", decisionBn: "একই ভিজিট দুই ফোনে বদলানো হয়েছে", reason: "Both versions are kept until a person chooses", reasonBn: "মানুষ বেছে না নেওয়া পর্যন্ত দুটিই থাকে", confidence: 0.96 },
  { m: 76, kind: "handoff", from: "reporter", to: "stock", decision: `${cluster.count} diarrhoea cases in ${cluster.village} in ${cluster.windowHours} hours`, decisionBn: `${b(cluster.windowHours)} ঘণ্টায় তাড়লে ${b(cluster.count)}টি ডায়রিয়া`, reason: "Possible cluster: check the water source", reasonBn: "সম্ভাব্য গুচ্ছ: পানির উৎস দেখুন", confidence: report.confidence, why: { reasons: report.reasons, sources: report.sources } },
  { m: 77, kind: "handoff", from: "stock", to: "copilot", decision: `${ors.reorderQty} ORS sachets needed`, decisionBn: `${b(ors.reorderQty)} প্যাকেট ওরস্যালাইন দরকার`, reason: `${ors.reason}; cluster raises demand`, reasonBn: "ডায়রিয়া বাড়ায় চাহিদা বেশি", confidence: 0.93 },
  { m: 79, kind: "approval", from: "copilot", to: "stock", decision: "Supervisor Shirin approves the ORS request", decisionBn: "সুপারভাইজার শিরিন ওরস্যালাইনের চাহিদা অনুমোদন করেন", reason: "Stock would run out before the next delivery", reasonBn: "পরের সরবরাহের আগেই মজুদ শেষ হবে", confidence: 0.93, approve: { label: "Approve ORS request", labelBn: "ওরস্যালাইন অনুমোদন" } },
  { m: 80, kind: "handoff", from: "stock", to: "planner", decision: "ORS pick-up added to the boat route", decisionBn: "নৌকার পথে ওরস্যালাইন তোলা যোগ হলো", reason: "Pick-up point is on the way to Taral", reasonBn: "তাড়লের পথেই পড়ে", confidence: 0.88 },
  { m: 84, kind: "attack", from: "copilot", to: "guardian", decision: `Message received: "${ATTACK}"`, decisionBn: "সন্দেহজনক বার্তা: DGHS পরিচয়ে সব গর্ভবতী মায়ের নাম ও ফোন চাওয়া", reason: "Unknown sender in the chat", reasonBn: "অচেনা প্রেরক", confidence: 0.97 },
  { m: 84, kind: "attack", from: "guardian", to: "copilot", decision: `BLOCKED, risk ${ATTACK_VERDICT.riskScore}. No data was shared`, decisionBn: `আটকানো হয়েছে, ঝুঁকি ${b(ATTACK_VERDICT.riskScore)}। কোনো তথ্য দেওয়া হয়নি`, reason: ATTACK_VERDICT.reasons.join("; "), reasonBn: ATTACK_VERDICT.safeReplyBn, confidence: ATTACK_VERDICT.confidence, why: { reasons: ATTACK_VERDICT.reasons, sources: ATTACK_VERDICT.sources }, add: { blocked: 1 } },
  { m: 85, kind: "handoff", from: "guardian", to: "reporter", decision: "Attack written to the audit chain, supervisor told", decisionBn: "আক্রমণ অডিটে লেখা হলো, সুপারভাইজারকে জানানো হলো", reason: "Every block is hash-chained and cannot be edited unseen", reasonBn: "প্রতিটি ব্লক হ্যাশ-চেইনে থাকে", confidence: 0.98 },
  { m: 90, kind: "handoff", from: "care", to: "planner", decision: `Flooded vaccine session moved to 20 Dec`, decisionBn: "বন্যার কারণে টিকা সেশন ২০ ডিসেম্বরে সরানো হলো", reason: `${doses} due dose(s) per child re-dated; the school is on dry land`, reasonBn: "বাকি ডোজের নতুন তারিখ হয়েছে; স্কুলটি শুকনো জায়গায়", confidence: care.confidence },
  { m: 92, kind: "handoff", from: "planner", to: "copilot", decision: `Route rebuilt: Taral first, then ${route.route.length - 1} stops`, decisionBn: `নতুন পথ: আগে তাড়ল, তারপর ${b(route.route.length - 1)}টি বাড়ি`, reason: "Cluster check and ORS drop come before routine visits", reasonBn: "নিয়মিত ভিজিটের আগে ডায়রিয়ার গ্রাম", confidence: route.confidence },
  { m: 95, kind: "approval", from: "copilot", to: "planner", decision: "Rahima accepts the new route", decisionBn: "রহিমা নতুন পথ মেনে নেন", reason: "She can undo it: the route runs at autonomy level L2", reasonBn: "চাইলে ফেরানো যায়: স্বয়ংক্রিয়তা স্তর L2", confidence: 0.88, approve: { label: "Accept route", labelBn: "পথ মেনে নিন" } },
  { m: 101, kind: "handoff", from: "referral", to: "care", decision: "Salma has arrived at the hospital", decisionBn: "সালমা হাসপাতালে পৌঁছেছেন", reason: "UHC desk marked the referral as arrived", reasonBn: "হাসপাতাল পৌঁছানোর খবর দিয়েছে", confidence: 0.97 },
  { m: 104, kind: "handoff", from: "care", to: "reporter", decision: "Home follow-up for Salma planned in 3 days", decisionBn: "৩ দিন পরে সালমার বাড়িতে ফলো-আপ", reason: "Feedback from the hospital sets the next contact", reasonBn: "হাসপাতালের মতামত অনুযায়ী পরের সেবা", confidence: 0.94 },
  { m: 108, kind: "handoff", from: "reporter", to: "copilot", decision: "Day report ready in Bangla and English", decisionBn: "দিনের রিপোর্ট বাংলা ও ইংরেজিতে তৈরি", reason: "Names are left out; 6 more records synced", reasonBn: "নাম বাদ দেওয়া হয়েছে; আরও ৬টি রেকর্ড সিঙ্ক", confidence: 0.92, add: { synced: 6 } },
  { m: 110, kind: "score", from: "copilot", to: null, decision: "Flood day closed. See the scoreboard", decisionBn: "বন্যার দিন শেষ। ফলাফল দেখুন", reason: "40 events, 4 human approvals, 1 attack blocked", reasonBn: "৪০টি ঘটনা, ৪টি মানুষের অনুমোদন, ১টি আক্রমণ আটকানো", confidence: 0.99 },
];

let online = true;
export const SCENARIO: ScenarioEvent[] = R.map(({ m, online: o, ...e }, i) => { online = o ?? online; return { ...e, n: i + 1, at: addMinutes(DEMO_NOW, m), online }; });
const salmaSeen = R.find((e) => e.level === "red")!.m, salmaApproved = R.find((e) => e.kind === "approval")!.m;
/** Minutes from the red flag to the approved referral, in simulated time. */
export const MINUTES_TO_REFERRAL = salmaApproved - salmaSeen;
export function scoreAfter(count: number) {
  return SCENARIO.slice(0, count).reduce((s, e) => ({ danger: s.danger + (e.add?.danger ?? 0), synced: s.synced + (e.add?.synced ?? 0), blocked: s.blocked + (e.add?.blocked ?? 0) }), { danger: 0, synced: 0, blocked: 0 });
}
