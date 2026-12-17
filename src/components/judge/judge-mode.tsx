"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleCheck, CircleDashed, CircleX, Play, RefreshCw, Scale, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GuidedTour } from "./guided-tour";
import { GROUPS, RUBRIC } from "./rubric";
import { TOUR_EVENT, TOUR_STEPS } from "./tour-steps";

const KEY = "jotno-judge-open";
type Live = Record<string, { status: "pass" | "fail"; detail: string }>;
const remember = (v: boolean) => { try { sessionStorage.setItem(KEY, v ? "1" : "0"); } catch { /* the panel still works on this page */ } };

/** Floating rubric checklist. It does not block the page, so a judge can read the evidence beside it. */
export function JudgeMode() {
  const path = usePathname();
  const [open, setOpen] = useState(false), [live, setLive] = useState<Live | null>(null), [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const trigger = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const j = await (await fetch("/api/judge", { cache: "no-store" })).json();
      if (!j.ok) throw new Error(j.error);
      setLive(Object.fromEntries((j.data.criteria as { id: string; status: "pass" | "fail"; detail: string }[]).map((c) => [c.id, c])));
      setState("idle");
    } catch { setState("error"); }
  }, []);
  useEffect(() => { try { if (sessionStorage.getItem(KEY) === "1" && window.innerWidth >= 1024) setOpen(true); } catch { /* stay closed */ } }, []);
  useEffect(() => { if (open) void load(); }, [open, load]);
  const close = useCallback(() => { setOpen(false); remember(false); requestAnimationFrame(() => trigger.current?.focus()); }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const show = () => { setOpen(true); remember(true); requestAnimationFrame(() => heading.current?.focus()); };
  /** On a phone the panel covers the page, so following a link closes it. */
  const follow = () => { if (window.innerWidth < 1024) { setOpen(false); remember(false); } };
  const passed = live ? RUBRIC.filter((c) => live[c.id]?.status === "pass").length : null;
  const link = "inline-flex min-h-8 items-center font-medium text-primary underline underline-offset-2";

  return (
    <>
      <button ref={trigger} type="button" onClick={open ? close : show} aria-expanded={open} aria-controls="judge-panel"
        className={cn("no-print fixed left-4 z-40 inline-flex h-11 items-center gap-2 rounded-full border bg-foreground px-4 text-sm font-semibold text-background shadow-lg hover:bg-foreground/90", path === "/pitchdeck" ? "bottom-20" : "bottom-20 lg:bottom-6")}>
        <Scale aria-hidden className="size-4" />Judge Mode
      </button>
      {open && (
        <aside id="judge-panel" role="dialog" aria-labelledby="judge-title" className="no-print pop-in fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l bg-card shadow-lg sm:w-[26rem]">
          <div className="flex items-start gap-2 border-b p-4">
            <div className="min-w-0 flex-1">
              <h2 id="judge-title" ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">Judge Mode</h2>
              <p role="status" className="text-sm text-muted-foreground">{state === "error" ? "The checks did not load. Try again." : passed === null ? "Running the checks now" : `${passed} of ${RUBRIC.length} self-checks pass right now`}</p>
            </div>
            <Button variant="ghost" className="size-11" aria-label="Run the checks again" disabled={state === "loading"} onClick={() => void load()}><RefreshCw className={state === "loading" ? "animate-spin" : ""} /></Button>
            <Button variant="ghost" className="size-11" aria-label="Close Judge Mode" onClick={close}><X /></Button>
          </div>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
            <section aria-labelledby="judge-tour">
              <h3 id="judge-tour" className="font-semibold">Five-step tour</h3>
              <ol className="mt-1 text-sm">{TOUR_STEPS.map((s, i) => <li key={s.href}><Link href={s.href} onClick={follow} className="flex min-h-9 items-center gap-2 rounded-md hover:bg-muted"><span className="w-4 text-right text-muted-foreground tabular-nums">{i + 1}</span><span className="underline underline-offset-2">{s.title}</span></Link></li>)}</ol>
              <Button className="mt-2 h-11 px-4" onClick={() => { follow(); window.dispatchEvent(new Event(TOUR_EVENT)); }}><Play />Start the tour</Button>
            </section>
            {GROUPS.map((g) => (
              <section key={g.id} aria-labelledby={`judge-${g.id}`}>
                <h3 id={`judge-${g.id}`} className="flex items-baseline justify-between gap-3 font-semibold"><span>{g.title}</span><span className="shrink-0 text-sm font-medium text-muted-foreground">weight {g.weight}</span></h3>
                <ul className="mt-1 divide-y">{RUBRIC.filter((c) => c.group === g.id).map((c) => {
                  const r = live?.[c.id], Icon = !r ? CircleDashed : r.status === "pass" ? CircleCheck : CircleX;
                  return (
                    <li key={c.id} className="flex gap-2.5 py-2.5 text-sm">
                      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", !r ? "text-muted-foreground" : r.status === "pass" ? "text-triage-green" : "text-triage-red")} />
                      <div className="min-w-0">
                        <p className="font-medium">{c.title} <span className="font-normal text-muted-foreground">{!r ? "(checking)" : r.status === "pass" ? "(pass)" : "(fail)"}</span></p>
                        <p className="break-words text-muted-foreground">{r?.detail ?? c.claim}</p>
                        <p className="flex flex-wrap gap-x-4">{c.evidence.map((e) => e.href.startsWith("/demo-") ? <a key={e.href} href={e.href} className={link}>{e.label}</a> : <Link key={e.href} href={e.href} onClick={follow} className={link}>{e.label}</Link>)}</p>
                      </div>
                    </li>
                  );
                })}</ul>
              </section>
            ))}
            <p className="text-sm text-muted-foreground">These are automated self-checks with weights from the official rubric. They are evidence, not a score.</p>
          </div>
          <div className="flex flex-wrap gap-2 border-t p-4">
            <a href="/?kiosk=1" className={buttonVariants({ variant: "outline", className: "h-11 px-3" })}>Kiosk mode</a>
            <Link href="/prompt" onClick={follow} className={buttonVariants({ variant: "outline", className: "h-11 px-3" })}>The prompt</Link>
            <a href="/judge.json" className={buttonVariants({ variant: "outline", className: "h-11 px-3" })}>judge.json</a>
          </div>
        </aside>
      )}
      <GuidedTour />
    </>
  );
}
