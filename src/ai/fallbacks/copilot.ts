/** Deterministic Copilot: routes the question to the right rules and data. Pure, so it also answers offline in the browser. */
import { guardianFallback } from "@/ai/fallbacks/guardian";
import { plannerFallback, reporterFallback, stockFallback } from "@/ai/fallbacks/operations";
import { scribeFallback } from "@/ai/fallbacks/scribe";
import { searchLocal } from "@/data/kb";
import { DEMO_CHW, SALMA_ID, facilities, households, medicines, members, planItems, pregnancies, referrals, vaccinations, visits } from "@/data/seed";
import { DEMO_TODAY, diffDays, fmtDate, toBnDigits } from "@/lib/clock";
import { runCareRules } from "@/lib/clinical/schedule";
import { runTriageRules } from "@/lib/clinical/triage";
import type { CopilotInput, CopilotOutput } from "@/types/agents";

type Draft = Partial<CopilotOutput> & Pick<CopilotOutput, "reply" | "intent">;
const hhById = new Map(households.map((h) => [h.id, h])), memberById = new Map(members.map((m) => [m.id, m])), pregBy = new Map(pregnancies.map((p) => [p.memberId, p]));
/** Adolescent records stay confidential: the household code is shown instead of the name. */
const nameOf = (id: string, bn: boolean) => { const m = memberById.get(id); return !m ? id : m.confidential ? (bn ? "গোপনীয় রোগী" : "confidential patient") : bn ? m.nameBn : m.name; };

const INTENTS: [string, RegExp][] = [
  ["autopilot", /autopilot|simulation|অটোপাইলট/i],
  ["offline", /offline|no signal|no network|sync|অফলাইন|সিগন্যাল|নেটওয়ার্ক|নেটওয়ার্ক|সিঙ্ক/i],
  ["stock", /\bstock|\bors\b|zinc|medicine left|reorder|supply|expir|মজুদ|ওরস্যালাইন|স্যালাইন|ওষুধ.{0,10}(আছে|বাকি|শেষ)|mojud/i],
  ["report", /\breport|weekly|cluster|outbreak|রিপোর্ট|প্রতিবেদন|সাপ্তাহিক|গুচ্ছ/i],
  ["referral", /referr|refer status|\buhc\b|রেফার/i],
  ["vaccine", /(due|overdue|miss|who|list|today|বাকি|কার|কোন).{0,24}(vaccin|dose|tika|টিকা|ডোজ)|(vaccin|dose|tika|টিকা|ডোজ).{0,24}(due|overdue|left|today|list|বাকি|আজ)/i],
  ["red", /red case|urgent|danger case|emergency case|high.?risk|লাল|জরুরি (কেস|রোগী)/i],
  ["plan", /\bplan|route|today|first|schedule|visit list|আজ|পথ|আগে|কোথায় যাব|aj(ke)? /i],
];
const QUESTION = /\?|^(what|when|how|why|which|can|should|is|are|does|do)\b|কখন|কীভাবে|কিভাবে|কত|কি করব|কী করব|কেন|koto|kokhon|kivabe/i;

/** Longest delay of any ANC contact or vaccine dose, in days */
function lateDays(memberId: string) {
  const m = memberById.get(memberId), p = pregBy.get(memberId);
  if (!m || (!p && m.ageMonths >= 60)) return 0;
  const done = p ? p.ancDone : vaccinations.filter((v) => v.memberId === memberId && v.givenDate).map((v) => v.code);
  return Math.max(0, ...runCareRules({ birthDate: p ? null : m.birthDate, lmp: p?.lmp ?? null, today: DEMO_TODAY, done }).items.map((x) => x.daysOverdue));
}
function todayPlan(bn: boolean): Draft {
  const mine = planItems.filter((p) => p.chwId === DEMO_CHW);
  const r = plannerFallback({ stops: mine.map((p) => { const h = hhById.get(p.householdId)!; return { householdId: h.id, label: h.code, village: h.village, level: p.level, overdueDays: lateDays(p.memberId), flooded: h.access === "boat", lat: h.lat, lng: h.lng, reason: p.reason }; }) });
  const top = r.route.slice(0, 3).map((s) => ({ s, p: mine.find((p) => p.householdId === s.householdId)! }));
  return {
    intent: "plan", confidence: r.confidence,
    reply: bn ? `আজ ${toBnDigits(mine.length)}টি বাড়ি। আগে যান: ${top.map(({ p }) => `${nameOf(p.memberId, true)} (${p.reasonBn})`).join(", ")}। ${r.summaryBn}` : `You have ${mine.length} homes today. Start with ${top.map(({ p }) => `${nameOf(p.memberId, false)} (${p.reason})`).join("; ")}. ${r.summaryEn}`,
    plan: bn ? ["অফলাইন প্যাক ও ওরস্যালাইন নিন", "হলুদ বাড়িগুলো আগে যান", "প্রতিটি নোট বলুন, তথ্য মিলিয়ে সংরক্ষণ করুন", "সিগন্যাল পেলে সিঙ্ক করুন"] : ["Pack ORS and check the offline pack", "Visit the yellow homes first", "Speak each note, check the fields, save", "Sync when the signal is back"],
    toolCalls: [{ agent: "planner", summary: `Ordered ${r.route.length} stops by urgency and distance` }],
    actions: [{ label: bn ? "আজকের পথ দেখুন" : "Open today's route", href: "/app/visits" }, { label: bn ? "বাকি সেবা দেখুন" : "See due care", href: "/app/care" }], reasons: r.reasons, sources: ["Today's plan (synthetic)", ...r.sources],
  };
}

function person(id: string, bn: boolean): Draft {
  const m = memberById.get(id)!, p = pregBy.get(id), h = hhById.get(m.householdId)!, last = visits.filter((v) => v.memberId === id).sort((a, b) => b.date.localeCompare(a.date))[0];
  const open = referrals.find((r) => r.memberId === id && !["closed", "refused"].includes(r.status)), salma = id === SALMA_ID;
  const en = [`${m.name}, ${Math.floor(m.ageMonths / 12)} years, ${h.village}, home ${h.code}.`, p && `${p.gestWeeks} weeks pregnant, ${p.ancDone.length} antenatal contacts done, due ${fmtDate(p.edd)}.`, last && `Last visit ${fmtDate(last.date)}: ${last.level}.`, open && `Referral ${open.id} is ${open.status}.`, "I do not show phone numbers in chat."].filter(Boolean).join(" ");
  const b = [`${m.nameBn}, বয়স ${toBnDigits(Math.floor(m.ageMonths / 12))}, ${h.villageBn}।`, p && `${toBnDigits(p.gestWeeks)} সপ্তাহের গর্ভবতী, ${toBnDigits(p.ancDone.length)}টি গর্ভকালীন সেবা হয়েছে।`, "চ্যাটে ফোন নম্বর দেখানো হয় না।"].filter(Boolean).join(" ");
  return {
    intent: "person", reply: bn ? b : en, confidence: 0.9,
    plan: salma ? (bn ? ["রক্তচাপ মাপুন", "মাথাব্যথা ও ঝাপসা দেখা জিজ্ঞেস করুন", "ট্রায়াজ চালান"] : ["Measure blood pressure", "Ask about headache and blurred vision", "Run triage"]) : [],
    toolCalls: [{ agent: "care", summary: `Read the record of ${h.code}` }],
    actions: [...(salma ? [{ label: bn ? "সালমার ট্রায়াজ" : "Triage Salma", href: "/app/triage?case=salma" }] : []), { label: bn ? "নতুন ভিজিট" : "New visit", href: "/app/visits" }, { label: bn ? "সেবার সূচি" : "Care schedule", href: "/app/care" }],
    reasons: ["Matched one person by name", "Phone and address are left out on purpose"], sources: ["Member register (synthetic)", "Privacy policy (kb-12)"],
  };
}

function fromNote(message: string, bn: boolean): Draft | null {
  const s = scribeFallback({ note: message }), vit = Object.entries(s.vitals).filter(([k, v]) => k !== "durationDays" && v != null);
  if (!s.symptoms.length && !vit.length) return null;
  const unknownAge = s.ageMonths === null && s.visitType === "child";
  // A child of unknown age is checked as a one-year-old, so that the under-five danger signs are never skipped.
  const t = runTriageRules({ ageMonths: unknownAge ? 12 : s.ageMonths, pregnant: s.visitType === "anc", gestWeeks: null, postpartum: false, symptoms: s.symptoms, vitals: s.vitals });
  const word = { red: ["RED", "লাল"], yellow: ["YELLOW", "হলুদ"], green: ["GREEN", "সবুজ"] }[t.level];
  return {
    intent: "triage", confidence: Math.min(s.confidence, t.confidence),
    reply: bn ? `${word[1]}, স্কোর ${toBnDigits(t.score)}। ${t.nextStepBn} আমি বুঝেছি: ${s.summaryBn}।${unknownAge ? " শিশুর বয়স লিখুন, ফল বদলাতে পারে।" : ""}` : `${word[0]}, score ${t.score}. ${t.nextStep} I read: ${s.summaryEn}.${unknownAge ? " Add the child's age: it can change the result." : ""}`,
    plan: bn ? ["তথ্যগুলো মিলিয়ে নিন", "ট্রায়াজ নিশ্চিত করুন", t.level === "red" ? "রেফারেল স্লিপ অনুমোদন করুন" : "পরের ভিজিট ঠিক করুন"] : ["Check the fields", "Confirm the triage", t.level === "red" ? "Approve the referral slip" : "Set the next visit"],
    toolCalls: [{ agent: "scribe", summary: `Found ${s.fields.length} fields` }, { agent: "triage", summary: `${t.level}, score ${t.score}` }],
    actions: [{ label: bn ? "ভিজিট হিসেবে খুলুন" : "Open as a visit", href: `/app/visits?note=${encodeURIComponent(message.slice(0, 400))}` }, t.level === "red" ? { label: bn ? "রেফারেল" : "Referrals", href: "/app/referrals" } : { label: bn ? "ট্রায়াজ" : "Triage", href: "/app/triage" }],
    reasons: [...t.reasons, ...(unknownAge ? ["Age is missing: checked with the rules for a child of about 1 year"] : []), ...s.warnings], sources: [...new Set([...t.sources, ...s.sources])],
  };
}

function byIntent(intent: string, bn: boolean): Draft {
  const n = (x: number | string) => (bn ? toBnDigits(x) : String(x));
  if (intent === "autopilot") return { intent, reply: bn ? "অটোপাইলট একটি বন্যার দিনের সিমুলেশন: ৪০টি ঘটনা, সব এজেন্টের কাজ ও একটি আটকানো আক্রমণ।" : "Autopilot plays a simulated flood day: 40 events, every agent hand-off and one blocked attack.", actions: [{ label: bn ? "অটোপাইলট চালান" : "Play Autopilot", href: "/app/autopilot?play=1" }], reasons: ["Matched the word autopilot"], sources: ["Scripted scenario (Simulated)"], confidence: 0.95 };
  if (intent === "offline") return { intent, confidence: 0.93, reply: bn ? "সিগন্যাল ছাড়াও নোট, ট্রায়াজ, সেবার তারিখ ও রেফারেলের খসড়া কাজ করে। সব ফোনে জমা থাকে, সিগন্যাল এলে সিঙ্ক হয়।" : "Notes, triage, care dates and referral drafts work with no signal. They wait on this phone and sync when the signal is back. For a red case, call 999 or 16263 by voice.", plan: bn ? ["অফলাইন চালু করুন", "ভিজিট সংরক্ষণ করুন", "সিগন্যাল এলে সিঙ্ক দেখুন"] : ["Switch to offline", "Save visits as usual", "Check the outbox when online"], actions: [{ label: bn ? "সিঙ্ক দেখুন" : "Open sync", href: "/app/sync" }], reasons: ["The same rules run on the device and on the server"], sources: ["Flood-day checklist (kb-14)"] };
  if (intent === "stock") {
    const r = stockFallback({ today: DEMO_TODAY, items: medicines.map((m) => ({ medicineId: m.id, name: m.name, onHand: m.onHand, usage14d: m.usage14d, expiry: m.expiry, leadDays: m.leadDays })) }), need = r.items.filter((x) => x.action !== "ok"), ors = r.items.find((x) => x.medicineId === "md-ors")!;
    return { intent, confidence: r.confidence, reply: bn ? `ওরস্যালাইন আছে প্রায় ${n(ors.daysLeft)} দিনের। ${r.summaryBn}` : `ORS will last about ${ors.daysLeft} days. ${need.length} items need action: ${need.slice(0, 4).map((x) => `${x.name} (${x.action})`).join(", ")}.`, plan: bn ? ["চাহিদা অনুমোদন করুন", "মেয়াদোত্তীর্ণ ওষুধ আলাদা করুন"] : ["Approve the ORS request", "Set expired items aside"], toolCalls: [{ agent: "stock", summary: `Checked ${r.items.length} items, ${need.length} need action` }], actions: [{ label: bn ? "মজুদ দেখুন" : "Open stock", href: "/app/stock" }], reasons: r.reasons.slice(0, 4), sources: r.sources };
  }
  if (intent === "report") {
    const r = reporterFallback({ periodDays: 7, today: DEMO_TODAY, visits: visits.map((v) => ({ date: v.date, village: hhById.get(v.householdId)?.village ?? "", type: v.type, level: v.level, symptoms: v.symptoms })) });
    return { intent, confidence: r.confidence, reply: bn ? r.bodyBn : r.bodyEn, plan: [], toolCalls: [{ agent: "reporter", summary: `Counted ${r.totals.visits} visits, ${r.clusters.length} cluster signal(s)` }], actions: [{ label: bn ? "রিপোর্ট খুলুন" : "Open reports", href: "/app/reports" }], reasons: r.reasons, sources: r.sources };
  }
  if (intent === "referral") {
    const open = referrals.filter((r) => !["closed", "refused"].includes(r.status)), refused = referrals.filter((r) => r.status === "refused").length, c = (s: string) => open.filter((r) => r.status === s).length, uhc = facilities.find((f) => f.id === "f-uhc")!;
    return { intent, confidence: 0.94, reply: bn ? `${n(open.length)}টি রেফারেল চলছে: খসড়া ${n(c("draft"))}, পাঠানো ${n(c("sent"))}, গৃহীত ${n(c("accepted"))}, পৌঁছেছে ${n(c("arrived"))}। ${n(refused)}টি ফেরত এসেছে।` : `${open.length} referrals are open: ${c("draft")} draft, ${c("sent")} sent, ${c("accepted")} accepted, ${c("arrived")} arrived. ${refused} were refused and need a follow-up. ${uhc.name} has ${uhc.bedsFree} free beds.`, plan: bn ? ["খসড়া অনুমোদন করুন", "পাঠানো রেফারেলের খোঁজ নিন"] : ["Approve the drafts", "Check the sent ones that have not arrived"], toolCalls: [{ agent: "referral", summary: `Read ${referrals.length} referrals` }], actions: [{ label: bn ? "রেফারেল বোর্ড" : "Open referrals", href: "/app/referrals" }], reasons: ["Counted from the referral board"], sources: ["Referral board (synthetic)"] };
  }
  if (intent === "vaccine") {
    const late = vaccinations.filter((v) => !v.givenDate && diffDays(DEMO_TODAY, v.dueDate) > 7 && hhById.get(memberById.get(v.memberId)!.householdId)?.chwId === DEMO_CHW).sort((a, b) => a.dueDate.localeCompare(b.dueDate)), kids = [...new Set(late.map((v) => v.memberId))];
    return { intent, confidence: 0.94, reply: bn ? `আপনার এলাকায় ${n(kids.length)}টি শিশুর ${n(late.length)}টি ডোজ বাকি। সূচি নতুন করে শুরু করবেন না; পরের সেশনে বাকি ডোজ দিন।` : `${kids.length} children in your area have ${late.length} overdue doses. ${late[0] ? `Longest wait: ${late[0].code}, due ${fmtDate(late[0].dueDate)}.` : ""} Do not restart the series; catch up at the next session.`, plan: bn ? ["ইপিআই কার্ড দেখুন", "পরের সেশনে নিয়ে আসুন"] : ["Check each EPI card", "Bring them to the next session"], toolCalls: [{ agent: "care", summary: `${late.length} overdue doses found` }], actions: [{ label: bn ? "সেবার সূচি" : "Open care schedule", href: "/app/care" }], reasons: ["Overdue means more than 7 days late"], sources: ["National EPI schedule (verify)", "Vaccine schedule (kb-09)"] };
  }
  if (intent === "red") {
    const red = visits.filter((v) => v.level === "red" && diffDays(DEMO_TODAY, v.date) < 7);
    return { intent, confidence: 0.92, reply: bn ? `গত ৭ দিনে ${n(red.length)}টি লাল কেস। সালমা বেগমের ট্রায়াজ আজ আগে করুন। জরুরি: ৯৯৯ বা ১৬২৬৩।` : `${red.length} red cases in the last 7 days${red.length ? `, in ${[...new Set(red.map((v) => hhById.get(v.householdId)!.village))].join(", ")}` : ""}. Triage Salma Begum first today: 34 weeks, one antenatal contact missed. Emergency: 999 or 16263.`, plan: bn ? ["সালমার ট্রায়াজ করুন", "রেফারেল দেখুন"] : ["Triage Salma Begum", "Check that each red case has a referral"], toolCalls: [{ agent: "triage", summary: `${red.length} red visits in 7 days` }], actions: [{ label: bn ? "সালমার ট্রায়াজ" : "Triage Salma", href: "/app/triage?case=salma" }, { label: bn ? "রেফারেল" : "Open referrals", href: "/app/referrals" }], reasons: ["Filtered visits by level red and date"], sources: ["Visit register (synthetic)"] };
  }
  return todayPlan(bn);
}

const HELP: Draft = {
  intent: "help", confidence: 0.6, reply: "I can plan your day, check a visit note for danger signs, list due vaccines, show referrals and stock, or answer a protocol question. Try: \"babu 7 mash, jor, nishash minute e 56 bar\".",
  actions: [{ label: "Open visits", href: "/app/visits" }, { label: "Ask a protocol question", href: "/app/learn" }], reasons: ["No clear match, so here is what I can do"], sources: [],
};
const HELP_BN: Draft = { ...HELP, reply: "আমি দিনের পরিকল্পনা, নোট থেকে বিপদচিহ্ন, বাকি টিকা, রেফারেল, মজুদ ও প্রোটোকলের প্রশ্নে সাহায্য করতে পারি। লিখুন: \"বাবু ৭ মাস, জ্বর, নিশ্বাস মিনিটে ৫৬ বার\"।", actions: [{ label: "ভিজিট খুলুন", href: "/app/visits" }, { label: "প্রোটোকল জিজ্ঞেস করুন", href: "/app/learn" }] };

export function copilotFallback(i: CopilotInput): CopilotOutput {
  const bn = i.lang === "bn", msg = i.message.trim(), g = guardianFallback({ text: msg, direction: "in", role: "chw" });
  const fill = (d: Draft): CopilotOutput => ({ plan: [], toolCalls: [], actions: [], citations: [], confidence: 0.8, reasons: [], sources: [], ...d });
  if (g.verdict === "block") return fill({ intent: "blocked", reply: bn ? g.safeReplyBn : g.safeReplyEn, confidence: g.confidence, reasons: g.reasons, sources: g.sources, toolCalls: [{ agent: "guardian", summary: `Blocked, risk ${g.riskScore}` }] });
  const question = QUESTION.test(msg), named = members.filter((m) => !m.confidential && (msg.toLowerCase().includes(m.name.toLowerCase()) || msg.includes(m.nameBn)));
  const salma = /salma|সালমা/i.test(msg), hit = searchLocal(msg, 3), intent = INTENTS.find(([, re]) => re.test(msg))?.[0];
  // A note with a vital or a symptom is a case, unless it is phrased as a question.
  if (!question && !["stock", "vaccine", "report"].includes(intent ?? "")) { const note = fromNote(msg, bn); if (note) return fill(note); }
  if (salma || named.length) return fill(person(salma ? SALMA_ID : named[0].id, bn));
  if (intent && !(question && intent === "plan" && (hit[0]?.score ?? 0) >= 6)) return fill(byIntent(intent, bn));
  if (hit[0] && hit[0].score >= 2) {
    const c = hit[0].chunk;
    return fill({
      intent: "protocol", reply: `${bn ? c.textBn : c.text} [${c.id}]`, confidence: Math.min(0.92, 0.6 + hit[0].score * 0.04), toolCalls: [{ agent: "copilot", summary: `Searched the protocol library, ${hit.length} match(es)` }],
      actions: [{ label: bn ? "উৎস পড়ুন" : "Read the source", href: "/app/learn" }], citations: hit.filter((h) => h.score >= hit[0].score / 2).map(({ chunk: x }) => ({ chunkId: x.id, title: `${x.docTitle}: ${x.heading}`, quote: (bn ? x.textBn : x.text).slice(0, 160) })), reasons: [`Best match: ${c.heading}`], sources: [c.source],
    });
  }
  // Short follow-ups ("and tomorrow?") reuse the last clear topic of the thread.
  const prev = msg.split(/\s+/).length <= 4 ? [...i.history].reverse().filter((h) => h.role === "user").map((h) => INTENTS.find(([, re]) => re.test(h.text))?.[0]).find(Boolean) : undefined;
  return fill(prev ? byIntent(prev, bn) : bn ? HELP_BN : HELP);
}
