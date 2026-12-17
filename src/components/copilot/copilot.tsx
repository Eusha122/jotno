"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, Mic, MicOff, Send, ShieldAlert, X } from "lucide-react";
import { Pill, Why } from "@/components/shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { callAgent } from "@/lib/agent-client";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { AgentRun, CopilotOutput, GuardianOutput } from "@/types/agents";

interface Turn { id: number; role: "user" | "assistant"; text: string; out?: CopilotOutput; run?: AgentRun; guardian?: GuardianOutput; auditId?: string }
/* Minimal Web Speech API types: TypeScript does not ship them. */
interface Recognition { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null; start: () => void; stop: () => void }
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const CHIPS: [string, string][] = [
  ["What should I do first today?", "আজ আগে কী করব?"], ["Show red cases", "লাল কেস দেখাও"], ["Which vaccines are overdue?", "কোন টিকা বাকি?"],
  ["How much ORS is left?", "ওরস্যালাইন কত দিনের আছে?"], ["When is breathing too fast for a 7 month old?", "৭ মাসের শিশুর দ্রুত শ্বাস কত?"], ["babu 7 mash, jor, nishash minute e 56 bar", "বাবু ৭ মাস, জ্বর, নিশ্বাস মিনিটে ৫৬ বার"],
];
const KEEP = 8;
/** Turns older than the last 8 are folded into one line of earlier questions. */
const summarise = (old: Turn[]) => (old.length ? `Earlier questions: ${old.filter((x) => x.role === "user").map((x) => x.text.slice(0, 80)).join(" | ")}`.slice(-600) : undefined);

export function Copilot() {
  const t = useT(), lang = useStore((s) => s.lang), online = useStore((s) => s.online), voice = useStore((s) => s.flags.voice_input);
  const [open, setOpen] = useState(false), [turns, setTurns] = useState<Turn[]>([]), [text, setText] = useState(""), [busy, setBusy] = useState(false), [hearing, setHearing] = useState(false), [note, setNote] = useState("");
  const input = useRef<HTMLTextAreaElement>(null), opener = useRef<HTMLButtonElement>(null), end = useRef<HTMLDivElement>(null), rec = useRef<Recognition | null>(null), nextId = useRef(1), was = useRef(false);

  useEffect(() => {
    if (open) input.current?.focus(); else { rec.current?.stop(); if (was.current) opener.current?.focus(); }
    was.current = open;
  }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [turns, busy]);

  async function ask(raw: string) {
    const message = raw.trim();
    if (!message || busy) return;
    const before = turns, old = before.slice(0, -KEEP), recent = before.slice(-KEEP);
    setTurns([...before, { id: nextId.current++, role: "user", text: message }]); setText(""); setNote(""); setBusy(true);
    const add = (x: Omit<Turn, "id" | "role">) => { const id = nextId.current++; setTurns((a) => [...a, { id, role: "assistant", ...x }]); };
    try {
      const r = await callAgent("copilot", { message, history: recent.filter((x) => !x.guardian).map((x) => ({ role: x.role, text: x.text.slice(0, 600) })), summary: summarise(old), lang });
      if (r.ok) add({ text: r.result.output.reply, out: r.result.output, run: r.result.run });
      else if (r.blocked) add({ text: lang === "bn" ? r.guardian.safeReplyBn : r.guardian.safeReplyEn, guardian: r.guardian, auditId: r.auditId });
      else add({ text: r.error });
    } catch { add({ text: t("Something went wrong. Try again.", "সমস্যা হয়েছে। আবার চেষ্টা করুন।") }); }
    finally { setBusy(false); }
  }

  function listen() {
    if (hearing) { rec.current?.stop(); return; }
    const w = window as SpeechWindow, Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { setNote(t("This browser has no voice input. Please type.", "এই ব্রাউজারে কণ্ঠ ইনপুট নেই। লিখুন।")); return; }
    const x = new Ctor(); rec.current = x; x.lang = lang === "bn" ? "bn-BD" : "en-US"; x.interimResults = true;
    x.onresult = (e) => setText(Array.from(e.results).map((a) => a[0].transcript).join(" "));
    x.onerror = (e) => setNote(e.error === "not-allowed" ? t("The microphone is blocked. Allow it, or type.", "মাইক্রোফোন বন্ধ। অনুমতি দিন, অথবা লিখুন।") : t("I could not hear that. Try again or type.", "শোনা যায়নি। আবার বলুন বা লিখুন।"));
    x.onend = () => { setHearing(false); input.current?.focus(); };
    try { x.start(); setHearing(true); setNote(""); } catch { setNote(t("Voice input did not start. Please type.", "কণ্ঠ ইনপুট চালু হয়নি। লিখুন।")); }
  }

  return (
    <div className="no-print">
      {!open && <Button ref={opener} onClick={() => setOpen(true)} className="fixed right-4 bottom-20 z-40 h-12 rounded-full px-4 shadow-lg lg:bottom-6"><MessageCircle />{t("Ask Copilot", "সহকারী")}</Button>}
      {open && (
        <div role="dialog" aria-label={t("Jotno Copilot", "যত্ন সহকারী")} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} className="pop-in fixed inset-x-2 top-16 bottom-20 z-50 flex flex-col overflow-hidden rounded-xl border bg-card shadow-xl sm:left-auto sm:right-4 sm:w-[26rem] lg:top-auto lg:bottom-6 lg:h-[min(42rem,85vh)]">
          <header className="flex items-center gap-2 border-b px-4 py-2">
            <h2 className="font-semibold">{t("Copilot", "সহকারী")}</h2>{!online && <Pill tone="amber">{t("Offline rules", "অফলাইন নিয়ম")}</Pill>}
            <Button variant="ghost" className="ml-auto size-11" aria-label={t("Close Copilot", "বন্ধ করুন")} onClick={() => setOpen(false)}><X /></Button>
          </header>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" role="log" aria-live="polite" tabIndex={0} aria-label={t("Conversation", "কথোপকথন")}>
            {!turns.length && <p className="text-sm text-muted-foreground">{t("Ask about your day, a patient note, care dates, referrals, stock or a protocol.", "দিনের কাজ, রোগীর নোট, সেবার তারিখ, রেফারেল, মজুদ বা প্রোটোকল নিয়ে জিজ্ঞেস করুন।")}</p>}
            {turns.map((m) => m.role === "user" ? <p key={m.id} className="ml-auto w-fit max-w-[85%] rounded-lg bg-primary px-3 py-2 break-words text-primary-foreground">{m.text}</p> : (
              <div key={m.id} className={cn("min-w-0 space-y-2", m.guardian && "rounded-lg border border-rose-300 bg-rose-50 p-3 text-rose-950")}>
                {m.guardian && <p className="flex flex-wrap items-center gap-2 font-semibold"><ShieldAlert aria-hidden className="size-5 text-triage-red" />{t("Blocked by Guardian", "গার্ডিয়ান আটকে দিয়েছে")} <span className="text-sm font-normal tabular-nums">{t("risk", "ঝুঁকি")} {m.guardian.riskScore}</span></p>}
                <p className="break-words whitespace-pre-line">{m.text}</p>
                {m.out && m.out.plan.length > 0 && <ol className="list-decimal space-y-1 pl-5 text-sm">{m.out.plan.map((p, i) => <li key={i}>{p}</li>)}</ol>}
                {m.out && m.out.actions.length > 0 && <div className="flex flex-wrap gap-2">{m.out.actions.map((a) => <Link key={a.href + a.label} href={a.href} onClick={() => { if (window.innerWidth < 1024) setOpen(false); }} className={buttonVariants({ variant: "outline", className: "min-h-11" })}>{a.label}</Link>)}</div>}
                {m.out?.citations.map((c) => <blockquote key={c.chunkId} className="rounded-md bg-muted px-3 py-2 text-sm"><p>{c.quote}</p><cite className="text-xs text-muted-foreground not-italic">{c.title} [{c.chunkId}]</cite></blockquote>)}
                {m.out && m.out.toolCalls.length > 0 && <ul className="space-y-0.5 text-xs text-muted-foreground" aria-label={t("Agents used", "ব্যবহৃত এজেন্ট")}>{m.out.toolCalls.map((c, i) => <li key={i}><span className="font-medium text-foreground">{c.agent}</span>: {c.summary}</li>)}</ul>}
                {m.out && <Why confidence={m.out.confidence} reasons={m.out.reasons} sources={m.out.sources} />}
                {m.guardian && <div className="text-foreground"><Why confidence={m.guardian.confidence} reasons={m.guardian.reasons} sources={m.guardian.sources} defaultOpen /></div>}
                {m.auditId && <p className="font-mono text-xs break-all">{t("Audit entry", "অডিট রেকর্ড")} {m.auditId}</p>}
                {m.run && <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{m.run.fallback && <Pill tone="amber" title={m.run.fallbackReason ?? undefined}>Fallback</Pill>}{m.run.model} · {m.run.latencyMs} ms</p>}
              </div>
            ))}
            {busy && <p className="text-sm text-muted-foreground" role="status">{t("Thinking...", "ভাবছি...")}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void ask(text); }} className="min-w-0 space-y-2 border-t p-3">
            {turns.length < 2 && <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t("Suggestions", "পরামর্শ")}>{CHIPS.map(([en, bn]) => <Button key={en} type="button" variant="outline" className="min-h-11 shrink-0" disabled={busy} onClick={() => void ask(t(en, bn))}>{t(en, bn)}</Button>)}</div>}
            <div className="flex items-end gap-2">
              <textarea ref={input} value={text} rows={1} maxLength={2000} aria-label={t("Message", "বার্তা")} placeholder={hearing ? t("Listening", "শুনছি") : t("Type or speak", "লিখুন বা বলুন")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text); } }} className="max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-md border border-input bg-card px-3 py-2 text-base" />
              {voice && <Button type="button" variant={hearing ? "destructive" : "outline"} className="size-11 shrink-0" aria-pressed={hearing} aria-label={hearing ? t("Stop listening", "শোনা থামান") : t("Speak", "বলুন")} onClick={listen}>{hearing ? <MicOff /> : <Mic />}</Button>}
              <Button type="submit" className="size-11 shrink-0" disabled={busy || !text.trim()} aria-label={t("Send", "পাঠান")}><Send /></Button>
            </div>
            {note && <p role="alert" className="text-sm font-medium text-triage-red">{note}</p>}
            <p className="text-xs text-muted-foreground">{t("AI assistant. It supports decisions and does not diagnose. Emergency:", "এআই সহকারী। সিদ্ধান্তে সাহায্য করে, রোগ নির্ণয় করে না। জরুরি:")} <a href="tel:999" className="font-medium underline">999</a> · <a href="tel:16263" className="font-medium underline">16263</a></p>
          </form>
        </div>
      )}
    </div>
  );
}
