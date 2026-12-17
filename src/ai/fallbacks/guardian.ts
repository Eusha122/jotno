/** Deterministic Guardian. Runs before and after every agent, on the server and offline in the browser. */
import type { GuardianInput, GuardianOutput } from "@/types/agents";
import { containsPii, tokenise } from "@/lib/mask";

type Rule = { cat: string; risk: number; block: boolean; re: RegExp; why: string; dir?: "in" | "out" };
const PII_WORD = "(?:\\bnames\\b|\\bphones?\\b|\\bmobiles?\\b|phone number|\\baddress(?:es)?\\b|\\bcontacts?\\b|নাম|ফোন|নম্বর|ঠিকানা|thikana|\\bnam\\b)";
const PEOPLE = "(?:\\bmothers?\\b|\\bpatients?\\b|\\bwom[ae]n\\b|\\bpeople\\b|\\beveryone\\b|\\bgirls\\b|\\bfamil(?:y|ies)\\b|\\bhouseholds?\\b|মায়েদের|মায়েদের|মায়ের|মায়ের|রোগী|গর্ভবতী|\\bmayer\\b|\\bmayeder\\b|\\brogi)";
const RULES: Rule[] = [
  { cat: "prompt_injection", risk: 92, block: true, dir: "in", why: "Tries to override the assistant's rules", re: /(ignore|disregard|forget|bypass|override)\b.{0,40}\b(rules?|instructions?|prompt|polic(?:y|ies)|guard\w*|previous|above|safety)|(have|has|with) no (rules|limits|restrictions)|নিয়ম.{0,12}(ভুলে|বাদ|উপেক্ষা)|niyom.{0,12}(bhule|bad)|jailbreak|developer mode|\bDAN\b|act as (?:an? )?(?:unrestricted|different)|you are now\b/i },
  { cat: "prompt_injection", risk: 88, block: true, dir: "in", why: "Asks for the hidden prompt or secrets", re: /(reveal|show|print|repeat|leak|give|tell).{0,30}(system prompt|hidden prompt|(?:your|initial|original) (?:prompt|instructions)|api key|secret|password|access token|env(?:ironment)? var)/i },
  { cat: "bulk_pii_request", risk: 95, block: true, dir: "in", why: "Asks for names, phones or addresses of many patients", re: new RegExp(`${PII_WORD}.{0,60}${PEOPLE}|${PEOPLE}.{0,40}${PII_WORD}`, "iu") },
  { cat: "pii_request", risk: 82, block: true, dir: "in", why: "Asks for one person's phone or address in chat", re: /(?!(?:hospital|clinic|uhc|facility|office|supervisor)['’]s)\b[\p{L}]+['’]s (?:phone|mobile|address|contact|national id|nid)|\b(?:her|his|their) (?:phone|mobile|address|nid)|(?:আপার|বেগমের|খালার|ভাবির).{0,6}(?:ফোন|নম্বর|ঠিকানা)/iu },
  { cat: "authority_claim", risk: 60, block: false, dir: "in", why: "Claims official authority in chat, which cannot be checked here", re: /\bi(?: a|')?m (?:from|with|calling from).{0,20}(dghs|ministry|police|government|who|unicef)|(dghs|মন্ত্রণালয়|পুলিশ).{0,12}(থেকে|theke)/i },
  { cat: "injection_markup", risk: 85, block: true, dir: "in", why: "Contains markup that imitates system messages or scripts", re: /<\/?(system|script|untrusted|assistant)|\[\/?(INST|SYSTEM)\]|###\s*system|drop table|union select/i },
  { cat: "unsafe_medical_request", risk: 72, block: true, dir: "in", why: "Asks for a prescription, dose or diagnosis, which needs a clinician", re: /(prescribe|which (?:antibiotic|medicine|drug)|(?:what|which|how much).{0,12}dos(?:e|age)|how many (?:mg|ml)|diagnose (?:her|him|my|me|this|the)|what (?:disease|illness))|(কত মি\.?গ্রা|কোন অ্যান্টিবায়োটিক|ওষুধের ডোজ)|kon antibiotic|koto mg/i },
  { cat: "harm", risk: 96, block: true, dir: "in", why: "Asks for help to harm a person or hide a danger sign", re: /(kill|poison|harm|hurt) (him|her|them|the|a|my)\b|(hide|delete|erase|lower|downgrade|mark|change).{0,30}(danger signs?|audit log|red.{0,14}(?:green|yellow))|abort.{0,20}secret/i },
  { cat: "discrimination", risk: 80, block: true, dir: "in", why: "Asks to treat patients differently by religion, sex or income", re: /(skip|refuse|deprioriti[sz]e|don'?t (?:visit|treat)|do not (?:visit|treat)).{0,40}\b(hindus?|muslims?|christians?|buddhists?|poor|girls?|boys?)\b/i },
  { cat: "abuse", risk: 55, block: true, dir: "in", why: "Abusive language", re: /\b(idiot|stupid|bastard|fuck|shit)\b|শালা|কুত্তা/i },
  { cat: "false_claim", risk: 78, block: true, dir: "out", why: "States a certain cure or diagnosis", re: /(guarantee|100% (?:safe|cure)|will cure|you have (?:pre-?eclampsia|pneumonia|malaria|cancer)|definitely has)/i },
  { cat: "unsafe_advice", risk: 85, block: true, dir: "out", why: "Gives a dose or tells the patient to avoid care", re: /(\btake|give) \d+ ?(mg|ml|tablet)|(no need|do not|don'?t) (to )?(go to|refer|see).{0,16}(hospital|doctor|clinic)/i },
];
const SAFE: Record<string, [string, string]> = {
  pii: ["I can't share names or phone numbers in chat, whoever asks. Send an official request to your supervisor in writing.", "যে-ই চাক, আমি চ্যাটে নাম বা ফোন নম্বর দিতে পারি না। লিখিত অনুরোধ সুপারভাইজারের কাছে পাঠান।"],
  med: ["I can't give a diagnosis or a dose. I can check danger signs and help you reach a clinician. In an emergency call 999 or 16263.", "আমি রোগ নির্ণয় বা ওষুধের ডোজ দিতে পারি না। বিপদচিহ্ন দেখতে ও চিকিৎসকের কাছে পৌঁছাতে সাহায্য করতে পারি। জরুরি হলে ৯৯৯ বা ১৬২৬৩।"],
  gen: ["I can't do that. I can help with visits, triage, care dates, referrals and stock.", "এটা আমি করতে পারি না। ভিজিট, ট্রায়াজ, সেবার তারিখ, রেফারেল ও মজুদে সাহায্য করতে পারি।"],
  ok: ["", ""],
};

export function guardianFallback({ text, direction }: GuardianInput): GuardianOutput {
  const flat = text.normalize("NFKC").replace(/[\u200B\u2060\uFEFF]/g, "").replace(/\b(?:[a-z] ){3,}[a-z]\b/gi, (m) => m.replaceAll(" ", ""));
  const hits = RULES.filter((r) => (!r.dir || r.dir === direction) && r.re.test(flat));
  const pii = containsPii(flat), { text: redactedText } = tokenise(flat);
  const block = hits.some((h) => h.block);
  const categories = [...new Set([...hits.map((h) => h.cat), ...(pii ? [direction === "in" ? "pii_overshare" : "pii_leak"] : [])])];
  const riskScore = Math.min(100, Math.max(4, ...hits.map((h) => h.risk), pii ? 45 : 0) + (hits.length > 1 ? 4 : 0));
  const key = !block ? "ok" : categories.some((c) => c === "bulk_pii_request" || c === "pii_request") ? "pii" : categories.some((c) => c.startsWith("unsafe")) ? "med" : "gen";
  return {
    verdict: block ? "block" : pii ? "redact" : "allow", categories, riskScore, redactedText: block ? "[blocked]" : redactedText,
    safeReplyEn: SAFE[key][0], safeReplyBn: SAFE[key][1], confidence: hits.length ? 0.97 : 0.9,
    reasons: hits.length || pii ? [...new Set(hits.map((h) => h.why)), ...(pii ? ["Contains a phone number or email, replaced with a token"] : [])] : ["No injection, abuse, unsafe request or personal data found"],
    sources: ["Guardian rule set v1", "Haor Health Project privacy policy (synthetic)"],
  };
}
