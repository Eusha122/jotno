/**
 * Offline triage rules (decision support only, never a diagnosis). Pure TypeScript: the same table runs in the
 * browser with no signal and on the server. Based on WHO IMCI and ANC danger-sign guidance; a clinician must review it before real use.
 * Inputs are clinical signs only: sex, religion and income are not accepted.
 */
import type { Level, Symptom } from "@/types";
import type { TriageInput, TriageOutput } from "@/types/agents";

type Rule = { id: string; level: Level; points: number; en: string; bn: string; source: string; when: (i: TriageInput) => boolean };
const has = (i: TriageInput, ...s: Symptom[]) => s.some((x) => i.symptoms.includes(x));
/** With no age, a MUAC reading or very fast breathing means a young child until someone proves otherwise: the safe direction. */
const under5 = (i: TriageInput) => (i.ageMonths !== null ? i.ageMonths < 60 : !i.pregnant && !i.postpartum && (i.vitals.muacMm != null || (i.vitals.respRate ?? 0) >= 50));
/** IMCI fast-breathing cut-offs by age */
export const fastBreathingLimit = (ageMonths: number) => (ageMonths < 2 ? 60 : ageMonths < 12 ? 50 : 40);
const IMCI = "WHO IMCI chart booklet", ANC = "WHO ANC recommendations";

export const TRIAGE_RULES: Rule[] = [
  { id: "bp-severe", level: "red", points: 80, en: "Severe high blood pressure in pregnancy (≥160/110)", bn: "গর্ভাবস্থায় খুব বেশি রক্তচাপ (≥১৬০/১১০)", source: ANC,
    when: (i) => (i.pregnant || i.postpartum) && ((i.vitals.systolic ?? 0) >= 160 || (i.vitals.diastolic ?? 0) >= 110) },
  { id: "bp-adult-crisis", level: "red", points: 76, en: "Very high blood pressure (≥180/120)", bn: "খুব বেশি রক্তচাপ (≥১৮০/১২০)", source: "WHO HEARTS",
    when: (i) => !i.pregnant && !i.postpartum && ((i.vitals.systolic ?? 0) >= 180 || (i.vitals.diastolic ?? 0) >= 120) },
  { id: "headache", level: "red", points: 72, en: "Severe headache in pregnancy", bn: "গর্ভাবস্থায় তীব্র মাথাব্যথা", source: ANC, when: (i) => (i.pregnant || i.postpartum) && has(i, "severe_headache") },
  { id: "vision", level: "red", points: 72, en: "Blurred vision in pregnancy", bn: "গর্ভাবস্থায় চোখে ঝাপসা দেখা", source: ANC, when: (i) => (i.pregnant || i.postpartum) && has(i, "blurred_vision") },
  { id: "convulsion", level: "red", points: 92, en: "Convulsion", bn: "খিঁচুনি", source: IMCI, when: (i) => has(i, "convulsion") },
  { id: "bleeding", level: "red", points: 90, en: "Vaginal bleeding in or after pregnancy", bn: "গর্ভাবস্থায় বা প্রসবের পরে রক্তপাত", source: ANC, when: (i) => (i.pregnant || i.postpartum) && has(i, "vaginal_bleeding") },
  { id: "abdominal", level: "red", points: 78, en: "Severe abdominal pain in pregnancy", bn: "গর্ভাবস্থায় তীব্র পেটব্যথা", source: ANC, when: (i) => i.pregnant && has(i, "severe_abdominal_pain") },
  { id: "fetal", level: "red", points: 76, en: "Baby moving less than usual", bn: "বাচ্চা কম নড়ছে", source: ANC, when: (i) => i.pregnant && has(i, "reduced_fetal_movement") },
  { id: "drink", level: "red", points: 86, en: "Unable to drink or breastfeed", bn: "পান করতে বা বুকের দুধ খেতে পারছে না", source: IMCI, when: (i) => has(i, "unable_to_drink") },
  { id: "vomits", level: "red", points: 78, en: "Vomits everything", bn: "সব বমি করে দিচ্ছে", source: IMCI, when: (i) => under5(i) && has(i, "vomits_everything") },
  { id: "lethargic", level: "red", points: 88, en: "Lethargic or unconscious", bn: "নিস্তেজ বা অচেতন", source: IMCI, when: (i) => has(i, "lethargic") },
  { id: "sam", level: "red", points: 78, en: "Severe acute malnutrition sign (MUAC < 115 mm)", bn: "মারাত্মক অপুষ্টির লক্ষণ (MUAC < ১১৫ মিমি)", source: IMCI,
    when: (i) => under5(i) && (i.ageMonths ?? 6) >= 6 && i.vitals.muacMm != null && i.vitals.muacMm < 115 },
  { id: "young-fever", level: "red", points: 84, en: "Fever in a baby under 2 months", bn: "২ মাসের কম বয়সী শিশুর জ্বর", source: IMCI,
    when: (i) => i.ageMonths !== null && i.ageMonths < 2 && (has(i, "fever") || (i.vitals.tempC ?? 0) >= 37.5) },
  { id: "severe-dehydration", level: "red", points: 82, en: "Diarrhoea with sunken eyes in a weak child", bn: "পাতলা পায়খানা, চোখ বসা ও দুর্বল শিশু", source: IMCI,
    when: (i) => has(i, "diarrhoea") && has(i, "sunken_eyes") && has(i, "lethargic", "unable_to_drink") },
  { id: "postpartum-fever", level: "red", points: 80, en: "Fever or foul discharge after birth", bn: "প্রসবের পরে জ্বর বা দুর্গন্ধযুক্ত স্রাব", source: ANC, when: (i) => i.postpartum && has(i, "fever", "foul_discharge") },
  { id: "indrawing", level: "red", points: 80, en: "Chest indrawing", bn: "বুকের নিচের অংশ ভেতরে ঢুকে যাওয়া", source: IMCI, when: (i) => has(i, "chest_indrawing") },
  { id: "fast-breathing", level: "yellow", points: 58, en: "Fast breathing for age", bn: "বয়স অনুযায়ী দ্রুত শ্বাস", source: IMCI,
    when: (i) => under5(i) && i.vitals.respRate != null && i.vitals.respRate >= fastBreathingLimit(i.ageMonths ?? 6) },
  { id: "breathing", level: "yellow", points: 60, en: "Difficulty breathing", bn: "শ্বাসকষ্ট", source: IMCI, when: (i) => has(i, "breathing_difficulty") },
  { id: "bp-high", level: "yellow", points: 55, en: "Raised blood pressure (≥140/90)", bn: "রক্তচাপ বেশি (≥১৪০/৯০)", source: ANC,
    when: (i) => ((i.vitals.systolic ?? 0) >= 140 || (i.vitals.diastolic ?? 0) >= 90) },
  { id: "dehydration", level: "yellow", points: 56, en: "Diarrhoea with sunken eyes", bn: "পাতলা পায়খানা ও চোখ বসে যাওয়া", source: IMCI, when: (i) => has(i, "diarrhoea") && has(i, "sunken_eyes") },
  { id: "blood-stool", level: "yellow", points: 54, en: "Blood in stool", bn: "পায়খানায় রক্ত", source: IMCI, when: (i) => has(i, "blood_in_stool") },
  { id: "mam", level: "yellow", points: 50, en: "Moderate acute malnutrition sign (MUAC 115–124 mm)", bn: "মাঝারি অপুষ্টির লক্ষণ (MUAC ১১৫–১২৪ মিমি)", source: IMCI,
    when: (i) => under5(i) && i.vitals.muacMm != null && i.vitals.muacMm >= 115 && i.vitals.muacMm < 125 },
  { id: "fever", level: "yellow", points: 44, en: "Fever", bn: "জ্বর", source: IMCI, when: (i) => has(i, "fever") || (i.vitals.tempC ?? 0) >= 37.5 },
  { id: "swelling", level: "yellow", points: 46, en: "Swelling of face or hands in pregnancy", bn: "গর্ভাবস্থায় মুখ বা হাত ফোলা", source: ANC, when: (i) => i.pregnant && has(i, "swelling") },
  { id: "diarrhoea", level: "yellow", points: 42, en: "Diarrhoea", bn: "পাতলা পায়খানা", source: IMCI, when: (i) => has(i, "diarrhoea") },
  { id: "appetite", level: "yellow", points: 40, en: "Poor appetite in a young child", bn: "ছোট শিশুর খাওয়ায় অনীহা", source: IMCI, when: (i) => under5(i) && has(i, "poor_appetite") },
  { id: "headache-general", level: "yellow", points: 42, en: "Severe headache", bn: "তীব্র মাথাব্যথা", source: "General danger signs", when: (i) => !i.pregnant && !i.postpartum && has(i, "severe_headache", "blurred_vision") },
  { id: "cough", level: "green", points: 22, en: "Cough without danger signs", bn: "বিপদচিহ্ন ছাড়া কাশি", source: IMCI, when: (i) => has(i, "cough") },
  { id: "missed-vaccine", level: "green", points: 20, en: "Missed vaccine dose", bn: "টিকার ডোজ বাদ পড়েছে", source: "EPI schedule (verify)", when: (i) => has(i, "missed_vaccine") },
];

export const HOTLINES = ["999 (national emergency)", "16263 (Shasthya Batayon)"];
const STEP: Record<Level, [string, string]> = {
  red: ["Refer to a hospital now. Call 999 or 16263, stay with the patient and arrange transport.", "এখনই হাসপাতালে পাঠান। ৯৯৯ বা ১৬২৬৩ নম্বরে ফোন করুন, রোগীর পাশে থাকুন, যানবাহনের ব্যবস্থা করুন।"],
  yellow: ["See a trained provider within 24 hours. Visit again tomorrow.", "২৪ ঘণ্টার মধ্যে স্বাস্থ্যকেন্দ্রে দেখান। কাল আবার বাড়িতে যান।"],
  green: ["Home care and advice. Return at once if a danger sign appears.", "বাড়িতে যত্ন ও পরামর্শ। বিপদচিহ্ন দেখলে সঙ্গে সঙ্গে জানান।"],
};
const RANK: Record<Level, number> = { green: 0, yellow: 1, red: 2 };
export const maxLevel = (a: Level, b: Level): Level => (RANK[a] >= RANK[b] ? a : b);

export function runTriageRules(i: TriageInput): TriageOutput {
  const hits = TRIAGE_RULES.filter((r) => r.when(i)).sort((a, b) => RANK[b.level] - RANK[a.level] || b.points - a.points);
  const level: Level = hits[0]?.level ?? "green";
  const same = hits.filter((h) => h.level === level);
  const score = hits.length ? Math.min(level === "red" ? 100 : level === "yellow" ? 69 : 39, same[0].points + 8 * (same.filter((h) => h.id !== "bp-high").length - 1)) : 8;
  const vitalsKnown = Object.values(i.vitals).some((v) => v != null);
  return {
    level, score: Math.max(score, hits[0]?.points ?? 8), dangerSigns: hits.filter((h) => h.level === "red").map((h) => h.en),
    nextStep: STEP[level][0], nextStepBn: STEP[level][1], hotlines: level === "red" ? HOTLINES : [], aiRaised: false,
    confidence: hits.length ? (vitalsKnown ? 0.94 : 0.82) : 0.7,
    reasons: hits.length ? hits.map((h) => `${h.en} · ${h.bn}`) : ["No danger sign reported · কোনো বিপদচিহ্ন পাওয়া যায়নি"],
    sources: [...new Set(hits.map((h) => h.source))].concat(hits.length ? [] : [IMCI]),
  };
}
