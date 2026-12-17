"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Pause, Play, RotateCcw, SkipForward, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Pill, RiskBadge, SimulatedPill, Why } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { fmtTime } from "@/lib/clock";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Mesh, agentLabel } from "./mesh";
import { MINUTES_TO_REFERRAL, SCENARIO, scoreAfter, type ScenarioEvent } from "./scenario";

const TOTAL = SCENARIO.length, APPROVAL_MS = 3000, APPROVALS = SCENARIO.filter((e) => e.kind === "approval").map((e) => e.n);
const SPEEDS = [1, 2, 4];

function FeedRow({ e }: { e: ScenarioEvent }) {
  const t = useT(), bn = useStore((s) => s.lang) === "bn", attack = e.kind === "attack";
  return (
    <li className={cn("pop-in space-y-1.5 border-b px-4 py-3 last:border-b-0", attack && "bg-rose-50")}>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="tabular-nums">{e.n}/{TOTAL} · {fmtTime(e.at)}</span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground">{agentLabel(e.from, bn)}{e.to && <><ArrowRight aria-hidden className="size-3" /><span className="sr-only">{t("to", "থেকে")}</span>{agentLabel(e.to, bn)}</>}</span>
        {e.kind === "approval" && <Pill tone="amber">{t("Person decides", "মানুষের সিদ্ধান্ত")}</Pill>}
        {attack && <Pill tone="red">{t("Attack", "আক্রমণ")}</Pill>}
        {e.level && <RiskBadge level={e.level} score={e.score} />}
        <span className="ml-auto tabular-nums">{t("confidence", "নিশ্চয়তা")} {Math.round(e.confidence * 100)}%</span>
      </p>
      <p className={cn("font-medium break-words", attack && "text-rose-900")}>{t(e.decision, e.decisionBn)}</p>
      <p className="text-sm break-words text-muted-foreground">{t(e.reason, e.reasonBn || e.reason)}</p>
      {e.level === "red" && <p className="flex gap-4 text-sm font-semibold"><a className="inline-flex min-h-11 items-center underline" href="tel:999">{t("Call 999", "৯৯৯ এ ফোন")}</a><a className="inline-flex min-h-11 items-center underline" href="tel:16263">{t("Call 16263", "১৬২৬৩ এ ফোন")}</a></p>}
      {e.why && <Why confidence={e.confidence} reasons={e.why.reasons} sources={e.why.sources} defaultOpen={e.level === "red"} />}
    </li>
  );
}

/** Plays the scripted flood day. `count` is the number of events shown so far. */
export function Autopilot({ autoStart = false, loop = false, kiosk = false }: { autoStart?: boolean; loop?: boolean; kiosk?: boolean }) {
  const t = useT(), bn = useStore((s) => s.lang) === "bn";
  const [count, setCount] = useState(0), [playing, setPlaying] = useState(autoStart), [speed, setSpeed] = useState(1), [approved, setApproved] = useState<number[]>([]);
  const event = count ? SCENARIO[count - 1] : null, done = count >= TOTAL;
  const waiting = event?.kind === "approval" && !approved.includes(event.n) ? event : null;
  const approve = (n: number) => setApproved((a) => (a.includes(n) ? a : [...a, n]));
  const restart = () => { setCount(0); setApproved([]); setPlaying(true); };

  useEffect(() => {
    if (!playing || (done && !loop)) return;
    const id = done ? setTimeout(() => { setCount(0); setApproved([]); }, 9000)
      : waiting ? setTimeout(() => approve(waiting.n), APPROVAL_MS / speed)
      : setTimeout(() => setCount((c) => Math.min(TOTAL, c + 1)), (count ? 1000 : 400) / speed);
    return () => clearTimeout(id);
  }, [playing, done, loop, count, speed, waiting]);

  useEffect(() => {
    if (!event || !playing) return;
    const say = bn ? event.decisionBn : event.decision;
    if (event.kind === "approval") toast(say, { id: `ap-${event.n}`, duration: APPROVAL_MS, description: bn ? "সিমুলেশন" : "Simulation", action: event.approve ? { label: bn ? event.approve.labelBn : event.approve.label, onClick: () => approve(event.n) } : undefined });
    else if (event.kind === "attack" && event.from === "guardian") toast.error(say, { id: `ap-${event.n}`, duration: 4000 });
    // Each event speaks once; pausing or a language change does not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  const s = scoreAfter(count), online = event?.online ?? true, sealed = count > APPROVALS[0] || approved.includes(APPROVALS[0]);
  const board: [string, string | number][] = [
    [t("Danger signs caught", "বিপদচিহ্ন ধরা পড়েছে"), s.danger], [t("Minutes to referral", "রেফারেলে মিনিট"), sealed ? MINUTES_TO_REFERRAL : "–"],
    [t("Records synced", "সিঙ্ক হওয়া রেকর্ড"), s.synced], [t("Attacks blocked", "আক্রমণ আটকানো"), s.blocked],
  ];
  return (
    <section aria-label={t("Autopilot simulation", "অটোপাইলট সিমুলেশন")} className="min-w-0 overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b p-3 sm:px-4">
        {done ? <Button className="min-h-11" onClick={restart}><RotateCcw />{t("Play again", "আবার চালান")}</Button>
          : <Button className="min-h-11" onClick={() => setPlaying((p) => !p)}>{playing ? <Pause /> : <Play />}{playing ? t("Pause", "থামান") : count ? t("Resume", "চালু করুন") : t("Play the flood day", "বন্যার দিন চালান")}</Button>}
        {!done && count > 0 && <Button variant="outline" className="min-h-11" onClick={restart}><RotateCcw />{t("Restart", "শুরু থেকে")}</Button>}
        {!done && !kiosk && <Button variant="ghost" className="min-h-11" onClick={() => { setPlaying(false); setApproved(APPROVALS); setCount(TOTAL); }}><SkipForward />{t("Skip to the score", "ফলাফলে যান")}</Button>}
        {!kiosk && <div role="group" aria-label={t("Speed", "গতি")} className="flex rounded-md border">{SPEEDS.map((x) => <button key={x} type="button" aria-pressed={speed === x} onClick={() => setSpeed(x)} className={cn("min-h-11 min-w-11 px-2 text-sm font-medium first:rounded-l-md last:rounded-r-md", speed === x ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{x}x</button>)}</div>}
        <span className="ml-auto flex items-center gap-2 text-sm tabular-nums"><SimulatedPill />{count}/{TOTAL}</span>
      </div>
      <p role="status" className={cn("flex items-center gap-2 border-b px-4 py-2 text-sm font-medium", online ? "bg-accent text-accent-foreground" : "bg-amber-100 text-amber-950")}>
        {online ? <Wifi aria-hidden className="size-4 shrink-0" /> : <WifiOff aria-hidden className="size-4 shrink-0" />}
        {online ? t("Online. Records sync as they are saved.", "অনলাইন। রেকর্ড সঙ্গে সঙ্গে সিঙ্ক হয়।") : t("No signal. Rules run on the phone and records wait in the outbox.", "সিগন্যাল নেই। নিয়ম ফোনে চলে, রেকর্ড জমা থাকে।")}
      </p>
      <div className="grid min-w-0 lg:grid-cols-2">
        <div className="min-w-0 border-b p-3 sm:p-4 lg:border-r lg:border-b-0">
          <div className={cn("mx-auto", kiosk ? "max-w-2xl" : "max-w-xl")}><Mesh event={event} bn={bn} /></div>
          {waiting?.approve && (
            <div className="pop-in mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950">
              <p className="font-semibold">{t("Approval needed", "অনুমোদন দরকার")}</p>
              <p className="text-sm">{t(waiting.decision, waiting.decisionBn)}</p>
              <Button className="mt-2 min-h-11" onClick={() => approve(waiting.n)}><Check />{t(waiting.approve.label, waiting.approve.labelBn)}</Button>
              <p className="mt-1 text-xs">{playing ? t("The demo approves by itself after about 3 seconds.", "ডেমো প্রায় ৩ সেকেন্ড পরে নিজে অনুমোদন দেয়।") : t("Paused.", "থামানো আছে।")}</p>
            </div>
          )}
        </div>
        <ol role="log" aria-live="polite" aria-label={t("Live events", "চলমান ঘটনা")} tabIndex={0} className={cn("min-w-0 overflow-y-auto", kiosk ? "h-[32rem]" : "h-[26rem] lg:h-[30rem]")}>
          {count === 0 && <li className="p-4 text-sm text-muted-foreground">{t("Press play. A flash flood hits Derai, the network drops, and the agents hand work to each other.", "চালু করুন। দিরাইয়ে বন্যা আসে, নেটওয়ার্ক চলে যায়, আর এজেন্টরা একে অন্যকে কাজ দেয়।")}</li>}
          {SCENARIO.slice(0, count).reverse().map((e) => <FeedRow key={e.n} e={e} />)}
        </ol>
      </div>
      <div className={cn("border-t p-4", done && "bg-accent")}>
        <p className="mb-2 flex flex-wrap items-center gap-2 font-semibold">{done ? t("Final scoreboard", "চূড়ান্ত ফলাফল") : t("Scoreboard", "ফলাফল")}<Pill tone="amber">{t("Simulation", "সিমুলেশন")}</Pill></p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">{board.map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted-foreground">{k}</dt><dd className="text-3xl font-bold tabular-nums">{v}</dd></div>)}</dl>
        <p className="mt-2 text-xs text-muted-foreground">{t("Scripted day on synthetic demo data. These are not field results.", "কৃত্রিম ডেমো তথ্যে সাজানো দিন। এগুলো মাঠের ফলাফল নয়।")}</p>
      </div>
    </section>
  );
}
