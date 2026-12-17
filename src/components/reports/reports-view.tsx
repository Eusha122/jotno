"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import { reporterFallback } from "@/ai/fallbacks/operations";
import { countByLevel, inLastDays, isoWeek, reporterInput, villageOf, villagesBn, visitDay } from "@/components/dashboard/metrics";
import { LevelBars, useFmt } from "@/components/dashboard/ui";
import { AgentCard, Panel, Pill, downloadFile, toCsv } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { VILLAGES } from "@/data/seed";
import { callAgent } from "@/lib/agent-client";
import { DEMO_TODAY, addDays } from "@/lib/clock";
import { useStore, useT } from "@/lib/store";
import type { Visit } from "@/types";
import type { AgentResult, ReporterOutput } from "@/types/agents";

interface Brief { date: string; titleEn: string; bodyEn: string; bodyBn: string; generatedBy: string }

/** Long format like a DHIS2 data value import: one row per element, week, org unit and category. */
export function dhis2Rows(visits: Visit[]) {
  const sums = new Map<string, number>(), add = (el: string, v: Visit, cat: string) => { const k = [el, isoWeek(visitDay(v.date)), `DEMO_${villageOf(v.householdId).toUpperCase()}`, cat].join("|"); sums.set(k, (sums.get(k) ?? 0) + 1); };
  for (const v of visits) {
    add("JOTNO_VISITS", v, `TYPE_${v.type.toUpperCase()}`); add("JOTNO_TRIAGE", v, `LEVEL_${v.level.toUpperCase()}`);
    if (v.symptoms.includes("diarrhoea")) add("JOTNO_DIARRHOEA", v, "default");
  }
  return [["dataElement", "period", "orgUnit", "categoryOptionCombo", "value"], ...[...sums].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, n]) => [...k.split("|"), n])];
}

export function ReportsView() {
  const t = useT(), { n, date } = useFmt(), visits = useStore((s) => s.visits), log = useStore((s) => s.log), dhis2 = useStore((s) => s.flags.dhis2_export), briefOn = useStore((s) => s.flags.daily_brief);
  const [res, setRes] = useState<AgentResult<ReporterOutput> | null>(null), [busy, setBusy] = useState(false), [edited, setEdited] = useState<string | null>(null), [state, setState] = useState<"draft" | "approved" | "rejected">("draft");
  const facts = useMemo(() => reporterFallback(reporterInput(visits)), [visits]), week = useMemo(() => visits.filter((v) => inLastDays(v, 7)), [visits]);
  const out = res?.output ?? facts, bn = (v: string) => VILLAGES.find((x) => x.name === v)?.bn ?? v;
  const byVillage = countByLevel(week, VILLAGES.map((v) => ({ key: v.name, label: t(v.name, v.bn) })), (v) => villageOf(v.householdId), (v) => v.level);
  const top = byVillage.reduce((a, b) => (b.red + b.yellow + b.green > a.red + a.yellow + a.green ? b : a)), T = facts.totals, pct = (x: number) => (T.visits ? Math.round((x / T.visits) * 100) : 0);
  const types = (["anc", "pnc", "child", "general"] as const).map((k) => ({ k, c: week.filter((v) => v.type === k).length }));
  const typeName = { anc: t("Pregnancy", "গর্ভকালীন"), pnc: t("After birth", "প্রসবোত্তর"), child: t("Child health", "শিশু স্বাস্থ্য"), general: t("General", "সাধারণ") };

  async function draft() {
    setBusy(true);
    const r = await callAgent("reporter", reporterInput(visits));
    setBusy(false);
    if (r.ok) { setRes(r.result); setEdited(null); setState("draft"); } else toast.error(r.blocked ? r.guardian.reasons.join("; ") : r.error);
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Button className="min-h-11" onClick={draft} disabled={busy}><FileText />{busy ? t("Writing...", "লেখা হচ্ছে...") : t("Draft with Reporter agent", "রিপোর্টার এজেন্ট দিয়ে লিখুন")}</Button>
        {dhis2 && <Button variant="outline" className="min-h-11" onClick={() => { downloadFile(`jotno-dhis2-style-${isoWeek(DEMO_TODAY)}.csv`, toCsv(dhis2Rows(week))); log("report.exported", "report", `DHIS2-style CSV, ${week.length} visits, counts only`); }}><Download />{t("DHIS2-style CSV", "DHIS2-ধাঁচের CSV")}</Button>}
        <Button variant="outline" className="min-h-11" onClick={() => window.print()}><Printer />{t("Print", "প্রিন্ট")}</Button>
        {dhis2 && <span className="text-sm text-muted-foreground">{t("DHIS2-style, not connected. Counts only, no names.", "DHIS2-ধাঁচের, সংযুক্ত নয়। শুধু সংখ্যা, কোনো নাম নেই।")}</span>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <section id="draft" className="min-w-0 scroll-mt-20">
          <AgentCard key={res?.run.id ?? "preview"} title={`${t("Weekly report", "সাপ্তাহিক রিপোর্ট")}: ${t(`${date(addDays(DEMO_TODAY, -6))} to ${date(DEMO_TODAY)}`, `${date(addDays(DEMO_TODAY, -6))} থেকে ${date(DEMO_TODAY)}`)}`} run={res?.run} output={out}
            editText={`${villagesBn(out.bodyBn)}\n\n${out.bodyEn}`}
            {...(res ? {
              approveLabel: t("Approve report", "রিপোর্ট অনুমোদন"),
              onApprove: () => { setState("approved"); log("report.approved", "report", "Weekly report approved as written"); toast.success(t("Report approved. It is saved on this phone; nothing was sent.", "রিপোর্ট অনুমোদিত। ফোনে সংরক্ষিত; কোথাও পাঠানো হয়নি।")); },
              onEdit: (x: string) => { setEdited(x); setState("approved"); log("report.approved", "report", "Weekly report edited, then approved"); toast.success(t("Your wording is saved. The agent learns from it.", "আপনার লেখা সংরক্ষিত। এজেন্ট এখান থেকে শিখবে।")); },
              onReject: () => { setState("rejected"); toast(t("Draft rejected.", "খসড়া বাতিল।")); },
            } : {})}>
            {edited ? <p className="whitespace-pre-wrap">{edited}</p> : <><p lang="bn">{villagesBn(out.bodyBn)}</p><p lang="en">{out.bodyEn}</p></>}
            {!res && <p className="text-sm text-muted-foreground">{t("Preview from counting rules. Draft with the agent to approve, edit or reject it.", "গণনার নিয়ম থেকে প্রিভিউ। অনুমোদন, সম্পাদনা বা বাতিল করতে এজেন্ট দিয়ে লিখুন।")}</p>}
            {state === "rejected" && <p className="text-sm">{t("Draft it again, or check the counts below and write your own.", "আবার লিখুন, অথবা নিচের সংখ্যা দেখে নিজে লিখুন।")}</p>}
          </AgentCard>
        </section>

        <section id="clusters" className="min-w-0 scroll-mt-20 space-y-2">
          <h2 className="font-semibold">{t("Cluster signals", "গুচ্ছ সংকেত")}</h2>
          {facts.clusters.length ? facts.clusters.map((c) => (
            <div key={c.village} className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
              <p className="text-lg font-semibold">{t(c.village, bn(c.village))}: {t(`${c.count} diarrhoea cases`, `${n(c.count)}টি ডায়রিয়া`)}</p>
              <p className="text-sm">{t(`Within ${c.windowHours} hours. ${c.signal}.`, `${n(c.windowHours)} ঘণ্টার মধ্যে। পানির উৎস ও ওরস্যালাইন মজুদ দেখুন।`)}</p>
              <p className="mt-2 text-sm font-semibold">{t("Signal, not a confirmed outbreak.", "এটি সংকেত, নিশ্চিত প্রাদুর্ভাব নয়।")}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 text-sm"><Link href="/app/stock" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">{t("Check ORS stock", "ওরস্যালাইন দেখুন")}</Link><Link href="/app/automations#rules" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">{t("See the rule", "নিয়মটি দেখুন")}</Link></p>
            </div>
          )) : <p className="text-sm text-muted-foreground">{t("No village has 3 or more diarrhoea cases within 48 hours.", "কোনো গ্রামে ৪৮ ঘণ্টায় ৩টি বা বেশি ডায়রিয়া নেই।")}</p>}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Panel id="villages" title={t("Visits by village and level", "গ্রাম ও স্তর অনুযায়ী ভিজিট")} desc={t("Last 7 days", "গত ৭ দিন")}>
          <LevelBars rows={byVillage} horizontal height={290} summary={t(`${top.label} had the most visits (${top.red + top.yellow + top.green}). Across all villages: ${T.red} red, ${T.yellow} yellow, ${T.green} green.`, `${top.label} গ্রামে সবচেয়ে বেশি ভিজিট (${n(top.red + top.yellow + top.green)})। সব গ্রামে লাল ${n(T.red)}, হলুদ ${n(T.yellow)}, সবুজ ${n(T.green)}।`)} />
        </Panel>
        <section id="types" className="min-w-0 scroll-mt-20">
          <h2 className="font-semibold">{t("What the visits were for", "কী জন্য ভিজিট")}</h2>
          <table className="mt-2 w-full text-sm"><caption className="sr-only">{t("Visits by type", "ধরন অনুযায়ী ভিজিট")}</caption>
            <thead><tr className="border-b text-left text-muted-foreground"><th scope="col" className="py-2 font-medium">{t("Type", "ধরন")}</th><th scope="col" className="py-2 text-right font-medium">{t("Visits", "ভিজিট")}</th><th scope="col" className="py-2 text-right font-medium">{t("Share", "অংশ")}</th></tr></thead>
            <tbody>{types.map(({ k, c }) => <tr key={k} className="border-b"><th scope="row" className="py-2.5 text-left font-medium">{typeName[k]}</th><td className="text-right tabular-nums">{n(c)}</td><td className="text-right tabular-nums">{n(pct(c))}%</td></tr>)}</tbody>
            <tfoot><tr className="font-semibold"><th scope="row" className="py-2.5 text-left">{t("All", "মোট")}</th><td className="text-right tabular-nums">{n(T.visits)}</td><td /></tr></tfoot>
          </table>
          <p className="text-xs text-muted-foreground">{t("Synthetic demo data", "কৃত্রিম ডেমো তথ্য")}</p>
        </section>
      </div>

      {briefOn && <DailyBrief />}
    </div>
  );
}

function DailyBrief() {
  const t = useT(), { date } = useFmt(), online = useStore((s) => s.online), [brief, setBrief] = useState<Brief | null>(null), [err, setErr] = useState(false), [tries, setTries] = useState(0);
  useEffect(() => {
    if (!online) return;
    let live = true;
    fetch("/api/cron/daily-brief").then((r) => r.json()).then((j) => { if (!live) return; if (j.ok) { setBrief(j.data); setErr(false); } else setErr(true); }).catch(() => { if (live) setErr(true); });
    return () => { live = false; };
  }, [online, tries]);
  return (
    <section id="brief" className="scroll-mt-20 border-t pt-5">
      <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{t("Daily brief", "দৈনিক সারসংক্ষেপ")}</h2><Pill tone="teal">{t("AI draft", "এআই খসড়া")}</Pill>{brief && <span className="text-sm text-muted-foreground">{date(brief.date)}</span>}</div>
      {brief ? <div className="mt-2 max-w-3xl space-y-2"><p>{t(brief.bodyEn, brief.bodyBn)}</p><p className="text-xs text-muted-foreground">{t("Made by", "তৈরি করেছে")}: {brief.generatedBy}. {t("Scheduled once a day by cron.", "দিনে একবার ক্রন দিয়ে চলে।")}</p></div>
        : !online ? <p className="mt-2 text-sm text-muted-foreground">{t("You are offline. The brief loads when the signal is back.", "আপনি অফলাইন। সংকেত ফিরলে সারসংক্ষেপ আসবে।")}</p>
          : err ? <div className="mt-2 flex flex-wrap items-center gap-3"><p className="text-sm">{t("The brief did not load.", "সারসংক্ষেপ আসেনি।")}</p><Button variant="outline" className="min-h-11" onClick={() => { setErr(false); setTries((x) => x + 1); }}>{t("Try again", "আবার চেষ্টা")}</Button></div>
            : <p role="status" className="mt-2 text-sm text-muted-foreground">{t("Loading the brief...", "সারসংক্ষেপ আসছে...")}</p>}
    </section>
  );
}
