"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";

/** Horizontal scroll-snap deck. Every slide is in the HTML; print lays them out one per page. Swipe is native scrolling. */
export function Deck({ titles, children }: { titles: string[]; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null), [at, setAt] = useState(0), n = titles.length;
  const go = useCallback((i: number, smooth = true) => {
    const el = track.current, k = Math.max(0, Math.min(n - 1, i));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollTo({ left: k * el.clientWidth, behavior: smooth && !calm ? "smooth" : "instant" });
  }, [n]);

  useEffect(() => {
    const jump = () => { const k = Number(window.location.hash.replace("#slide-", "")); if (k >= 1) go(k - 1, false); };
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, [go]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, [role=dialog]")) return;
      const onControl = (e.target as HTMLElement).closest("a, button");
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !onControl)) { e.preventDefault(); go(at + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(at - 1); }
      else if (e.key === "Home") { e.preventDefault(); go(0); } else if (e.key === "End") { e.preventDefault(); go(n - 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, go, n]);
  const onScroll = () => {
    const el = track.current; if (!el) return;
    const k = Math.round(el.scrollLeft / el.clientWidth);
    if (k !== at) { setAt(k); window.history.replaceState(window.history.state, "", `#slide-${k + 1}`); }
  };
  const btn = "inline-flex size-11 items-center justify-center rounded-md border bg-card hover:bg-muted disabled:opacity-40";

  return (
    <div className="deck flex h-dvh flex-col">
      <style>{`@media print { @page { size: landscape; margin: 0 } .deck { height: auto !important; display: block !important } .deck-track { display: block !important; overflow: visible !important } .deck-slide { width: 100% !important; height: 100vh !important; break-after: page; overflow: hidden !important } .deck-slide * { -webkit-print-color-adjust: exact; print-color-adjust: exact } }`}</style>
      <div className="no-print h-1.5 bg-muted" role="progressbar" aria-label="Slide progress" aria-valuemin={1} aria-valuemax={n} aria-valuenow={at + 1}><div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${((at + 1) / n) * 100}%` }} /></div>
      <main ref={track} onScroll={onScroll} tabIndex={0} aria-label="Pitch deck slides" className="deck-track relative flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden outline-none [scrollbar-width:none]">{children}</main>
      <div className="no-print flex items-center gap-2 border-t bg-card px-3 py-2">
        <Link href="/" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-primary underline underline-offset-4">Judge Hub</Link>
        <p aria-live="polite" className="mx-auto min-w-0 truncate text-sm"><span className="tabular-nums">{at + 1} / {n}</span><span className="hidden sm:inline"> {titles[at]}</span></p>
        <button type="button" className={`${btn} hidden sm:inline-flex`} aria-label="Print all slides" onClick={() => window.print()}><Printer aria-hidden className="size-5" /></button>
        <button type="button" className={btn} aria-label="Previous slide" disabled={at === 0} onClick={() => go(at - 1)}><ChevronLeft aria-hidden className="size-5" /></button>
        <button type="button" className={btn} aria-label="Next slide" disabled={at === n - 1} onClick={() => go(at + 1)}><ChevronRight aria-hidden className="size-5" /></button>
      </div>
    </div>
  );
}
