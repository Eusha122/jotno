"use client";
import { useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SYMPTOM_LABEL } from "@/components/triage/symptoms";
import { fromBnDigits } from "@/lib/clock";
import { useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import { SYMPTOMS, VitalsSchema, type Symptom, type Vitals } from "@/types";
import type { ScribeOutput } from "@/types/agents";

export type Draft = Pick<ScribeOutput, "fields" | "symptoms" | "vitals" | "warnings" | "visitType">;
export const NEEDS_CONFIRM = 0.75;

const symptomOf = (key: string): Symptom | undefined => SYMPTOMS.find((s) => key === s || key === `sx_${s}`);
const VITAL: Record<string, keyof Vitals> = { rr: "respRate", respRate: "respRate", muac: "muacMm", muacMm: "muacMm", temp: "tempC", tempC: "tempC", weight: "weightKg", weightKg: "weightKg", duration: "durationDays", durationDays: "durationDays" };
const isBp = (key: string) => /^(bp|blood_?pressure)$/i.test(key);

/** Applies a correction. Returns null when the value is outside the possible range. */
export function applyCorrection(d: Draft, key: string, value: string): Draft | null {
  const text = fromBnDigits(value), sx = symptomOf(key);
  let vitals = d.vitals, symptoms = d.symptoms;
  if (isBp(key)) {
    const m = text.match(/(\d{2,4})\s*\/\s*(\d{2,4})/);
    if (!m || +m[1] <= +m[2]) return null;
    vitals = { ...vitals, systolic: +m[1], diastolic: +m[2] };
  } else if (VITAL[key]) {
    const m = text.match(/\d+(\.\d+)?/);
    if (!m) return null;
    vitals = { ...vitals, [VITAL[key]]: +m[0] };
  } else if (sx) {
    const yes = !/^(no|না|0|false)?$/i.test(text.trim());
    symptoms = yes ? [...new Set([...symptoms, sx])] : symptoms.filter((s) => s !== sx);
  }
  if (!VitalsSchema.safeParse(vitals).success) return null;
  return { ...d, vitals, symptoms, fields: d.fields.map((f) => (f.key === key ? { ...f, value, confidence: 1 } : f)) };
}

export function ScribeFields({ draft, confirmed, onConfirm, onCorrect }: { draft: Draft; confirmed: string[]; onConfirm: (key: string) => void; onCorrect: (next: Draft, key: string) => void }) {
  const t = useT();
  const [edit, setEdit] = useState<{ key: string; value: string; bad: boolean } | null>(null);
  const save = () => {
    if (!edit) return;
    const next = applyCorrection(draft, edit.key, edit.value);
    if (!next) { setEdit({ ...edit, bad: true }); return; }
    onCorrect(next, edit.key); setEdit(null);
  };
  return (
    <div className="space-y-3">
      {draft.warnings.map((w) => <p key={w} role="alert" className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />{w}</p>)}
      <ul className="divide-y rounded-md border">
        {draft.fields.map((f) => {
          const low = f.confidence < NEEDS_CONFIRM && !confirmed.includes(f.key), sx = symptomOf(f.key), editing = edit?.key === f.key;
          const label = sx ? t(...SYMPTOM_LABEL[sx]) : t(f.label, f.labelBn);
          return (
            <li key={f.key} className={cn("p-3", low && "bg-amber-50")}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="min-w-32 flex-1"><p className="text-xs text-muted-foreground">{label}</p><p className="font-medium break-words">{f.value === "Yes" ? t("Yes", "হ্যাঁ") : f.value}</p></div>
                <p className="text-xs tabular-nums">{confirmed.includes(f.key) ? <span className="inline-flex items-center gap-1 font-medium text-primary"><Check aria-hidden className="size-3.5" />{t("Checked by you", "আপনি যাচাই করেছেন")}</span> : <span className={cn(low && "font-semibold text-amber-950")}>{Math.round(f.confidence * 100)}% {low ? t("please check", "যাচাই করুন") : t("sure", "নিশ্চিত")}</span>}</p>
                {!editing && <div className="flex gap-2">
                  {low && <Button className="min-h-11" onClick={() => onConfirm(f.key)}>{t("It is right", "ঠিক আছে")}</Button>}
                  <Button variant="outline" className="min-h-11" aria-label={`${t("Correct", "ঠিক করুন")}: ${label}`} onClick={() => setEdit({ key: f.key, value: f.value, bad: false })}>{t("Correct", "ঠিক করুন")}</Button>
                </div>}
              </div>
              {editing && (
                <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
                  <label className="min-w-40 flex-1 text-sm">{t("Right value", "সঠিক মান")}{sx && <span className="text-muted-foreground"> ({t("Yes or No", "Yes বা No")})</span>}
                    <input autoFocus value={edit.value} aria-invalid={edit.bad} onChange={(e) => setEdit({ ...edit, value: e.target.value, bad: false })} className="mt-1 h-11 w-full rounded-md border bg-card px-3" /></label>
                  <Button type="submit" className="min-h-11">{t("Use this", "এটি নিন")}</Button>
                  <Button type="button" variant="ghost" className="min-h-11" onClick={() => setEdit(null)}>{t("Cancel", "বাতিল")}</Button>
                  {edit.bad && <p role="alert" className="w-full text-sm text-rose-900">{t("That value is not possible. Measure again.", "এই মান সম্ভব নয়। আবার মাপুন।")}</p>}
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
