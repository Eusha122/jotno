"use client";
import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFmt } from "@/components/dashboard/ui";
import { EmptyState, Pill } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { members } from "@/data/seed";
import { containsPii, viewName } from "@/lib/mask";
import { useCan, useStore, useT } from "@/lib/store";
import type { MemoryFact } from "@/types";

type Scope = MemoryFact["scope"];
const field = "w-full rounded-md border bg-card px-3";
const BANDS: { key: string; min: number; max: number }[] = [{ key: "90-100%", min: 0.9, max: 1.01 }, { key: "75-89%", min: 0.75, max: 0.9 }, { key: "0-74%", min: 0, max: 0.75 }];

export function MemoryView() {
  const t = useT(), { n, dateTime } = useFmt(), role = useStore((s) => s.role), facts = useStore((s) => s.memoryFacts), runs = useStore((s) => s.runs), deleteFact = useStore((s) => s.deleteFact), orgWrite = useCan("automations.write");
  const [edit, setEdit] = useState<{ scope: Scope; fact?: MemoryFact } | null>(null);
  const canEdit = (s: Scope) => role !== "auditor" && (s !== "org" || orgWrite);
  // Person facts carry names, so they follow the same masking rule as the register.
  const safe = (text: string) => members.filter((m) => text.includes(m.name)).slice(0, 3).reduce((x, m) => x.replaceAll(m.name, viewName(m.name, role, m.confidential)), text);

  function remove(f: MemoryFact) {
    const at = facts.findIndex((x) => x.id === f.id);
    deleteFact(f.id);
    toast(t("Fact deleted. The copilot will not use it.", "তথ্য মোছা হয়েছে। কোপাইলট আর ব্যবহার করবে না।"), { duration: 8000, action: { label: t("Undo", "ফিরিয়ে নিন"), onClick: () => {
      const s = useStore.getState(); if (s.memoryFacts.some((x) => x.id === f.id)) return;
      s.patch({ memoryFacts: [...s.memoryFacts.slice(0, at), f, ...s.memoryFacts.slice(at)] }); s.log("memory.restored", "memory", f.id);
    } } });
  }
  const List = ({ scope, title, body }: { scope: Scope; title: string; body: string }) => {
    const rows = facts.filter((f) => f.scope === scope);
    return (
      <section id={scope} className="scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-2"><div className="min-w-0 max-w-prose"><h2 className="text-lg font-semibold">{title}</h2><p className="text-sm text-muted-foreground">{body}</p></div>{canEdit(scope) && <Button variant="outline" className="min-h-11" onClick={() => setEdit({ scope })}><Plus />{t("Add fact", "তথ্য যোগ")}</Button>}</div>
        {rows.length ? <ul className="mt-3 divide-y border-y">{rows.map((f) => (
          <li key={f.id} className="flex items-start gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-medium">{safe(f.subject)}</p><p className="break-words">{safe(f.fact)}</p><p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground"><Pill tone={f.confidence >= 0.75 ? "teal" : "amber"}>{n(Math.round(f.confidence * 100))}% {t("sure", "নিশ্চিত")}</Pill><span>{t("Source", "উৎস")}: {safe(f.source)}</span><span>{dateTime(f.at)}</span></p></div>
            {canEdit(scope) && <div className="flex shrink-0"><Button variant="ghost" className="size-11" aria-label={`${t("Edit", "সম্পাদনা")}: ${safe(f.subject)}`} onClick={() => setEdit({ scope, fact: f })}><Pencil /></Button><Button variant="ghost" className="size-11" aria-label={`${t("Delete", "মুছুন")}: ${safe(f.subject)}`} onClick={() => remove(f)}><Trash2 /></Button></div>}</li>
        ))}</ul> : <div className="mt-3"><EmptyState title={t("Nothing remembered here", "এখানে কিছু মনে রাখা নেই")} body={t("Add a fact, or correct an AI draft and the lesson is kept here.", "একটি তথ্য যোগ করুন, অথবা এআই খসড়া ঠিক করলে শিক্ষাটি এখানে থাকবে।")} /></div>}
      </section>
    );
  };

  const decided = runs.filter((r) => ["approved", "edited", "rejected"].includes(r.decision));
  const bands = BANDS.map((b) => { const x = decided.filter((r) => r.confidence >= b.min && r.confidence < b.max), c = (d: string) => x.filter((r) => r.decision === d).length; return { ...b, total: x.length, approved: c("approved"), edited: c("edited"), rejected: c("rejected"), rate: x.length ? Math.round((c("approved") / x.length) * 100) : null }; });
  const corrected = runs.filter((r) => r.decision === "edited" || r.decision === "rejected");

  return (
    <div className="space-y-10">
      <section id="thread" className="scroll-mt-20 max-w-prose">
        <h2 className="text-lg font-semibold">{t("This conversation", "এই কথোপকথন")}</h2>
        <p className="mt-1">{t("The copilot reads your last few messages and a short summary of older ones. This short-term memory covers one conversation and is never saved as a fact unless you add it below.", "কোপাইলট আপনার শেষ কয়েকটি বার্তা ও পুরোনোগুলোর ছোট সারাংশ পড়ে। এটি শুধু একটি কথোপকথনের স্মৃতি; আপনি নিচে যোগ না করলে তথ্য হিসেবে রাখা হয় না।")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("Names and phone numbers are replaced with tokens before any model call.", "মডেলে পাঠানোর আগে নাম ও ফোন নম্বর টোকেনে বদলে যায়।")}</p>
      </section>

      {List({ scope: "entity", title: t("People and homes", "মানুষ ও পরিবার"), body: t("Facts that help with the next visit. Delete anything a family asks you to forget.", "পরের ভিজিটে কাজে লাগে এমন তথ্য। পরিবার চাইলে যেকোনো তথ্য মুছুন।") })}
      {List({ scope: "org", title: t("Organisation", "সংস্থা"), body: canEdit("org") ? t("Policies and preferences that every agent follows.", "সব এজেন্ট যে নীতি ও পছন্দ মানে।") : t("Policies that every agent follows. A supervisor can change them.", "সব এজেন্ট যে নীতি মানে। সুপারভাইজার বদলাতে পারেন।") })}
      {List({ scope: "episodic", title: t("Lessons from past decisions", "আগের সিদ্ধান্তের শিক্ষা"), body: t("When you edit an AI draft, your wording becomes an example for next time.", "এআই খসড়া সম্পাদনা করলে আপনার লেখা পরেরবারের উদাহরণ হয়।") })}

      <section id="calibration" className="scroll-mt-20">
        <h2 className="text-lg font-semibold">{t("Can you trust the confidence number?", "নিশ্চয়তার সংখ্যা কতটা ভরসার?")}</h2>
        <p className="max-w-prose text-sm text-muted-foreground">{t("People's decisions test the agents. If drafts in a band are approved unchanged less often than the band promises, ask for a check there.", "মানুষের সিদ্ধান্ত দিয়ে এজেন্ট যাচাই হয়। কোনো ধাপে খসড়া প্রতিশ্রুতির চেয়ে কম অনুমোদিত হলে সেখানে যাচাই চান।")}</p>
        <div className="mt-3 overflow-x-auto rounded-lg border"><table className="w-full text-sm"><caption className="sr-only">{t("Decisions by confidence band", "নিশ্চয়তার ধাপ অনুযায়ী সিদ্ধান্ত")}</caption>
          <thead className="bg-muted text-left"><tr>{[t("Agent confidence", "এজেন্টের নিশ্চয়তা"), t("Decided", "সিদ্ধান্ত"), t("Approved as is", "হুবহু অনুমোদিত"), t("Edited", "সম্পাদিত"), t("Rejected", "বাতিল"), t("What it means", "অর্থ")].map((h) => <th key={h} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody>{bands.map((b) => <tr key={b.key} className="border-t"><th scope="row" className="px-3 py-2.5 text-left font-medium whitespace-nowrap">{n(b.key)}</th><td className="px-3 tabular-nums">{n(b.total)}</td><td className="px-3 tabular-nums">{b.rate === null ? "-" : `${n(b.approved)} (${n(b.rate)}%)`}</td><td className="px-3 tabular-nums">{n(b.edited)}</td><td className="px-3 tabular-nums">{n(b.rejected)}</td>
            <td className="min-w-44 px-3 py-2">{b.rate === null ? t("No decisions yet", "এখনো সিদ্ধান্ত নেই") : b.min < 0.75 ? t("Always confirm (limit 75%)", "সব সময় নিশ্চিত করুন (সীমা ৭৫%)") : b.rate < b.min * 100 ? t("Overconfident: check these", "অতি আত্মবিশ্বাসী: যাচাই করুন") : t("Matches people's decisions", "মানুষের সিদ্ধান্তের সঙ্গে মেলে")}</td></tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-muted-foreground">{t("Includes synthetic seed runs. Small numbers: read as a hint, not proof.", "কৃত্রিম সিড রান সহ। সংখ্যা কম: ইঙ্গিত হিসেবে দেখুন, প্রমাণ নয়।")}</p>

        <h3 className="mt-5 font-semibold">{t("Drafts people changed or rejected", "যে খসড়া মানুষ বদলেছে বা বাতিল করেছে")}</h3>
        {corrected.length ? <ul className="mt-2 divide-y border-y">{corrected.slice(0, 8).map((r) => <li key={r.id} className="py-2.5"><div className="flex flex-wrap items-center gap-2"><span className="font-medium capitalize">{r.agent}</span><Pill tone={r.decision === "edited" ? "amber" : "red"}>{r.decision === "edited" ? t("Edited", "সম্পাদিত") : t("Rejected", "বাতিল")}</Pill><span className="text-xs text-muted-foreground">{t("confidence", "নিশ্চয়তা")} {n(Math.round(r.confidence * 100))}% · {dateTime(r.at)}{r.origin === "seed" && ` · ${t("synthetic", "কৃত্রিম")}`}</span></div><p className="mt-1 line-clamp-2 text-sm break-words">{r.output}</p></li>)}</ul>
          : <p className="mt-1 text-sm text-muted-foreground">{t("No changes yet.", "এখনো কোনো পরিবর্তন নেই।")}</p>}
      </section>

      <Dialog open={!!edit} onOpenChange={(o) => { if (!o) setEdit(null); }}><DialogContent>{edit && <FactForm key={edit.fact?.id ?? edit.scope} {...edit} onDone={() => setEdit(null)} />}</DialogContent></Dialog>
    </div>
  );
}

function FactForm({ scope, fact, onDone }: { scope: Scope; fact?: MemoryFact; onDone: () => void }) {
  const t = useT(), { n } = useFmt(), upsertFact = useStore((s) => s.upsertFact);
  const [subject, setSubject] = useState(fact?.subject ?? ""), [text, setText] = useState(fact?.fact ?? ""), [source, setSource] = useState(fact?.source ?? ""), [conf, setConf] = useState(Math.round((fact?.confidence ?? 0.8) * 100)), [err, setErr] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!subject.trim() || text.trim().length < 4 || !source.trim()) return setErr(t("Fill in who or what, the fact and its source.", "কার বা কীসের, তথ্য ও উৎস পূরণ করুন।"));
    if (containsPii(`${subject} ${text} ${source}`)) return setErr(t("Remove the phone number or email. Contact details stay in the register.", "ফোন নম্বর বা ইমেইল সরান। যোগাযোগের তথ্য রেজিস্টারে থাকে।"));
    upsertFact({ id: fact?.id, scope, subject: subject.trim(), fact: text.trim(), source: source.trim(), confidence: conf / 100 });
    toast.success(t("Saved to memory.", "স্মৃতিতে সংরক্ষিত।")); onDone();
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <DialogHeader><DialogTitle>{fact ? t("Edit fact", "তথ্য সম্পাদনা") : t("Add fact", "তথ্য যোগ")}</DialogTitle><DialogDescription>{t("Agents may use this. Write only what is needed for care.", "এজেন্ট এটি ব্যবহার করতে পারে। সেবার জন্য যা দরকার শুধু তা লিখুন।")}</DialogDescription></DialogHeader>
      <label className="block space-y-1 text-sm font-medium"><span>{t("About who or what", "কার বা কীসের সম্পর্কে")}</span><input className={`${field} h-11`} maxLength={80} value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <label className="block space-y-1 text-sm font-medium"><span>{t("Fact", "তথ্য")}</span><textarea className={`${field} py-2`} rows={3} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <label className="block space-y-1 text-sm font-medium"><span>{t("Source", "উৎস")}</span><input className={`${field} h-11`} maxLength={80} placeholder={t("For example: visit note", "যেমন: ভিজিট নোট")} value={source} onChange={(e) => setSource(e.target.value)} /></label>
      <label className="block space-y-1 text-sm font-medium"><span>{t("How sure are you?", "কতটা নিশ্চিত?")} {n(conf)}%</span><input type="range" min={10} max={100} step={5} value={conf} onChange={(e) => setConf(Number(e.target.value))} className="h-11 w-full accent-primary" /></label>
      <p role="alert" className="text-sm font-medium text-rose-800">{err}</p>
      <Button type="submit" className="min-h-11 w-full">{t("Save", "সংরক্ষণ")}</Button>
    </form>
  );
}
