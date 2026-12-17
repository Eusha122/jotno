"use client";
import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Mic, Play, Users } from "lucide-react";
import { stockFallback } from "@/ai/fallbacks/operations";
import { Panel, Pill, RiskBadge } from "@/components/shared";
import { buttonVariants } from "@/components/ui/button";
import { DEMO_CHW, SALMA_ID, VILLAGES, facilities } from "@/data/seed";
import { DEMO_NOW, DEMO_TODAY, diffDays } from "@/lib/clock";
import { viewName } from "@/lib/mask";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Level } from "@/types";
import { chwOfMember, countByLevel, hhById, inLastDays, lastDays, memberById, overdueDoses, stockInput, visitDay } from "./metrics";
import { EmergencyLinks, LevelBars, useFmt } from "./ui";

const btn = (variant: "default" | "outline" = "outline", extra = "") => buttonVariants({ variant, className: cn("min-h-11 px-4", extra) });
interface Todo { id: string; level: Level; title: string; body: string; href: string; cta: string; extra?: ReactNode }

export function Dashboard() {
  const t = useT(), { n, date, day, dateTime } = useFmt(), lang = useStore((s) => s.lang), role = useStore((s) => s.role);
  const visits = useStore((s) => s.visits), referrals = useStore((s) => s.referrals), planItems = useStore((s) => s.planItems), medicines = useStore((s) => s.medicines);
  const syncQueue = useStore((s) => s.syncQueue), careDone = useStore((s) => s.careDone), alerts = useStore((s) => s.alerts), online = useStore((s) => s.online);
  const chw = role === "chw";
  const name = (id: string) => { const m = memberById.get(id); return m ? viewName(lang === "bn" ? m.nameBn : m.name, role, m.confidential) : id; };

  const mine = useMemo(() => visits.filter((v) => !chw || v.chwId === DEMO_CHW), [visits, chw]);
  const week = useMemo(() => mine.filter((v) => inLastDays(v, 7)), [mine]), today = week.filter((v) => visitDay(v.date) === DEMO_TODAY);
  const red = useMemo(() => referrals.filter((r) => r.level === "red" && !["closed", "refused"].includes(r.status) && (!chw || chwOfMember(r.memberId) === DEMO_CHW)), [referrals, chw]);
  const doses = useMemo(() => overdueDoses(careDone, chw ? DEMO_CHW : undefined), [careDone, chw]);
  const ors = useMemo(() => stockFallback(stockInput(medicines)).items.find((x) => x.medicineId === "md-ors"), [medicines]);
  const pending = syncQueue.filter((q) => q.status === "pending").length, conflicts = syncQueue.filter((q) => q.status === "conflict").length;
  const route = useMemo(() => [...planItems].sort((a, b) => a.order - b.order), [planItems]), todo = route.filter((p) => p.status === "todo"), done = route.filter((p) => p.status === "done").length;
  const salmaLate = !careDone[SALMA_ID]?.includes("ANC3"), salmaStop = salmaLate && todo[0]?.memberId === SALMA_ID, next = salmaStop ? todo[1] : todo[0];

  const status = { draft: t("draft, not sent yet", "খসড়া, এখনো পাঠানো হয়নি"), sent: t("sent, waiting for the hospital", "পাঠানো হয়েছে, হাসপাতালের অপেক্ষা"), accepted: t("accepted, not arrived yet", "গৃহীত, এখনো পৌঁছাননি"), arrived: t("arrived, waiting for feedback", "পৌঁছেছেন, মতামতের অপেক্ষা") } as Record<string, string>;
  const village = (hid: string) => { const h = hhById.get(hid); return h ? t(h.village, h.villageBn) : ""; };
  const todos: Todo[] = [
    ...red.slice(0, 3).map((r) => {
      const f = facilities.find((x) => x.id === r.facilityId), mins = Math.round((Date.parse(DEMO_NOW) - Date.parse(r.createdAt)) / 60_000);
      return { id: r.id, level: "red" as const, title: `${name(r.memberId)}: ${t("red referral", "লাল রেফারেল")}, ${status[r.status]}`, body: `${f ? t(f.name, f.nameBn) : ""}${mins > 0 ? `. ${t(`Started ${n(mins)} min ago.`, `${n(mins)} মিনিট আগে শুরু।`)}` : ""} ${mins > 120 && ["sent", "accepted"].includes(r.status) ? t("Past the 2-hour target: call the family now.", "২ ঘণ্টার লক্ষ্য পেরিয়েছে: এখনই পরিবারকে ফোন করুন।") : ""}`, href: "/app/referrals", cta: t("Open referral", "রেফারেল খুলুন"), extra: <EmergencyLinks /> };
    }),
    ...(salmaLate ? [{ id: "salma", level: "yellow" as const, title: `${name(SALMA_ID)}: ${t("pregnancy check 3 is overdue", "৩য় গর্ভকালীন সেবা বাকি")}`, body: t(`34 weeks pregnant, ${village("h-001")}. Combine it with today's visit and measure blood pressure.`, `৩৪ সপ্তাহের গর্ভবতী, ${village("h-001")}। আজকের ভিজিটেই দিন ও রক্তচাপ মাপুন।`), href: `/app/visits?member=${SALMA_ID}`, cta: t("Start visit", "ভিজিট শুরু") }] : []),
    ...(next ? [{ id: next.id, level: next.level, title: `${t(salmaStop ? "Then go to" : "Next stop", salmaStop ? "তারপর যান" : "পরের বাড়ি")}: ${name(next.memberId)}, ${village(next.householdId)}`, body: t(next.reason, next.reasonBn), href: "/app/visits#route", cta: t("See route", "পথ দেখুন") }] : []),
  ];

  const days = lastDays(7), rows = countByLevel(week, days.map((d) => ({ key: d, label: day(d) })), (v) => visitDay(v.date), (v) => v.level);
  const busiest = rows.reduce((a, b) => (b.red + b.yellow + b.green > a.red + a.yellow + a.green ? b : a), rows[0]), reds = week.filter((v) => v.level === "red").length;
  const area = VILLAGES.filter((v) => [...hhById.values()].some((h) => h.village === v.name && h.chwId === DEMO_CHW)).map((v) => t(v.name, v.bn)).join(", ");
  const person = { chw: t("Rahima", "রহিমা"), supervisor: t("Shirin", "শিরিন"), platform_admin: t("admin", "অ্যাডমিন"), auditor: t("auditor", "অডিটর") }[role];

  const kpis: { label: string; value: string; hint: string; href: string; tone?: string }[] = [
    { label: t("Visits today / 7 days", "ভিজিট: আজ / ৭ দিন"), value: `${n(today.length)} / ${n(week.length)}`, hint: t("Target: record in under 60 s", "লক্ষ্য: ৬০ সেকেন্ডের কম সময়ে রেকর্ড"), href: "/app/visits" },
    { label: t("Red cases open", "খোলা লাল কেস"), value: n(red.length), hint: t("Target: care within 2 h", "লক্ষ্য: ২ ঘণ্টায় সেবা"), href: "/app/referrals", tone: red.length ? "text-triage-red" : "" },
    { label: t("Overdue doses", "বাকি টিকা"), value: n(doses.length), hint: t("Target: 90% on time", "লক্ষ্য: ৯০% সময়মতো"), href: "/app/care" },
    { label: t("Waiting to sync", "সিঙ্কের অপেক্ষায়"), value: n(pending), hint: conflicts ? t(`${n(conflicts)} conflict to resolve`, `${n(conflicts)}টি দ্বন্দ্ব মেটাতে হবে`) : online ? t("All sent", "সব পাঠানো হয়েছে") : t("Offline now", "এখন অফলাইন"), href: "/app/sync" },
    { label: t("ORS days left", "ওরস্যালাইন: দিন বাকি"), value: n(ors?.daysLeft ?? 0), hint: t("Target: 14 days in floods", "লক্ষ্য: বন্যায় ১৪ দিন"), href: "/app/stock", tone: (ors?.daysLeft ?? 0) < 7 ? "text-amber-700" : "" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-lg font-semibold">{t(`Good morning, ${person}`, `শুভ সকাল, ${person}`)}</p><p className="text-sm text-muted-foreground">{dateTime(DEMO_NOW)} · {chw ? `${t("Your area", "আপনার এলাকা")}: ${area}` : t("All villages", "সব গ্রাম")} · {t("Synthetic demo data", "কৃত্রিম ডেমো তথ্য")}</p></div>
        <div className="flex flex-wrap gap-2">
          {chw && <Link href="/app/visits" className={btn("default")}><Mic aria-hidden />{t("Speak a visit note", "ভিজিটের কথা বলুন")}</Link>}
          {role === "supervisor" && <Link href="/app/team" className={btn("default")}><Users aria-hidden />{t("Open team view", "টিম দেখুন")}</Link>}
          <Link href="/app/autopilot?play=1" className={btn()}><Play aria-hidden />{t("Run Autopilot", "অটোপাইলট চালান")}</Link>
        </div>
      </div>

      <section id="now" aria-labelledby="now-h" className="scroll-mt-20">
        <h2 id="now-h" className="mb-2 text-lg font-semibold">{t("Do this first", "আগে এটি করুন")}</h2>
        {todos.length ? (
          <ol className="divide-y rounded-lg border bg-card">
            {todos.map((x, i) => (
              <li key={x.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 gap-3">
                  <span aria-hidden className="mt-0.5 w-5 shrink-0 text-lg font-bold tabular-nums">{n(i + 1)}</span>
                  <div className="min-w-0"><div className="mb-1"><RiskBadge level={x.level} /></div><p className={cn("font-semibold", i === 0 && "text-lg leading-snug")}>{x.title}</p><p className="text-sm text-muted-foreground">{x.body}</p>{x.extra}</div>
                </div>
                <Link href={x.href} className={btn(i === 0 ? "default" : "outline", "shrink-0 self-start sm:self-center")}>{x.cta}<ArrowRight aria-hidden /></Link>
              </li>
            ))}
          </ol>
        ) : <p className="rounded-lg border bg-card p-4">{t("Nothing urgent. All stops for today are done.", "জরুরি কিছু নেই। আজকের সব বাড়ি শেষ।")}</p>}
      </section>

      <section id="kpis" aria-label={t("Key numbers", "মূল সংখ্যা")} className="scroll-mt-20 overflow-hidden rounded-lg border bg-border">
        <dl className="grid grid-cols-2 gap-px sm:grid-cols-3 xl:grid-cols-5">
          {kpis.map((k, i) => (
            <div key={k.href + i} className={cn("relative bg-card p-3 hover:bg-muted/50 sm:p-4", i === 4 && "col-span-2 sm:col-span-2 xl:col-span-1")}>
              <dt className="text-sm text-muted-foreground"><Link href={k.href} className="after:absolute after:inset-0">{k.label}</Link></dt>
              <dd><span className={cn("text-xl font-semibold tabular-nums", k.tone)}>{k.value}</span><span className="block text-xs text-muted-foreground">{k.hint}</span></dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Panel id="week" title={t("Visits by day", "দিন অনুযায়ী ভিজিট")} desc={t("Last 7 days, by triage level", "গত ৭ দিন, ট্রায়াজ স্তর অনুযায়ী")}>
          <LevelBars rows={rows} summary={t(`${week.length} visits in 7 days, ${reds} of them red. Busiest day: ${busiest.label} with ${busiest.red + busiest.yellow + busiest.green}.`, `৭ দিনে ${n(week.length)}টি ভিজিট, লাল ${n(reds)}টি। সবচেয়ে ব্যস্ত দিন ${busiest.label}: ${n(busiest.red + busiest.yellow + busiest.green)}টি।`)} />
        </Panel>
        <section id="route" className="min-w-0 scroll-mt-20" aria-labelledby="route-h">
          <div className="flex items-baseline justify-between gap-2"><h2 id="route-h" className="font-semibold">{chw ? t("Today's route", "আজকের পথ") : t("Rahima's route today", "রহিমার আজকের পথ")}</h2><p className="text-sm text-muted-foreground tabular-nums">{n(done)}/{n(route.length)} {t("done", "শেষ")}</p></div>
          <ol className="mt-2 divide-y border-y">
            {todo.slice(0, 5).map((p) => <li key={p.id} className="flex items-center gap-3 py-2.5"><span className="w-5 shrink-0 text-sm text-muted-foreground tabular-nums">{n(p.order)}</span><div className="min-w-0 flex-1"><p className="truncate font-medium">{name(p.memberId)}</p><p className="truncate text-sm text-muted-foreground">{village(p.householdId)} · {t(p.reason, p.reasonBn)}</p></div><RiskBadge level={p.level} /></li>)}
            {!todo.length && <li className="py-4 text-sm text-muted-foreground">{t("Every stop is done.", "সব বাড়ি শেষ।")}</li>}
          </ol>
          <Link href="/app/visits#route" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">{t("Full route and map", "পুরো পথ ও মানচিত্র")}<ArrowRight aria-hidden className="size-4" /></Link>
        </section>
      </div>

      <section id="alerts" className="scroll-mt-20" aria-labelledby="alerts-h">
        <h2 id="alerts-h" className="font-semibold">{t("Recent alerts", "সাম্প্রতিক সতর্কতা")}</h2>
        {alerts.length ? <ul className="mt-2 divide-y border-y">{alerts.slice(0, 5).map((a) => (
          <li key={a.id}><Link href={a.href} className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 py-2.5 hover:bg-muted/50"><RiskBadge level={a.level} /><span className={cn("min-w-0 flex-1", !a.read && "font-medium")}>{t(a.title, a.titleBn)}</span>{!a.read && <Pill tone="teal">{t("New", "নতুন")}</Pill>}<span className="text-xs text-muted-foreground">{dateTime(a.at)}</span></Link></li>
        ))}</ul> : <p className="mt-1 text-sm text-muted-foreground">{t("No alerts. New red cases and late arrivals show here.", "কোনো সতর্কতা নেই। নতুন লাল কেস ও দেরি এখানে দেখাবে।")}</p>}
        {doses.length > 0 && <p className="mt-3 text-sm text-muted-foreground">{t(`Longest overdue dose: ${diffDays(DEMO_TODAY, doses.reduce((a, b) => (a.dueDate < b.dueDate ? a : b)).dueDate)} days.`, `সবচেয়ে বেশি বাকি টিকা: ${n(diffDays(DEMO_TODAY, doses.reduce((a, b) => (a.dueDate < b.dueDate ? a : b)).dueDate))} দিন।`)} <Link href="/app/care" className="font-medium text-primary underline underline-offset-4">{t("See due care", "বাকি সেবা দেখুন")}</Link> · {date(DEMO_TODAY)}</p>}
      </section>
    </div>
  );
}
