"use client";
import { useMemo, useState } from "react";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, Panel, Pill, Timeline, Why, type Column } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { houseOf, memberOf, pregOf, usePersonName } from "@/components/visits/people";
import { PersonSelect } from "@/components/visits/person-select";
import { SALMA_ID } from "@/data/seed";
import { PNC } from "@/lib/clinical/schedule";
import { addDays, fmtDate } from "@/lib/clock";
import { useCan, useStore, useT } from "@/lib/store";
import type { CareItem } from "@/types/agents";
import { CARE_PEOPLE, careFor, careRows, givenDate, type CareRow } from "./care-data";
import { MuacChart } from "./muac-chart";

const TONE = { done: "teal", due: "amber", overdue: "red", upcoming: "muted", rescheduled: "amber" } as const;
const DOT = { done: "green", due: "yellow", overdue: "red", upcoming: "muted", rescheduled: "yellow" } as const;

export function CareClient({ member: start }: { member: string }) {
  const t = useT(), nameOf = usePersonName(), careDone = useStore((s) => s.careDone), planItems = useStore((s) => s.planItems), mark = useStore((s) => s.markCareDone), emit = useStore((s) => s.emit), canWrite = useCan("visits.write");
  const [memberId, setMemberId] = useState(CARE_PEOPLE.some((m) => m.id === start) ? start : SALMA_ID), [filter, setFilter] = useState<"overdue" | "due">("overdue"), [kind, setKind] = useState<"all" | "anc" | "epi">("all");
  const m = memberOf(memberId)!, preg = pregOf(memberId), plan = useMemo(() => careFor(m, careDone[m.id]), [m, careDone]);
  const all = useMemo(() => careRows(careDone), [careDone]);
  const rows = useMemo(() => all.filter((r) => r.item.status === filter && (kind === "all" || r.kind === kind)), [all, filter, kind]);
  const onRoute = useMemo(() => new Set(planItems.map((p) => p.memberId)), [planItems]);
  const word = (s: CareItem["status"]) => ({ done: t("Done", "হয়েছে"), due: t("Due now", "এখন দিতে হবে"), overdue: t("Overdue", "বাকি পড়েছে"), upcoming: t("Later", "পরে"), rescheduled: t("New date", "নতুন তারিখ") })[s];

  const give = (id: string, code: string, label: string) => {
    mark(id, code, true);
    toast.success(`${label}: ${t("marked as done", "হয়েছে বলে লেখা হলো")}`, { action: { label: t("Undo", "ফেরান"), onClick: () => mark(id, code, false) } });
  };
  const addToRoute = (r: CareRow) => {
    const runs = emit("dose.overdue", { memberId: r.member.id, code: r.item.code, daysOverdue: r.item.daysOverdue });
    if (useStore.getState().planItems.some((p) => p.memberId === r.member.id)) toast.success(t("Added to today's route.", "আজকের পথে যোগ হয়েছে।"));
    else toast.error(runs.length ? runs[0].detail : t("The route rule is switched off in Automations.", "অটোমেশনে এই নিয়ম বন্ধ আছে।"));
  };

  const columns: Column<CareRow>[] = [
    { key: "person", label: t("Person", "ব্যক্তি"), value: (r) => nameOf(r.member), render: (r) => <button type="button" className="min-h-11 text-left font-medium text-primary underline underline-offset-2" onClick={() => { setMemberId(r.member.id); document.getElementById("person")?.scrollIntoView({ block: "start" }); }}>{nameOf(r.member)}</button> },
    { key: "village", label: t("Village", "গ্রাম"), value: (r) => t(houseOf(r.member.householdId)?.village ?? "", houseOf(r.member.householdId)?.villageBn ?? "") },
    { key: "item", label: t("What is due", "কী বাকি"), value: (r) => t(r.item.label, r.item.labelBn), className: "min-w-44" },
    { key: "due", label: t("Due date", "তারিখ"), value: (r) => r.item.dueDate, render: (r) => fmtDate(r.item.dueDate), className: "whitespace-nowrap" },
    { key: "late", label: t("Days late", "কত দিন দেরি"), value: (r) => r.item.daysOverdue, className: "tabular-nums" },
    { key: "act", label: t("Action", "কাজ"), value: (r) => (onRoute.has(r.member.id) ? t("On route", "পথে আছে") : ""), render: (r) => (
      <div className="flex gap-2"><Button variant="outline" className="min-h-11" disabled={!canWrite} onClick={() => give(r.member.id, r.item.code, r.item.code)}><Check />{t("Done", "হয়েছে")}</Button>
        {r.item.status === "overdue" && (onRoute.has(r.member.id) ? <span className="self-center"><Pill tone="teal">{t("On route", "পথে আছে")}</Pill></span> : <Button variant="outline" className="min-h-11" disabled={!canWrite} onClick={() => addToRoute(r)}><Plus />{t("Add to route", "পথে যোগ")}</Button>)}</div>) },
  ];
  const tab = (on: boolean, label: string, go: () => void) => <Button key={label} variant={on ? "default" : "outline"} aria-pressed={on} className="min-h-11" onClick={go}>{label}</Button>;

  return (
    <div className="space-y-5">
      <div id="person" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-2">
        <Panel id="timeline" title={preg ? t("Pregnancy care (ANC and PNC)", "গর্ভকালীন ও প্রসবোত্তর সেবা") : t("Vaccine calendar (EPI)", "টিকার ক্যালেন্ডার (ইপিআই)")} desc={t(plan.summaryEn, plan.summaryBn)}>
          <div className="space-y-4">
            <PersonSelect label={t("Choose a pregnant woman or a child under five", "গর্ভবতী মা বা পাঁচ বছরের কম শিশু বাছাই করুন")} people={CARE_PEOPLE} value={memberId} onChange={setMemberId} />
            {preg && <p className="text-sm">{t(`${preg.gestWeeks} weeks today. Due date ${fmtDate(preg.edd)}.`, `আজ ${preg.gestWeeks} সপ্তাহ। প্রসবের তারিখ ${fmtDate(preg.edd)}।`)}</p>}
            {plan.items.length > 0 && <Timeline items={plan.items.map((i) => ({
              id: i.code, tone: DOT[i.status], title: <span className="inline-flex flex-wrap items-center gap-2">{t(i.label, i.labelBn)}<Pill tone={TONE[i.status]}>{word(i.status)}</Pill></span>,
              meta: i.status === "done" && givenDate(m.id, i.code) ? `${t("Given", "দেওয়া")} ${fmtDate(givenDate(m.id, i.code)!)}` : `${t("Due", "তারিখ")} ${fmtDate(i.dueDate)}`,
              body: (i.status === "due" || i.status === "overdue") && <div className="space-y-2">{i.daysOverdue > 0 && <p>{t(`${i.daysOverdue} days late.`, `${i.daysOverdue} দিন দেরি।`)} {i.note}</p>}<Button variant="outline" className="min-h-11" disabled={!canWrite} onClick={() => give(m.id, i.code, t(i.label, i.labelBn))}><Check />{preg ? t("Mark contact done", "সেবা হয়েছে") : t("Mark dose given", "টিকা দেওয়া হয়েছে")}</Button></div>,
            }))} />}
            {preg && <div><h3 className="mb-2 text-sm font-semibold">{t("After birth, counted from the due date", "প্রসবের পরে, সম্ভাব্য তারিখ থেকে গোনা")}</h3><ul className="space-y-1 text-sm">{PNC.map((p) => <li key={p.code} className="flex flex-wrap justify-between gap-x-3"><span>{t(p.label, p.labelBn)}</span><span className="text-muted-foreground">{t("about", "প্রায়")} {fmtDate(addDays(preg.edd, p.day))}</span></li>)}</ul></div>}
            <Why confidence={plan.confidence} reasons={plan.reasons} sources={plan.sources} defaultOpen={!plan.items.length} />
          </div>
        </Panel>
        {preg ? (
          <Panel id="next" title={t("What to do next", "এরপর কী করবেন")}>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              <li>{t("Combine overdue contacts in one visit. Measure blood pressure every time.", "বাকি সেবা এক ভিজিটে মিলিয়ে দিন। প্রতিবার রক্তচাপ মাপুন।")}</li>
              <li>{t("Ask about headache, blurred vision, bleeding and the baby's movement.", "মাথাব্যথা, ঝাপসা দেখা, রক্তপাত ও বাচ্চার নড়াচড়া জিজ্ঞাসা করুন।")}</li>
              <li>{t("Agree on a birth plan: facility, transport, money and who stays with the children.", "প্রসব পরিকল্পনা করুন: হাসপাতাল, যানবাহন, টাকা ও শিশুদের দেখবে কে।")}</li>
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">{t("Demo schedule. Check it against current national guidance before real use.", "ডেমো সূচি। ব্যবহারের আগে জাতীয় নির্দেশিকার সঙ্গে মিলিয়ে নিন।")}</p>
          </Panel>
        ) : <MuacChart member={m} />}
      </div>
      <Panel id="due" title={t("Due and overdue, all people", "সবার বাকি ও আসন্ন সেবা")} desc={t("From the same date rules. Overdue means more than 7 days late.", "একই নিয়মে হিসাব। ৭ দিনের বেশি দেরি হলে বাকি ধরা হয়।")}>
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label={t("Filter", "ফিল্টার")}>
          {tab(filter === "overdue", `${t("Overdue", "বাকি পড়েছে")} (${all.filter((r) => r.item.status === "overdue").length})`, () => setFilter("overdue"))}
          {tab(filter === "due", `${t("Due now", "এখন দিতে হবে")} (${all.filter((r) => r.item.status === "due").length})`, () => setFilter("due"))}
          <label className="flex items-center gap-2 text-sm">{t("Show", "দেখান")}<select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="h-11 rounded-md border bg-card px-3"><option value="all">{t("Everyone", "সবাই")}</option><option value="anc">{t("Pregnant women", "গর্ভবতী মা")}</option><option value="epi">{t("Children", "শিশু")}</option></select></label>
        </div>
        <DataTable key={`${filter}-${kind}`} rows={rows} columns={columns} rowKey={(r) => r.id} csvName={`jotno-${filter}.csv`} caption={t("Due and overdue care", "বাকি ও আসন্ন সেবা")} pageSize={8} empty={rows.length ? undefined : t("Nothing here. Good work.", "কিছু বাকি নেই। দারুণ।")} />
      </Panel>
    </div>
  );
}
