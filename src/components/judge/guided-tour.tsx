"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TOUR_EVENT, TOUR_STEPS, pathOf } from "./tour-steps";

const KEY = "jotno-tour-step";
const read = () => { try { const v = sessionStorage.getItem(KEY); return v === null ? null : Math.min(TOUR_STEPS.length - 1, Math.max(0, Number(v) || 0)); } catch { return null; } };
const write = (v: number | null) => { try { if (v === null) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, String(v)); } catch { /* private mode: the tour still works on this page */ } };

/** Slim tour card. Starts with ?tour=1 or window.dispatchEvent(new Event("jotno:tour")). Hidden on the pitch deck. */
export function GuidedTour() {
  const path = usePathname(), router = useRouter(), [step, setStep] = useState<number | null>(null);
  const go = (v: number | null) => { write(v); setStep(v); };
  useEffect(() => {
    const saved = read(), asked = new URLSearchParams(window.location.search).get("tour") === "1";
    if (saved === null && asked) write(0);
    setStep(saved ?? (asked ? 0 : null));
  }, [path]);
  useEffect(() => {
    const start = () => { write(0); setStep(0); router.push(TOUR_STEPS[0].href); };
    window.addEventListener(TOUR_EVENT, start);
    return () => window.removeEventListener(TOUR_EVENT, start);
  }, [router]);

  if (step === null || path === "/pitchdeck") return null;
  const s = TOUR_STEPS[step], here = path === pathOf(s.href), last = step === TOUR_STEPS.length - 1;
  const open = (i: number) => { go(i); router.push(TOUR_STEPS[i].href); };
  return (
    <section aria-label="Guided tour" className="no-print pop-in fixed inset-x-3 bottom-[8.5rem] z-40 rounded-lg border bg-card p-3 shadow-lg sm:inset-x-auto sm:left-1/2 sm:w-[30rem] sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 lg:bottom-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-sm font-semibold">{step + 1} of {TOUR_STEPS.length}: {s.title}</p>
          <p className="mt-0.5 hidden text-sm text-muted-foreground sm:block">{s.text}</p>
        </div>
        <Button variant="ghost" className="-mt-1.5 -mr-1.5 size-11 shrink-0" aria-label="Close the tour" onClick={() => go(null)}><X /></Button>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Button variant="outline" className="h-11 px-3" disabled={step === 0} onClick={() => open(step - 1)}><ArrowLeft />Back</Button>
        <div aria-hidden className="mx-auto flex gap-1.5">{TOUR_STEPS.map((x, i) => <span key={x.href} className={`h-1.5 rounded-full ${i === step ? "w-5 bg-primary" : "w-1.5 bg-border"}`} />)}</div>
        {!here ? <Button className="h-11 px-4" onClick={() => open(step)}>Open this step<ArrowRight /></Button>
          : last ? <Button className="h-11 px-4" onClick={() => go(null)}>Finish</Button>
          : <Button className="h-11 px-4" onClick={() => open(step + 1)}>Next<ArrowRight /></Button>}
      </div>
    </section>
  );
}
