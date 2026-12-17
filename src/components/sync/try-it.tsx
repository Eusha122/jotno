"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { DEMO_CHW, members } from "@/data/seed";
import { runTriageRules } from "@/lib/clinical/triage";
import { DEMO_NOW } from "@/lib/clock";
import { useCan, useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";

const CHILD = members.find((m) => m.ageMonths >= 12 && m.ageMonths < 60)!;

/** Go offline, save a visit, come back. Uses the same store actions as real work. */
export function TryIt() {
  const t = useT(), online = useStore((s) => s.online), setOnline = useStore((s) => s.setOnline), saveVisit = useStore((s) => s.saveVisit), canWrite = useCan("visits.write");
  const [step, setStep] = useState(0);
  const now = step === 3 ? 3 : online ? 0 : Math.max(1, step);
  const save = () => {
    const symptoms = ["cough" as const], vitals = { tempC: 36.8, respRate: 30 }, r = runTriageRules({ ageMonths: CHILD.ageMonths, pregnant: false, gestWeeks: null, postpartum: false, symptoms, vitals });
    saveVisit({ householdId: CHILD.householdId, memberId: CHILD.id, chwId: DEMO_CHW, date: DEMO_NOW, type: "child", note: "নমুনা: কাশি, জ্বর নেই", symptoms, vitals, level: r.level, score: r.score, source: "text", durationSec: 20 });
    setStep(2); toast.success(t("Sample visit saved on this phone.", "নমুনা ভিজিট এই ফোনে সেভ হয়েছে।"));
  };
  const steps = [
    { label: t("Go offline", "অফলাইনে যান"), go: () => { setOnline(false); setStep(1); } },
    { label: t("Save a sample visit", "নমুনা ভিজিট সেভ করুন"), go: save },
    { label: t("Come back online", "অনলাইনে ফিরুন"), go: () => { const n = useStore.getState().syncQueue.filter((q) => q.status === "pending").length; setOnline(true); setStep(3); toast.success(t(`${n} record(s) synced.`, `${n}টি রেকর্ড সিঙ্ক হয়েছে।`)); } },
  ];
  return (
    <Panel id="try" title={t("Try it in three steps", "তিন ধাপে দেখুন")}>
      <ol className="space-y-2">{steps.map((s, i) => { const done = now > i; return (
        <li key={i} className="flex items-center gap-3"><span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold", done && "border-primary bg-primary text-primary-foreground")}>{done ? <Check className="size-4" /> : i + 1}</span>
          <Button variant={now === i ? "default" : "outline"} className="min-h-11 flex-1 justify-start" disabled={now !== i || (i === 1 && !canWrite)} onClick={s.go}>{s.label}{done && <span className="sr-only"> ({t("done", "শেষ")})</span>}</Button></li>); })}</ol>
      {now === 3 && <div role="status" className="mt-3 text-sm"><p>{t("Done. The visit left the phone and is in the list as synced.", "শেষ। ভিজিটটি ফোন থেকে গেছে এবং তালিকায় সিঙ্ক দেখাচ্ছে।")}</p><Button variant="ghost" className="mt-1 min-h-11" onClick={() => setStep(0)}>{t("Try again", "আবার দেখুন")}</Button></div>}
    </Panel>
  );
}
