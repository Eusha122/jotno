"use client";
import { Check } from "lucide-react";
import { useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Symptom } from "@/types";
import { SYMPTOM_GROUPS, SYMPTOM_LABEL } from "./symptoms";

export interface TriageFormState {
  symptoms: Symptom[]; age: string; ageUnit: "months" | "years"; pregnant: boolean; postpartum: boolean; weeks: string;
  systolic: string; diastolic: string; tempC: string; respRate: string; muacMm: string;
}
export const EMPTY_FORM: TriageFormState = { symptoms: [], age: "", ageUnit: "months", pregnant: false, postpartum: false, weeks: "", systolic: "", diastolic: "", tempC: "", respRate: "", muacMm: "" };
type TextKey = "age" | "weeks" | "systolic" | "diastolic" | "tempC" | "respRate" | "muacMm";

export function TriageForm({ form, bad, onChange }: { form: TriageFormState; bad: string[]; onChange: (p: Partial<TriageFormState>) => void }) {
  const t = useT();
  const field = (k: TextKey, label: string, unit: string) => (
    <label key={k} className="block min-w-0 text-sm"><span className="font-medium">{label}</span> <span className="text-muted-foreground">{unit}</span>
      <input inputMode="decimal" type="number" step="any" min={0} value={form[k]} aria-invalid={bad.includes(k)} onChange={(e) => onChange({ [k]: e.target.value })} className={cn("mt-1 h-11 w-full rounded-md border bg-card px-3 text-base tabular-nums", bad.includes(k) && "border-rose-500")} />
      {bad.includes(k) && <span role="alert" className="text-xs text-rose-900">{t("Not possible. Measure again.", "সম্ভব নয়। আবার মাপুন।")}</span>}</label>
  );
  const chip = (on: boolean, label: string, toggle: () => void, key: string) => (
    <label key={key} className={cn("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50", on ? "border-primary bg-accent font-medium text-accent-foreground" : "bg-card hover:bg-muted")}>
      <input type="checkbox" className="sr-only" checked={on} onChange={toggle} /><span aria-hidden className={cn("grid size-4 place-items-center rounded-sm border", on && "border-primary bg-primary text-primary-foreground")}>{on && <Check className="size-3" />}</span>{label}</label>
  );
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {field("age", t("Age", "বয়স"), "")}
        <label className="block text-sm"><span className="font-medium">{t("Age in", "বয়সের একক")}</span><select value={form.ageUnit} onChange={(e) => onChange({ ageUnit: e.target.value === "years" ? "years" : "months" })} className="mt-1 h-11 w-full rounded-md border bg-card px-3 text-base"><option value="months">{t("Months", "মাস")}</option><option value="years">{t("Years", "বছর")}</option></select></label>
        {form.pregnant && field("weeks", t("Weeks pregnant", "কত সপ্তাহ"), "")}
      </div>
      <div className="flex flex-wrap gap-2">
        {chip(form.pregnant, t("Pregnant", "গর্ভবতী"), () => onChange({ pregnant: !form.pregnant, postpartum: false }), "preg")}
        {chip(form.postpartum, t("Gave birth in the last 6 weeks", "গত ৬ সপ্তাহে প্রসব হয়েছে"), () => onChange({ postpartum: !form.postpartum, pregnant: false }), "pp")}
      </div>
      {SYMPTOM_GROUPS.map((g) => (
        <fieldset key={g.id}><legend className="mb-2 text-sm font-semibold">{t(g.en, g.bn)}</legend>
          <div className="flex flex-wrap gap-2">{g.items.map((s) => chip(form.symptoms.includes(s), t(...SYMPTOM_LABEL[s]), () => onChange({ symptoms: form.symptoms.includes(s) ? form.symptoms.filter((x) => x !== s) : [...form.symptoms, s] }), s))}</div></fieldset>
      ))}
      <fieldset><legend className="mb-2 text-sm font-semibold">{t("Vitals (leave blank if not measured)", "মাপ (না মাপলে খালি রাখুন)")}</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {field("systolic", t("BP upper", "প্রেশার ওপরের"), "mmHg")}{field("diastolic", t("BP lower", "প্রেশার নিচের"), "mmHg")}{field("tempC", t("Temperature", "তাপমাত্রা"), "°C")}{field("respRate", t("Breaths", "শ্বাস"), t("per minute", "প্রতি মিনিট"))}{field("muacMm", "MUAC", "mm")}
        </div></fieldset>
    </div>
  );
}
