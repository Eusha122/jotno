/** Deterministic Scribe: Bangla + Banglish lexicon and digit regex. Pure, so it also runs offline in the browser. */
import type { Symptom, Vitals } from "@/types";
import type { ScribeInput, ScribeOutput } from "@/types/agents";
import { fromBnDigits, toBnDigits } from "@/lib/clock";

const LEX: [Symptom, RegExp, string, string, number][] = [
  ["severe_headache", /(মাথা|matha|mata).{0,14}(ব্যথা|ব্যাথা|byatha|betha|batha|dhor)|headache/i, "Severe headache", "তীব্র মাথাব্যথা", 0.93],
  ["blurred_vision", /ঝাপসা|jhapsa|japsa|chokhe kom|blur/i, "Blurred vision", "চোখে ঝাপসা", 0.94],
  ["convulsion", /খিঁচুনি|খিচুনি|khichuni|convuls|fits?\b/i, "Convulsion", "খিঁচুনি", 0.95],
  ["vaginal_bleeding", /রক্ত(পাত| যা| ভাঙ)|rokto ?(pat|ja|bhang)|bleeding/i, "Bleeding", "রক্তপাত", 0.9],
  ["severe_abdominal_pain", /পেট.{0,10}(ব্যথা|ব্যাথা)|pet.{0,8}(betha|byatha)|abdominal pain/i, "Severe abdominal pain", "তীব্র পেটব্যথা", 0.82],
  ["reduced_fetal_movement", /বাচ্চা.{0,10}(কম নড়|নড়ে না)|bac?c?ha.{0,10}(kom nor|nore na)|less movement/i, "Baby moving less", "বাচ্চা কম নড়ে", 0.88],
  ["swelling", /ফুল(ে|া)|fule|phula|swell/i, "Swelling", "ফোলা", 0.84], ["fever", /জ্বর|\bj(o|w|h)?or\b|jwar|fever/i, "Fever", "জ্বর", 0.93],
  ["cough", /কাশি|kashi|cough/i, "Cough", "কাশি", 0.92], ["chest_indrawing", /বুক.{0,10}(দেবে|ঢুকে)|buk.{0,10}(debe|dhuke)|indrawing/i, "Chest indrawing", "বুক দেবে যাওয়া", 0.88],
  ["breathing_difficulty", /শ্বাসকষ্ট|shash ?kosto|nishash.{0,6}kosto|breathless/i, "Difficulty breathing", "শ্বাসকষ্ট", 0.9],
  ["blood_in_stool", /পায়খানা.{0,8}রক্ত|paykhana.{0,8}rokto|blood in stool/i, "Blood in stool", "পায়খানায় রক্ত", 0.88],
  ["diarrhoea", /পাতলা|ডায়রিয়া|patla|diarr?h/i, "Diarrhoea", "পাতলা পায়খানা", 0.95], ["sunken_eyes", /চোখ.{0,6}(বসে|বসা)|chok(h)?.{0,6}bos[eh]|sunken/i, "Sunken eyes", "চোখ বসে গেছে", 0.91],
  ["unable_to_drink", /(দুধ|পানি).{0,8}(খেতে পার|খায় না)|(dudh|pani).{0,8}(khay na|khete par)|unable to drink/i, "Unable to drink", "পান করতে পারে না", 0.88],
  ["poor_appetite", /খেতে চায় না|খেতে চায় না|khete cha(y|e) ?na|no appetite/i, "Poor appetite", "খেতে চায় না", 0.9],
  ["vomits_everything", /সব বমি|sob bomi|vomits everything/i, "Vomits everything", "সব বমি করে", 0.86], ["lethargic", /নিস্তেজ|অচেতন|nistej|ochetan|letharg/i, "Lethargic", "নিস্তেজ", 0.9],
  ["missed_vaccine", /(টিকা|tika|teeka|vaccine).{0,14}(miss|মিস|বাদ|bad|dey ?n)/i, "Missed vaccine", "টিকা বাদ", 0.94], ["foul_discharge", /দুর্গন্ধ|durgondho|foul/i, "Foul discharge", "দুর্গন্ধযুক্ত স্রাব", 0.85],
];
const num = (m: RegExpMatchArray | null, i = 1) => (m ? Number(m[i]) : null);

export function scribeFallback({ note }: ScribeInput): ScribeOutput {
  const t = fromBnDigits(note), vitals: Vitals = {}, fields: ScribeOutput["fields"] = [], warnings: string[] = [];
  const add = (key: string, label: string, labelBn: string, value: string, confidence: number) => fields.push({ key, label, labelBn, value, confidence });
  const nm = note.match(/([\u0980-\u09FF]{3,})\s+(আপা|খালা|বেগম|ভাবি)/) ?? note.match(/\b([A-Z][a-z]{2,})\s+(apa|begum|khala|bhabi)/i);
  if (nm) add("patient", "Patient", "রোগী", nm[1], 0.86);
  const bp = t.match(/(\d{2,4})\s*[/\\]\s*(\d{2,4})/);
  if (bp) {
    let s = +bp[1], d = +bp[2], c = 0.97;
    if (s > 300 && s % 10 === 0) { warnings.push(`Blood pressure "${bp[0]}" looks like a typing error. Did you mean ${s / 10}/${d}?`); s /= 10; c = 0.45; }
    if (d > 200 && d % 10 === 0) { d /= 10; c = 0.45; }
    if (s >= 40 && s <= 300 && d >= 20 && d <= 200) { vitals.systolic = s; vitals.diastolic = d; add("bp", "Blood pressure", "রক্তচাপ", `${s}/${d} mmHg`, c); }
    else warnings.push(`Blood pressure "${bp[0]}" is outside the possible range. Measure again.`);
  }
  const age = t.match(/(\d{1,2})\s*(mash|maas|mas\b|মাস|month)/i), yr = t.match(/(\d{1,2})\s*(bochor|bosor|বছর|year)/i);
  const ageMonths = age ? num(age) : yr ? num(yr)! * 12 : null;
  if (ageMonths !== null) add("age", "Age", "বয়স", age ? `${ageMonths} months` : `${ageMonths / 12} years`, 0.92);
  const rr = t.match(/(?:nishash|nishwas|shash|শ্বাস|নিঃশ্বাস|নিশ্বাস|breath)\D{0,22}(\d{2,3})/i);
  if (rr) { vitals.respRate = +rr[1]; add("rr", "Breaths per minute", "প্রতি মিনিটে শ্বাস", rr[1], 0.9); }
  const muac = t.match(/(?:muac|মুয়াক|বাহু)\D{0,6}(\d{2,3})/i);
  if (muac) { vitals.muacMm = +muac[1]; add("muac", "MUAC", "বাহুর মাপ (MUAC)", `${muac[1]} mm`, 0.95); }
  const temp = t.match(/(\d{2,3}(?:\.\d)?)\s*(?:°|degree|ডিগ্রি|digri)/i) ?? t.match(/(?:temp|tapmatra|তাপমাত্রা)\D{0,6}(\d{2,3}(?:\.\d)?)/i);
  if (temp) { const v = +temp[1], cel = v > 45 ? +(((v - 32) * 5) / 9).toFixed(1) : v; if (cel >= 30 && cel <= 45) { vitals.tempC = cel; add("temp", "Temperature", "তাপমাত্রা", `${cel} °C`, 0.9); } }
  const kg = t.match(/(\d{1,3}(?:\.\d)?)\s*(?:kg|কেজি|keji)/i); if (kg) { vitals.weightKg = +kg[1]; add("weight", "Weight", "ওজন", `${kg[1]} kg`, 0.92); }
  const dur = t.match(/(\d{1,2})\s*(?:din\b|দিন|days?)/i); if (dur) { vitals.durationDays = +dur[1]; add("duration", "Duration", "কত দিন", `${dur[1]} days`, 0.9); }
  const wk = t.match(/(\d{1,2})\s*(?:week|shoptaho|soptaho|সপ্তাহ)/i); if (wk) add("weeks", "Weeks mentioned", "সপ্তাহ", `${wk[1]} weeks`, 0.8);
  const symptoms: Symptom[] = [];
  for (const [code, re, en, bn, c] of LEX) if (re.test(note)) { symptoms.push(code); add(`sx_${code}`, en, bn, "Yes", c); }
  const child = /babu|shishu|bac?cha|বাবু|শিশু|বাচ্চা/i.test(note) || (ageMonths !== null && ageMonths < 60) || vitals.muacMm != null || symptoms.includes("missed_vaccine");
  const anc = /গর্ভ|gorbho|pregnan|ANC/i.test(note) || (!child && (symptoms.includes("blurred_vision") || symptoms.includes("reduced_fetal_movement")));
  const visitType = anc ? "anc" as const : child ? "child" as const : "general" as const;
  add("type", "Visit type", "ভিজিটের ধরন", { anc: "ANC", child: "Child", general: "General" }[visitType], anc || child ? 0.82 : 0.6);
  if (!symptoms.length && fields.length <= 1) warnings.push("No known symptom or vital found. Please type the fields by hand.");
  const confidence = +(fields.reduce((a, f) => a + f.confidence, 0) / fields.length).toFixed(2);
  const en = fields.filter((f) => f.key !== "type").map((f) => (f.value === "Yes" ? f.label : `${f.label}: ${f.value}`)).join("; ");
  const bn = fields.filter((f) => f.key !== "type").map((f) => (f.value === "Yes" ? f.labelBn : `${f.labelBn}: ${toBnDigits(f.value)}`)).join("; ");
  return {
    visitType, patientName: nm?.[1] ?? null, ageMonths, symptoms, vitals, fields, warnings, confidence, needsConfirm: fields.filter((f) => f.confidence < 0.75).map((f) => f.key),
    summaryEn: en || "Nothing recognised.", summaryBn: bn || "কিছু বোঝা যায়নি।", reasons: fields.map((f) => `${f.label} = ${f.value} (${Math.round(f.confidence * 100)}%)`), sources: ["Bangla/Banglish symptom lexicon v1"],
  };
}
