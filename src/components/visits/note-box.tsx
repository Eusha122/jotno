"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, Mic, Save, Square } from "lucide-react";
import { toast } from "sonner";
import { AgentCard, Panel, Pill, RiskBadge } from "@/components/shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AgentProblem, EmergencyLinks, TriageResultView } from "@/components/triage/result-view";
import { scribeFallback } from "@/ai/fallbacks/scribe";
import { DEMO_CHW, SALMA_ID, SAMPLE_NOTES, members } from "@/data/seed";
import { callAgent, type ClientResult } from "@/lib/agent-client";
import { DEMO_NOW } from "@/lib/clock";
import { useCan, useStore, useT } from "@/lib/store";
import type { Visit } from "@/types";
import type { AgentName, AgentResult, ScribeOutput, TriageOutput } from "@/types/agents";
import { isUnderFive, memberOf, namesOf, pregOf } from "./people";
import { PersonSelect } from "./person-select";
import { NEEDS_CONFIRM, ScribeFields, type Draft } from "./scribe-fields";
import { useSpeech } from "./use-speech";

const kid = (f: (m: (typeof members)[number]) => boolean) => members.find((m) => isUnderFive(m) && f(m))?.id ?? SALMA_ID;
/** Which demo person each sample note is about. */
const SAMPLE_PERSON = [SALMA_ID, kid((m) => m.ageMonths === 7), kid((m) => m.ageMonths > 12), kid((m) => m.muacMm === 112), kid((m) => m.ageMonths === 4), SALMA_ID];
export const personForNote = (note: string) => { const i = SAMPLE_NOTES.indexOf(note.trim()); return i < 0 ? null : SAMPLE_PERSON[i]; };
/** Starts the stopwatch once, on the first word. */
const stamp = (ref: { current: number }, restart = false) => { if (restart || !ref.current) ref.current = Date.now(); };
/** A reading such as 1680/112 always needs a check, even when the model silently corrects it. */
function guardTypos(o: ScribeOutput, note: string): Draft {
  const local = scribeFallback({ note }), typo = local.needsConfirm.includes("bp") || local.warnings.some((w) => w.startsWith("Blood pressure"));
  if (!typo) return o;
  return { ...o, fields: o.fields.map((f) => (/^(bp|blood_?pressure)$/i.test(f.key) ? { ...f, confidence: Math.min(f.confidence, 0.45) } : f)), warnings: [...new Set([...local.warnings, ...o.warnings])] };
}
type Problem = Extract<ClientResult<AgentName>, { ok: false }>;

export function NoteBox({ initialNote, memberId, onMember }: { initialNote: string; memberId: string; onMember: (id: string) => void }) {
  const t = useT(), online = useStore((s) => s.online), voiceOn = useStore((s) => s.flags.voice_input), saveVisit = useStore((s) => s.saveVisit), decideRun = useStore((s) => s.decideRun), canWrite = useCan("visits.write");
  const [note, setNote] = useState(initialNote), [voice, setVoice] = useState(false), [busy, setBusy] = useState<"" | "scribe" | "triage">(""), [problem, setProblem] = useState<Problem | null>(null);
  const [scribe, setScribe] = useState<AgentResult<ScribeOutput> | null>(null), [draft, setDraft] = useState<Draft | null>(null), [confirmed, setConfirmed] = useState<string[]>([]);
  const [triage, setTriage] = useState<AgentResult<TriageOutput> | null>(null), [saved, setSaved] = useState<Visit | null>(null);
  const started = useRef(0), turn = useRef(0), triageFor = useRef("");
  const begin = () => stamp(started);
  const clear = () => { turn.current++; setScribe(null); setDraft(null); setTriage(null); setConfirmed([]); setProblem(null); setBusy(""); };
  const heard = useCallback((text: string) => { stamp(started); setVoice(true); setNote((n) => (n ? `${n} ${text}` : text)); }, []);
  const speech = useSpeech(heard);
  const member = memberOf(memberId);

  const runTriage = async (d: Draft, forMember = memberId) => {
    const m = memberOf(forMember), preg = pregOf(forMember), my = ++turn.current;
    triageFor.current = forMember; setBusy("triage"); setTriage(null);
    const r = await callAgent("triage", { ageMonths: m?.ageMonths ?? null, pregnant: !!preg, gestWeeks: preg?.gestWeeks ?? null, postpartum: false, symptoms: d.symptoms, vitals: d.vitals, note }, { knownNames: namesOf(m) });
    if (my !== turn.current) return;
    setBusy("");
    if (r.ok) setTriage(r.result); else setProblem(r);
  };
  // Another person was chosen (here or on the route): the old triage no longer applies.
  useEffect(() => {
    if (draft && triageFor.current !== memberId) void runTriage(draft, memberId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberId, draft]);
  const submit = async () => {
    if (!note.trim()) return;
    begin(); speech.stop(); clear(); setSaved(null);
    const my = ++turn.current;
    setBusy("scribe");
    const r = await callAgent("scribe", { note, memberId }, { knownNames: namesOf(member) });
    if (my !== turn.current) return;
    if (!r.ok) { setBusy(""); setProblem(r); return; }
    const checked = guardTypos(r.result.output, note);
    setScribe(r.result); setDraft(checked);
    await runTriage(checked);
  };
  const waiting = draft?.fields.filter((f) => f.confidence < NEEDS_CONFIRM && !confirmed.includes(f.key)).length ?? 0;
  const wrongPerson = scribe && member && scribe.output.visitType === "child" && !isUnderFive(member);

  const save = () => {
    if (!draft || !triage || !member || waiting) return;
    const type = pregOf(member.id) ? "anc" as const : isUnderFive(member) ? "child" as const : draft.visitType;
    const v = saveVisit({
      householdId: member.householdId, memberId: member.id, chwId: DEMO_CHW, date: DEMO_NOW, type, note: note.trim(), symptoms: draft.symptoms, vitals: draft.vitals,
      level: triage.output.level, score: triage.output.score, source: voice ? "voice" : "text", durationSec: Math.max(1, Math.round((Date.now() - started.current) / 1000)),
    });
    if (scribe) {
      const changed = draft.fields.filter((f) => f.key !== "patient" && scribe.output.fields.find((o) => o.key === f.key)?.value !== f.value);
      if (changed.length) decideRun(scribe.run.id, "edited", `Health worker corrected ${changed.map((f) => `${f.label} to ${f.value}`).join(", ")}`.slice(0, 200)); else decideRun(scribe.run.id, "approved");
    }
    decideRun(triage.run.id, "approved");
    setSaved(v); clear(); setNote(""); setVoice(false); started.current = 0;
    toast.success(online ? t("Visit saved and synced.", "ভিজিট সেভ ও সিঙ্ক হয়েছে।") : t("Visit saved on this phone. It will sync when the signal returns.", "ভিজিট এই ফোনে সেভ হয়েছে। সিগন্যাল এলে সিঙ্ক হবে।"));
  };
  const PROBLEM = {
    unsupported: t("This browser has no Bangla voice input. Type the note, or use Chrome on Android.", "এই ব্রাউজারে বাংলা ভয়েস নেই। লিখে দিন, অথবা অ্যান্ড্রয়েডে ক্রোম ব্যবহার করুন।"),
    denied: t("The microphone is blocked. Allow it in the browser settings, or type the note.", "মাইক্রোফোন বন্ধ আছে। ব্রাউজারে অনুমতি দিন, অথবা লিখুন।"),
    network: t("Voice needs a signal in this browser. Type the note: everything else works offline.", "এই ব্রাউজারে ভয়েসের জন্য সিগন্যাল লাগে। লিখে দিন, বাকি সব অফলাইনে চলে।"),
    other: t("The microphone stopped. Try again or type the note.", "মাইক্রোফোন থেমে গেছে। আবার চেষ্টা করুন অথবা লিখুন।"),
  };

  return (
    <Panel id="note" title={t("Record a visit", "ভিজিট লিখুন")} desc={t("Speak or type as you normally talk. Target: under 60 s from note to saved visit.", "স্বাভাবিকভাবে বলুন বা লিখুন। লক্ষ্য: ৬০ সেকেন্ডের কম।")}>
      <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <PersonSelect label={t("Who is this visit for?", "কার ভিজিট?")} value={memberId} onChange={onMember} />
        <div className="min-w-0">
          <label htmlFor="visit-note" className="mb-1 block text-sm font-medium">{t("Note in Bangla, Banglish or English", "নোট: বাংলা, বাংলিশ বা ইংরেজি")}</label>
          <Textarea id="visit-note" rows={3} maxLength={2000} value={note} className="text-base" placeholder={SAMPLE_NOTES[0]} onChange={(e) => { begin(); setNote(e.target.value); if (draft || problem) clear(); }} />
          {speech.listening && <p aria-live="polite" className="mt-1 text-sm text-muted-foreground">{t("Listening", "শুনছি")}: {speech.interim || "..."}</p>}
          {speech.problem && <p role="alert" className="mt-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-950">{PROBLEM[speech.problem]}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {voiceOn && <Button variant={speech.listening ? "destructive" : "outline"} className="min-h-12 px-4" aria-pressed={speech.listening} onClick={() => { if (speech.listening) speech.stop(); else { begin(); speech.start(); } }}>{speech.listening ? <Square /> : <Mic />}{speech.listening ? t("Stop", "থামুন") : t("Speak Bangla", "বাংলায় বলুন")}</Button>}
            <Button className="min-h-12 flex-1 px-4 sm:flex-none" disabled={!note.trim() || !!busy} onClick={() => void submit()}>{busy && <LoaderCircle className="animate-spin" />}{busy === "scribe" ? t("Reading the note", "নোট পড়ছি") : busy === "triage" ? t("Checking danger signs", "বিপদচিহ্ন দেখছি") : t("Fill the form", "ফর্ম পূরণ করুন")}</Button>
          </div>
          <div className="mt-3"><p className="text-xs text-muted-foreground">{t("Try a sample note", "নমুনা নোট দিয়ে দেখুন")}</p>
            <div className="mt-1 flex flex-wrap gap-2">{SAMPLE_NOTES.map((s, i) => <button key={s} type="button" className="min-h-10 max-w-full rounded-full border bg-card px-3 py-1.5 text-left text-sm hover:bg-muted" onClick={() => { stamp(started, true); clear(); setSaved(null); setVoice(false); setNote(s); onMember(SAMPLE_PERSON[i]); }}>{s}</button>)}</div></div>
        </div>
      </div>

      <div className="mt-4 space-y-4" aria-live="polite">
        <AgentProblem result={problem} />
        {wrongPerson && <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{t("This note sounds like a child, but the chosen person is not a child. Check who the visit is for.", "নোটটি শিশুর মনে হচ্ছে, কিন্তু বাছাই করা ব্যক্তি শিশু নন। কার ভিজিট দেখে নিন।")}</p>}
        {(scribe || triage) && (
          <div className="grid items-start gap-4 xl:grid-cols-2">
            {scribe && draft && <AgentCard title={t("Visit form", "ভিজিট ফর্ম")} run={scribe.run} output={scribe.output}>
              <p className="text-sm text-muted-foreground">{t(scribe.output.summaryEn, scribe.output.summaryBn)}</p>
              <ScribeFields draft={draft} confirmed={confirmed} onConfirm={(k) => setConfirmed((c) => [...c, k])} onCorrect={(next, k) => { setDraft(next); setConfirmed((c) => [...new Set([...c, k])]); void runTriage(next); }} />
            </AgentCard>}
            {triage ? <AgentCard title={t("Triage", "ট্রায়াজ")} run={triage.run} output={triage.output}><TriageResultView output={triage.output} /></AgentCard> : busy === "triage" && <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">{t("Checking danger signs", "বিপদচিহ্ন দেখছি")}...</p>}
          </div>
        )}
        {draft && (
          <div className="flex flex-wrap items-center gap-3">
            <Button className="min-h-12 w-full px-6 text-base sm:w-auto" disabled={!triage || waiting > 0 || !canWrite} onClick={save}><Save />{t("Save visit", "ভিজিট সেভ করুন")}</Button>
            <p className="text-sm text-muted-foreground">{!canWrite ? t("Your role can look but not save visits.", "আপনার ভূমিকায় দেখা যায়, সেভ করা যায় না।") : waiting ? t(`${waiting} field(s) need your check before saving.`, `সেভ করার আগে ${waiting}টি ঘর যাচাই করুন।`) : online ? t("Saves and syncs now.", "এখনই সেভ ও সিঙ্ক হবে।") : t("Saves on this phone.", "এই ফোনে সেভ হবে।")}</p>
          </div>
        )}
        {saved && (
          <div role="status" className="space-y-3 rounded-lg border border-teal-300 bg-accent p-4 text-accent-foreground">
            <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{t("Visit saved", "ভিজিট সেভ হয়েছে")}</p><RiskBadge level={saved.level} score={saved.score} /><Pill tone={saved.status === "synced" ? "teal" : "amber"}>{saved.status === "synced" ? t("Synced", "সিঙ্ক হয়েছে") : t("Saved on phone, waiting for signal", "ফোনে সেভ, সিগন্যালের অপেক্ষায়")}</Pill></div>
            <p className="text-sm">{t(`Time taken: ${saved.durationSec} s. Target: under 60 s.`, `সময় লেগেছে: ${saved.durationSec} সেকেন্ড। লক্ষ্য: ৬০ সেকেন্ডের কম।`)}</p>
            {saved.level === "red" && <><EmergencyLinks /><p className="text-sm">{t("The automation rule alerts the supervisor and prepares a referral draft if none is open.", "নিয়ম অনুযায়ী সুপারভাইজারকে জানানো হয় এবং খোলা রেফারেল না থাকলে খসড়া তৈরি হয়।")}</p></>}
            <div className="flex flex-wrap gap-2">{saved.level !== "green" && <Link href="/app/referrals" className={buttonVariants({ className: "min-h-11 px-4" })}>{t("Open referrals", "রেফারেল দেখুন")}</Link>}{saved.status !== "synced" && <Link href="/app/sync" className={buttonVariants({ variant: "outline", className: "min-h-11 px-4" })}>{t("See the outbox", "আউটবক্স দেখুন")}</Link>}</div>
          </div>
        )}
      </div>
    </Panel>
  );
}
