"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RiskBadge } from "@/components/shared";
import { buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { scribeFallback } from "@/ai/fallbacks/scribe";
import { SAMPLE_NOTES } from "@/data/seed";
import { runTriageRules } from "@/lib/clinical/triage";
import { cn } from "@/lib/utils";

const CHIPS: [string, string][] = [["Salma, 34 weeks", SAMPLE_NOTES[0]], ["Baby, fast breathing", SAMPLE_NOTES[1]], ["Diarrhoea, 3 days", SAMPLE_NOTES[2]], ["Arm band 112 mm", SAMPLE_NOTES[3]]];

/** The real Scribe and Triage rules, running in the visitor's browser. */
export function NoteDemo() {
  const [note, setNote] = useState(CHIPS[0][1]);
  const { s, t } = useMemo(() => {
    const s = scribeFallback({ note: note || " " });
    return { s, t: runTriageRules({ ageMonths: s.ageMonths ?? (s.visitType === "child" ? 18 : null), pregnant: s.visitType === "anc", gestWeeks: null, postpartum: false, symptoms: s.symptoms, vitals: s.vitals }) };
  }, [note]);
  return (
    <div className="min-w-0 rounded-lg border bg-background p-4 shadow-sm sm:p-5">
      <label htmlFor="try-note" className="font-semibold">Try it here: type a visit note</label>
      <Textarea id="try-note" value={note} maxLength={400} rows={2} onChange={(e) => setNote(e.target.value)} className="mt-2 bg-card text-base" />
      <div className="mt-2 flex flex-wrap gap-2">{CHIPS.map(([l, n]) => <button key={l} onClick={() => setNote(n)} aria-pressed={note === n} className={cn("min-h-9 rounded-full border bg-card px-3 text-sm hover:bg-accent", note === n && "border-primary bg-accent font-medium")}>{l}</button>)}</div>
      <div aria-live="polite" className="mt-4">
        <div className="flex flex-wrap items-center gap-2"><RiskBadge level={t.level} score={t.score} className="px-3 py-1 text-sm" /><p className="text-sm font-medium">{t.nextStep.split(".")[0]}.</p></div>
        <dl className="mt-3 divide-y border-y text-sm">{s.fields.filter((f) => f.key !== "type").slice(0, 5).map((f) => <div key={f.key} className="flex items-center justify-between gap-3 py-2"><dt>{f.label} <span className="text-muted-foreground" lang="bn">{f.labelBn}</span></dt><dd className="text-right font-medium tabular-nums">{f.value} <span className={cn("ml-1 text-xs font-normal", f.confidence < 0.75 ? "text-triage-red" : "text-muted-foreground")}>{Math.round(f.confidence * 100)}% sure</span></dd></div>)}</dl>
        {t.level === "red" && <p className="mt-3 text-sm">Emergency: <a className="font-semibold underline" href="tel:999">999</a> or <a className="font-semibold underline" href="tel:16263">16263</a></p>}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">Rules run in your browser. Nothing is sent.</p><Link href={`/app/visits?note=${encodeURIComponent(note)}`} className={buttonVariants({ variant: "link", className: "px-0" })}>Continue in the app<ArrowRight /></Link></div>
    </div>
  );
}
