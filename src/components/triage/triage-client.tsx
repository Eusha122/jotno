"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AgentCard, EmptyState, Panel, Pill, RiskBadge, Why } from "@/components/shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { houseOf, isUnderFive, memberOf, namesOf, pregOf, usePersonName } from "@/components/visits/people";
import { PersonSelect } from "@/components/visits/person-select";
import { SALMA_ID, members } from "@/data/seed";
import { callAgent, type ClientResult } from "@/lib/agent-client";
import { maxLevel, runTriageRules } from "@/lib/clinical/triage";
import { fmtDateTime } from "@/lib/clock";
import { useCan, useStore, useT } from "@/lib/store";
import { VitalsSchema, type Symptom } from "@/types";
import type { AgentResult, TriageInput, TriageOutput } from "@/types/agents";
import { AgentProblem, TriageResultView } from "./result-view";
import { EMPTY_FORM, TriageForm, type TriageFormState } from "./triage-form";

const kid = (f: (m: (typeof members)[number]) => boolean) => members.find((m) => isUnderFive(m) && f(m))?.id ?? SALMA_ID;
const PRESETS: { id: string; en: string; bn: string; memberId: string; form: Partial<TriageFormState>; symptoms: Symptom[] }[] = [
  { id: "salma", en: "Salma, 34 weeks, BP 168/112", bn: "সালমা, ৩৪ সপ্তাহ, প্রেশার ১৬৮/১১২", memberId: SALMA_ID, form: { systolic: "168", diastolic: "112" }, symptoms: ["severe_headache", "blurred_vision"] },
  { id: "baby", en: "Baby, 7 months, fever, 56 breaths", bn: "শিশু, ৭ মাস, জ্বর, শ্বাস ৫৬", memberId: kid((m) => m.ageMonths === 7), form: { tempC: "38.4", respRate: "56" }, symptoms: ["fever"] },
  { id: "muac", en: "Child, MUAC 112 mm", bn: "শিশু, MUAC ১১২ মিমি", memberId: kid((m) => m.muacMm === 112), form: { muacMm: "112" }, symptoms: ["poor_appetite"] },
  { id: "healthy", en: "Healthy child", bn: "সুস্থ শিশু", memberId: kid((m) => m.ageMonths >= 24 && (m.muacMm ?? 0) > 130), form: { tempC: "36.7", respRate: "28", muacMm: "142" }, symptoms: [] },
];
const personForm = (id: string): Partial<TriageFormState> => { const m = memberOf(id), p = pregOf(id); return { age: m ? String(m.ageMonths < 60 ? m.ageMonths : Math.floor(m.ageMonths / 12)) : "", ageUnit: m && m.ageMonths >= 60 ? "years" : "months", pregnant: !!p, postpartum: false, weeks: p ? String(p.gestWeeks) : "" }; };
const presetForm = (id: string): TriageFormState => { const p = PRESETS.find((x) => x.id === id)!; return { ...EMPTY_FORM, ...personForm(p.memberId), ...p.form, symptoms: p.symptoms }; };
const num = (s: string) => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Number(s));

/** Vitals outside the possible range are left out of the rules and named on screen. */
function toInput(f: TriageFormState): { input: TriageInput; bad: string[] } {
  const raw = { systolic: num(f.systolic), diastolic: num(f.diastolic), tempC: num(f.tempC), respRate: num(f.respRate), muacMm: num(f.muacMm) };
  const r = VitalsSchema.safeParse(raw), bad = r.success ? [] : [...new Set(r.error.issues.map((i) => String(i.path[0])))];
  const vitals = Object.fromEntries(Object.entries(raw).filter(([k]) => !bad.includes(k)));
  const age = num(f.age);
  return { bad, input: { ageMonths: age === null || age < 0 ? null : Math.round(f.ageUnit === "years" ? age * 12 : age), pregnant: f.pregnant, gestWeeks: f.pregnant ? num(f.weeks) : null, postpartum: f.postpartum, symptoms: f.symptoms, vitals } };
}

export function TriageClient({ initialCase }: { initialCase: string }) {
  const t = useT(), nameOf = usePersonName(), visits = useStore((s) => s.visits), referrals = useStore((s) => s.referrals), createReferral = useStore((s) => s.createReferral), canRefer = useCan("referrals.write");
  const first = PRESETS.find((p) => p.id === initialCase);
  const [memberId, setMemberId] = useState(first?.memberId ?? SALMA_ID), [form, setForm] = useState<TriageFormState>(() => (first ? presetForm(first.id) : { ...EMPTY_FORM, ...personForm(SALMA_ID) }));
  const [note, setNote] = useState(""), [busy, setBusy] = useState(false), [ai, setAi] = useState<{ key: string; r: AgentResult<TriageOutput> } | null>(null), [problem, setProblem] = useState<Extract<ClientResult<"triage">, { ok: false }> | null>(null);

  const { input, bad } = useMemo(() => toInput(form), [form]);
  const rules = useMemo(() => runTriageRules(input), [input]);
  const key = JSON.stringify(input), second = ai?.key === key ? ai.r : null;
  // The AI may raise the level, never lower it.
  const raised = second && second.output.level !== rules.level && maxLevel(second.output.level, rules.level) === second.output.level ? second.output : null;
  const final = raised ? { ...raised, dangerSigns: [...new Set([...rules.dangerSigns, ...raised.dangerSigns])], aiRaised: true } : rules;
  const open = referrals.find((r) => r.memberId === memberId && !["closed", "refused"].includes(r.status));
  const recent = useMemo(() => visits.filter((v) => v.level !== "green").sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6), [visits]);

  const choose = (id: string) => { setMemberId(id); setForm({ ...EMPTY_FORM, ...personForm(id) }); setAi(null); };
  const ask = async () => {
    setBusy(true); setProblem(null);
    const r = await callAgent("triage", { ...input, note: note.trim() || undefined }, { knownNames: namesOf(memberOf(memberId)) });
    setBusy(false);
    if (r.ok) setAi({ key, r: r.result }); else setProblem(r);
  };
  const draft = () => {
    if (final.level === "green") return;
    const boat = houseOf(memberOf(memberId)?.householdId)?.access === "boat";
    createReferral({ memberId, facilityId: "f-uhc", level: final.level, score: final.score, reason: final.dangerSigns[0] ?? final.reasons[0]?.split(" · ")[0] ?? "Needs review", transport: boat ? "boat" : "van" });
    toast.success(t("Referral draft created. Check it before you send it.", "রেফারেল খসড়া তৈরি হয়েছে। পাঠানোর আগে দেখে নিন।"));
  };

  return (
    <div className="space-y-5">
      <div><p className="mb-1 text-sm text-muted-foreground">{t("Try a case", "একটি কেস দিয়ে দেখুন")}</p>
        <div className="flex flex-wrap gap-2">{PRESETS.map((p) => <Button key={p.id} variant="outline" className="min-h-11 whitespace-normal" onClick={() => { setMemberId(p.memberId); setForm(presetForm(p.id)); setAi(null); setProblem(null); }}>{t(p.en, p.bn)}</Button>)}</div></div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel id="signs" title={t("Signs and vitals", "লক্ষণ ও মাপ")}>
          <div className="space-y-5"><PersonSelect label={t("Who is this for?", "কার জন্য?")} value={memberId} onChange={choose} /><TriageForm form={form} bad={bad} onChange={(p) => setForm((f) => ({ ...f, ...p }))} /></div>
        </Panel>
        <div className="space-y-5 lg:sticky lg:top-20">
          <Panel id="result" title={t("Result", "ফল")} action={<Pill tone="teal">{t("Rules on this phone, no signal needed", "নিয়ম এই ফোনেই চলে, সিগন্যাল লাগে না")}</Pill>}>
            <div className="space-y-4"><div aria-live="polite"><TriageResultView output={final} /></div>
              <Why key={rules.level} defaultOpen confidence={final.confidence} reasons={raised ? [...raised.reasons, ...rules.reasons.filter((r) => !raised.reasons.includes(r))] : rules.reasons} sources={final.sources} />
              {final.level !== "green" && (open ? <div className="flex flex-wrap items-center gap-2 text-sm"><span>{t("An open referral exists for this person.", "এই ব্যক্তির একটি খোলা রেফারেল আছে।")}</span><Link href="/app/referrals" className={buttonVariants({ className: "min-h-11 px-4" })}>{t("Open referrals", "রেফারেল দেখুন")}</Link></div>
                : <Button className="min-h-12 w-full" disabled={!canRefer} onClick={draft}>{canRefer ? t("Create referral draft", "রেফারেল খসড়া তৈরি করুন") : t("Your role cannot create referrals", "আপনার ভূমিকায় রেফারেল করা যায় না")}</Button>)}
            </div>
          </Panel>
          <Panel id="second-look" title={t("Ask AI for a second look", "এআই দিয়ে আরেকবার দেখুন")} desc={t("AI may raise the level. It can never lower it.", "এআই মাত্রা বাড়াতে পারে, কখনো কমাতে পারে না।")}>
            <label htmlFor="ai-note" className="mb-1 block text-sm font-medium">{t("Anything else you saw or heard", "আর কিছু দেখেছেন বা শুনেছেন")}</label>
            <Textarea id="ai-note" rows={2} maxLength={1500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("Example: she cannot stand up", "যেমন: উনি দাঁড়াতে পারছেন না")} />
            <Button variant="outline" className="mt-2 min-h-11" disabled={busy} onClick={() => void ask()}>{busy ? <LoaderCircle className="animate-spin" /> : <Sparkles />}{t("Ask AI", "এআইকে জিজ্ঞাসা করুন")}</Button>
            <div className="mt-3 space-y-3 empty:hidden"><AgentProblem result={problem} />
              {second && <AgentCard key={second.run.id} title={t("Second look", "দ্বিতীয় মতামত")} run={second.run} output={second.output}><p className="flex flex-wrap items-center gap-2 text-sm"><RiskBadge level={second.output.level} score={second.output.score} />{raised ? t("AI raised the level. The result above now uses it.", "এআই মাত্রা বাড়িয়েছে। ওপরের ফলে তা যোগ হয়েছে।") : t("No change. The rule result stands.", "বদল নেই। নিয়মের ফলই থাকছে।")}</p></AgentCard>}
              {ai && !second && <p className="text-sm text-muted-foreground">{t("You changed the signs. Ask again for a new opinion.", "লক্ষণ বদলেছেন। নতুন মতামতের জন্য আবার জিজ্ঞাসা করুন।")}</p>}</div>
          </Panel>
        </div>
      </div>
      <section aria-labelledby="recent-h"><h2 id="recent-h" className="mb-2 text-base font-semibold">{t("Recent red and yellow visits", "সাম্প্রতিক লাল ও হলুদ ভিজিট")}</h2>
        {recent.length ? <ul className="divide-y rounded-lg border bg-card">{recent.map((v) => <li key={v.id}><Link href={`/app/visits?member=${v.memberId}`} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 hover:bg-muted"><RiskBadge level={v.level} score={v.score} /><span className="font-medium">{nameOf(memberOf(v.memberId))}</span><span className="text-sm text-muted-foreground">{t(houseOf(v.householdId)?.village ?? "", houseOf(v.householdId)?.villageBn ?? "")}</span><span className="text-sm text-muted-foreground tabular-nums sm:ml-auto">{fmtDateTime(v.date)}</span></Link></li>)}</ul>
          : <EmptyState title={t("No red or yellow visits", "লাল বা হলুদ ভিজিট নেই")} />}</section>
    </div>
  );
}
