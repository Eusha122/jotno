import type { Symptom } from "@/types";

/** Plain labels for the symptom codes, English then Bangla. */
export const SYMPTOM_LABEL: Record<Symptom, [string, string]> = {
  severe_headache: ["Severe headache", "তীব্র মাথাব্যথা"], blurred_vision: ["Blurred vision", "চোখে ঝাপসা দেখা"], convulsion: ["Convulsion", "খিঁচুনি"],
  vaginal_bleeding: ["Vaginal bleeding", "রক্তপাত"], severe_abdominal_pain: ["Severe belly pain", "তীব্র পেটব্যথা"], reduced_fetal_movement: ["Baby moving less", "বাচ্চা কম নড়ে"],
  swelling: ["Swelling of face or hands", "মুখ বা হাত ফোলা"], foul_discharge: ["Foul discharge", "দুর্গন্ধযুক্ত স্রাব"], fever: ["Fever", "জ্বর"], cough: ["Cough", "কাশি"],
  chest_indrawing: ["Chest indrawing", "বুক দেবে যাওয়া"], breathing_difficulty: ["Hard to breathe", "শ্বাসকষ্ট"], diarrhoea: ["Diarrhoea", "পাতলা পায়খানা"],
  sunken_eyes: ["Sunken eyes", "চোখ বসে যাওয়া"], blood_in_stool: ["Blood in stool", "পায়খানায় রক্ত"], unable_to_drink: ["Cannot drink or breastfeed", "পান করতে পারে না"],
  poor_appetite: ["Poor appetite", "খেতে চায় না"], vomits_everything: ["Vomits everything", "সব বমি করে"], lethargic: ["Very weak or sleepy", "নিস্তেজ"], missed_vaccine: ["Missed vaccine", "টিকা বাদ পড়েছে"],
};

export const SYMPTOM_GROUPS: { id: string; en: string; bn: string; items: Symptom[] }[] = [
  { id: "pregnancy", en: "Pregnancy and after birth", bn: "গর্ভাবস্থা ও প্রসবের পরে", items: ["severe_headache", "blurred_vision", "vaginal_bleeding", "severe_abdominal_pain", "reduced_fetal_movement", "swelling", "foul_discharge"] },
  { id: "child", en: "Child", bn: "শিশু", items: ["unable_to_drink", "vomits_everything", "chest_indrawing", "diarrhoea", "sunken_eyes", "blood_in_stool", "poor_appetite", "missed_vaccine"] },
  { id: "general", en: "Anyone", bn: "যে কেউ", items: ["convulsion", "lethargic", "breathing_difficulty", "fever", "cough"] },
];
