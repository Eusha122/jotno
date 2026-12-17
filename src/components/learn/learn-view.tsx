"use client";
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useFmt } from "@/components/dashboard/ui";
import { AgentCard, EmptyState } from "@/components/shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { KB, searchLocal } from "@/data/kb";
import { callAgent, type ClientResult } from "@/lib/agent-client";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { KbChunk } from "@/types";

const SAMPLES: { q: string; lang: "en" | "bn" }[] = [
  { q: "প্রেশার কত হলে সঙ্গে সঙ্গে হাসপাতালে পাঠাব?", lang: "bn" }, { q: "What counts as fast breathing in a child?", lang: "en" },
  { q: "শিশুর একটি টিকা বাদ পড়লে কী করব?", lang: "bn" }, { q: "What should I do if the family refuses referral?", lang: "en" }, { q: "MUAC 112 mm: what does it mean?", lang: "en" },
];
const DOCS = [...new Set(KB.map((c) => c.docId))].map((id) => ({ id, chunks: KB.filter((c) => c.docId === id) }));
const focusRing = "scroll-mt-20";

export function LearnView() {
  const t = useT(), lang = useStore((s) => s.lang);
  const [q, setQ] = useState(""), [asked, setAsked] = useState(""), [busy, setBusy] = useState(false), [res, setRes] = useState<ClientResult<"copilot"> | null>(null), [hits, setHits] = useState<{ chunk: KbChunk; score: number }[]>([]);
  async function ask(text: string, l: "en" | "bn" = lang) {
    const message = text.trim(); if (!message || busy) return;
    setQ(message); setAsked(message); setHits(searchLocal(message)); setRes(null); setBusy(true);
    setRes(await callAgent("copilot", { message, history: [], lang: l })); setBusy(false);
  }
  return (
    <div className="space-y-10">
      <section id="ask" className={focusRing}>
        <form className="max-w-3xl" onSubmit={(e) => { e.preventDefault(); void ask(q, /[\u0980-\u09FF]/.test(q) ? "bn" : lang); }}>
          <label htmlFor="learn-q" className="mb-1 block font-semibold">{t("Ask the protocol", "প্রোটোকলকে জিজ্ঞাসা করুন")}</label>
          <div className="flex flex-col gap-2 sm:flex-row"><input id="learn-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder={t("For example: when is blood pressure an emergency?", "যেমন: রক্তচাপ কখন জরুরি?")} className="h-12 min-w-0 flex-1 rounded-md border bg-card px-3" /><Button type="submit" className="h-12 px-5" disabled={busy || !q.trim()}><Search />{busy ? t("Looking...", "খোঁজা হচ্ছে...") : t("Ask", "জিজ্ঞাসা")}</Button></div>
          <p className="mt-1 text-sm text-muted-foreground">{t("Do not type patient names. Answers support your decision; they do not replace a clinician.", "রোগীর নাম লিখবেন না। উত্তর আপনার সিদ্ধান্তে সাহায্য করে, চিকিৎসকের বিকল্প নয়।")}</p>
        </form>
        <div className="mt-3 flex flex-wrap gap-2" aria-label={t("Sample questions", "নমুনা প্রশ্ন")} role="group">{SAMPLES.map((s) => <Button key={s.q} variant="outline" lang={s.lang} disabled={busy} className="h-auto min-h-11 max-w-full py-2 text-left whitespace-normal" onClick={() => void ask(s.q, s.lang)}>{s.q}</Button>)}</div>

        {asked && <div className="mt-5 grid items-start gap-6 lg:grid-cols-[3fr_2fr]" aria-live="polite">
          <div className="min-w-0">
            {busy && <p role="status" className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">{t("Reading the protocol notes...", "প্রোটোকল পড়া হচ্ছে...")}</p>}
            {res?.ok && <AgentCard key={res.result.run.id} title={asked} run={res.result.run} output={res.result.output}>
              <p className="whitespace-pre-wrap">{res.result.output.reply}</p>
              {res.result.output.citations.length > 0 && <p className="text-sm">{t("Cited", "উৎস")}: {res.result.output.citations.map((c, i) => <span key={c.chunkId + i}>{i > 0 && ", "}<a href={`#${c.chunkId}`} className="font-medium text-primary underline underline-offset-4">{c.title} ({c.chunkId})</a></span>)}</p>}
              {res.result.output.actions.some((a) => /^\/[a-z]/.test(a.href)) && <div className="flex flex-wrap gap-2">{res.result.output.actions.filter((a) => /^\/[a-z]/.test(a.href)).slice(0, 3).map((a) => <Link key={a.href + a.label} href={a.href} className={buttonVariants({ variant: "outline", className: "min-h-11" })}>{a.label}</Link>)}</div>}
            </AgentCard>}
            {res && !res.ok && (res.blocked ? <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-rose-950"><p className="font-semibold">{t("Guardian blocked this question", "গার্ডিয়ান এই প্রশ্ন আটকেছে")}</p><p className="mt-1">{t(res.guardian.safeReplyEn, res.guardian.safeReplyBn)}</p><ul className="mt-2 list-disc pl-5 text-sm">{res.guardian.reasons.map((r) => <li key={r}>{r}</li>)}</ul></div>
              : <p role="alert" className="rounded-lg border bg-card p-4">{res.error}</p>)}
          </div>
          <div id="evidence" className="min-w-0">
            <h3 className="font-semibold">{t("Protocol notes found", "পাওয়া প্রোটোকল")}</h3>
            {hits.length ? <ul className="mt-1 divide-y border-y">{hits.map(({ chunk }) => <li key={chunk.id} className="py-3"><Chunk c={chunk} /></li>)}</ul> : <p className="mt-1 text-sm text-muted-foreground">{t("No note matches. Do not guess: ask your supervisor, or call 16263.", "কোনো নোট মেলেনি। অনুমান করবেন না: সুপারভাইজারকে জিজ্ঞাসা করুন বা ১৬২৬৩ নম্বরে কল করুন।")} <a href="tel:16263" className="font-medium text-primary underline">16263</a></p>}
          </div>
        </div>}
      </section>

      <Quiz />

      <section id="library" className={focusRing}>
        <h2 className="text-lg font-semibold">{t("All protocol notes", "সব প্রোটোকল নোট")}</h2>
        <p className="max-w-prose text-sm text-muted-foreground">{t("Short paraphrased notes for the demo. Check the named source before real use.", "ডেমোর জন্য সংক্ষিপ্ত নোট। বাস্তব ব্যবহারের আগে মূল উৎস দেখুন।")}</p>
        <div className="mt-3 divide-y border-y">{DOCS.map((d, i) => (
          <details key={d.id} open={i === 0} className="group"><summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 py-2 font-medium">{d.chunks[0].docTitle}<span className="text-sm font-normal text-muted-foreground">{d.chunks[0].source}</span></summary>
            <ul className="space-y-4 pb-4 sm:pl-4">{d.chunks.map((c) => <li key={c.id} id={c.id} className={focusRing}><Chunk c={c} /></li>)}</ul></details>
        ))}</div>
      </section>
    </div>
  );
}

function Chunk({ c }: { c: KbChunk }) {
  return <div className="space-y-1 text-sm"><p className="font-medium">{c.heading}</p><p lang="bn">{c.textBn}</p><p lang="en">{c.text}</p><p className="text-xs text-muted-foreground">{c.id} · {c.source}</p></div>;
}

type Bi = [string, string];
const QUIZ: { q: Bi; options: Bi[]; right: number; why: Bi; kb: string }[] = [
  { q: ["A pregnant woman's blood pressure is 168/112. What do you do?", "গর্ভবতী মায়ের রক্তচাপ ১৬৮/১১২। কী করবেন?"], options: [["Check again next week", "পরের সপ্তাহে আবার মাপব"], ["Refer now", "এখনই পাঠাব"], ["Advise rest at home", "বাড়িতে বিশ্রামের পরামর্শ"]], right: 1, why: ["160/110 or more is an emergency.", "১৬০/১১০ বা বেশি হলে জরুরি।"], kb: "kb-02" },
  { q: ["A 7-month-old takes 56 breaths a minute while calm. Is that fast?", "৭ মাসের শিশু শান্ত অবস্থায় মিনিটে ৫৬ বার শ্বাস নেয়। এটি কি দ্রুত?"], options: [["Yes, 50 or more is fast at this age", "হ্যাঁ, এই বয়সে ৫০ বা বেশি হলে দ্রুত"], ["No, fast starts at 60", "না, ৬০ থেকে দ্রুত"]], right: 0, why: ["From 2 to 11 months, 50 or more is fast. The limit of 60 is for babies under 2 months.", "২ থেকে ১১ মাসে ৫০ বা বেশি দ্রুত। ৬০ সীমা ২ মাসের কম বয়সীদের জন্য।"], kb: "kb-05" },
  { q: ["A 2-year-old has a MUAC of 112 mm. What does it point to?", "২ বছরের শিশুর MUAC ১১২ মিমি। এটি কীসের লক্ষণ?"], options: [["Normal growth", "স্বাভাবিক বৃদ্ধি"], ["Moderate: follow up weekly", "মাঝারি: প্রতি সপ্তাহে দেখা"], ["Severe acute malnutrition: refer", "মারাত্মক অপুষ্টি: পাঠাতে হবে"]], right: 2, why: ["Under 115 mm is a sign of severe acute malnutrition.", "১১৫ মিমির কম মারাত্মক অপুষ্টির লক্ষণ।"], kb: "kb-07" },
  { q: ["A child missed the 14-week vaccine. What next?", "শিশুর ১৪ সপ্তাহের টিকা বাদ পড়েছে। এরপর কী?"], options: [["Start the series again", "সিরিজ নতুন করে শুরু"], ["Give the missed dose at the next session", "পরের সেশনে বাদ পড়া ডোজ দিন"], ["Skip it", "বাদ দিন"]], right: 1, why: ["Never restart. Keep at least 4 weeks between doses of the same vaccine.", "নতুন করে শুরু নয়। একই টিকার দুই ডোজের মাঝে অন্তত ৪ সপ্তাহ রাখুন।"], kb: "kb-09" },
  { q: ["A red pregnancy case: the clinic is 2 km away without emergency obstetric care, the hospital is 9 km away with it. Where?", "লাল গর্ভবতী কেস: ২ কিমি দূরে ক্লিনিকে জরুরি প্রসূতি সেবা নেই, ৯ কিমি দূরে হাসপাতালে আছে। কোথায় পাঠাবেন?"], options: [["The hospital", "হাসপাতালে"], ["The nearer clinic", "কাছের ক্লিনিকে"]], right: 0, why: ["Choose emergency obstetric care and a free bed, even when a clinic is nearer.", "ক্লিনিক কাছে হলেও জরুরি প্রসূতি সেবা ও খালি বেড আছে এমন জায়গা বেছে নিন।"], kb: "kb-10" },
];

function Quiz() {
  const t = useT(), { n } = useFmt(), [picked, setPicked] = useState<Record<number, number>>({});
  const done = Object.keys(picked).length, review = QUIZ.filter((x, i) => picked[i] !== undefined && picked[i] !== x.right);
  return (
    <section id="quiz" className={focusRing}>
      <div className="flex flex-wrap items-baseline justify-between gap-2"><div><h2 className="text-lg font-semibold">{t("Check yourself: 5 questions", "নিজেকে যাচাই: ৫টি প্রশ্ন")}</h2><p className="text-sm text-muted-foreground">{t("Private to this screen. Nobody sees your answers.", "শুধু এই স্ক্রিনে। কেউ আপনার উত্তর দেখে না।")}</p></div><span className="text-sm text-muted-foreground tabular-nums">{n(done)}/{n(QUIZ.length)} {t("answered", "উত্তর দেওয়া")}</span></div>
      <ol className="mt-3 space-y-5">{QUIZ.map((x, i) => {
        const p = picked[i], answered = p !== undefined, chunk = KB.find((c) => c.id === x.kb);
        return (
          <li key={x.kb}><fieldset><legend className="font-medium">{n(i + 1)}. {t(...x.q)}</legend>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">{x.options.map((o, k) => <Button key={k} variant="outline" aria-pressed={p === k} disabled={answered} onClick={() => setPicked((s) => ({ ...s, [i]: k }))} className={cn("h-auto min-h-11 justify-start px-4 py-2 text-left whitespace-normal", answered && k === x.right && "border-primary bg-accent font-semibold disabled:opacity-100", answered && k === p && k !== x.right && "border-amber-400 bg-amber-50 disabled:opacity-100")}>{t(...o)}{answered && k === x.right && ` (${t("right answer", "সঠিক উত্তর")})`}{answered && k === p && k !== x.right && ` (${t("your choice", "আপনার উত্তর")})`}</Button>)}</div>
            <p role="status" className="mt-2 text-sm">{answered && <>{t(...x.why)} <a href={`#${x.kb}`} className="font-medium text-primary underline underline-offset-4">{chunk?.docTitle}, {chunk?.heading} ({x.kb})</a></>}</p>
          </fieldset></li>);
      })}</ol>
      {done === QUIZ.length ? <div className="mt-4"><EmptyState title={t("All five done", "পাঁচটিই শেষ")} body={review.length ? `${t("Worth another read", "আরেকবার পড়তে পারেন")}: ${review.map((x) => KB.find((c) => c.id === x.kb)?.heading).join(", ")}.` : t("Your answers match the protocol notes.", "আপনার উত্তর প্রোটোকলের সঙ্গে মেলে।")} action={<Button variant="outline" className="min-h-11" onClick={() => setPicked({})}>{t("Start again", "আবার শুরু")}</Button>} /></div> : null}
    </section>
  );
}
