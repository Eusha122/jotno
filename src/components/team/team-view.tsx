"use client";
import { useMemo } from "react";
import Link from "next/link";
import { BellRing, Check, Send } from "lucide-react";
import { toast } from "sonner";
import { chwOfMember, inLastDays, memberById, overdueDoses } from "@/components/dashboard/metrics";
import { EmergencyLinks, PlainBars, SwitchToSupervisor, useFmt } from "@/components/dashboard/ui";
import { DataTable, EmptyState, Panel, Pill, RiskBadge, type Column } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { facilities, households, users } from "@/data/seed";
import { DEMO_NOW } from "@/lib/clock";
import { viewName } from "@/lib/mask";
import { useCan, useStore, useT } from "@/lib/store";
import type { Referral, ReferralStatus } from "@/types";

/** Agents whose drafts need a person. Copilot answers are read, not approved. */
const REVIEW = ["scribe", "triage", "referral", "reporter"];
const waitMin = (r: Referral) => Math.round((Date.parse(DEMO_NOW) - Date.parse(r.history.find((h) => h.status === "sent")?.at ?? r.createdAt)) / 60_000);

export function TeamView() {
  const t = useT(), allowed = useCan("team.read"), hydrated = useStore((s) => s.hydrated);
  if (!allowed) return (
    <EmptyState title={t("This page is for supervisors", "এই পাতা সুপারভাইজারের জন্য")} body={t("Shirin uses it to see where the team needs support and to approve red referrals. Your current role cannot open it.", "শিরিন এখানে দেখেন কোথায় টিমের সাহায্য দরকার এবং লাল রেফারেল অনুমোদন করেন। আপনার বর্তমান ভূমিকা এটি খুলতে পারে না।")} action={<SwitchToSupervisor />} />
  );
  return <Board key={String(hydrated)} />;
}

function Board() {
  const t = useT(), { n, dateTime } = useFmt(), lang = useStore((s) => s.lang), role = useStore((s) => s.role), canPii = useCan("pii.read"), canApprove = useCan("referrals.approve");
  const visits = useStore((s) => s.visits), referrals = useStore((s) => s.referrals), careDone = useStore((s) => s.careDone), runs = useStore((s) => s.runs), moveReferral = useStore((s) => s.moveReferral), decideRun = useStore((s) => s.decideRun), emit = useStore((s) => s.emit);

  const team = useMemo(() => users.filter((u) => u.role === "chw").map((u) => {
    const own = visits.filter((v) => v.chwId === u.id), week = own.filter((v) => inLastDays(v, 7)), homes = households.filter((h) => h.chwId === u.id);
    const seen = new Set(own.filter((v) => inLastDays(v, 30)).map((v) => v.householdId));
    return { u, week: week.length, red: week.filter((v) => v.level === "red").length, overdue: overdueDoses(careDone, u.id).length, homes: homes.length, cover: homes.length ? Math.round((homes.filter((h) => seen.has(h.id)).length / homes.length) * 100) : 0,
      last: own.filter((v) => v.status === "synced").reduce((a, v) => (v.date > a ? v.date : a), "") };
  }), [visits, careDone]);
  type Row = (typeof team)[number];
  // Names of staff are masked with the same rule as patient names.
  const who = (u: { name: string; nameBn: string }) => viewName(lang === "bn" ? u.nameBn : u.name, role);
  const patient = (id: string) => { const m = memberById.get(id); return m ? viewName(lang === "bn" ? m.nameBn : m.name, role, m.confidential) : id; };
  const columns: Column<Row>[] = [
    { key: "name", label: t("Worker", "কর্মী"), value: (r) => who(r.u), render: (r) => <div className="min-w-32"><p className="font-medium">{who(r.u)}</p><p className="text-xs text-muted-foreground">{r.u.area}</p></div> },
    { key: "week", label: t("Visits, 7 days", "ভিজিট, ৭ দিন"), value: (r) => r.week, render: (r) => <span className="tabular-nums">{n(r.week)}</span> },
    { key: "red", label: t("Red found", "লাল পাওয়া"), value: (r) => r.red, render: (r) => <span className="tabular-nums">{n(r.red)}</span> },
    { key: "overdue", label: t("Overdue doses", "বাকি টিকা"), value: (r) => r.overdue, render: (r) => <span className="inline-flex items-center gap-2 tabular-nums">{n(r.overdue)}{r.overdue > 10 && <Pill tone="amber">{t("Offer help", "সাহায্য দিন")}</Pill>}</span> },
    { key: "last", label: t("Last synced visit", "শেষ সিঙ্ক ভিজিট"), value: (r) => r.last, render: (r) => <span className="whitespace-nowrap">{r.last ? dateTime(r.last) : t("None yet", "এখনো নেই")}</span> },
  ];
  const low = team.reduce((a, b) => (b.cover < a.cover ? b : a)), total = team.reduce((s, r) => s + r.homes, 0);
  const red = referrals.filter((r) => r.level === "red" && (r.status === "draft" || r.status === "sent")), pending = runs.filter((r) => r.decision === "pending" && REVIEW.includes(r.agent));
  const late = referrals.filter((r) => (r.status === "sent" || r.status === "accepted") && waitMin(r) >= 120);

  function move(r: Referral, to: ReferralStatus) {
    const x = moveReferral(r.id, to);
    if (x.ok) toast.success(to === "sent" ? t("Approved and sent (simulated).", "অনুমোদিত ও পাঠানো হয়েছে (সিমুলেটেড)।") : t("Marked as accepted.", "গৃহীত হিসেবে চিহ্নিত।")); else toast.error(x.error);
  }
  function alertLate(r: Referral) {
    const out = emit("referral.no_arrival", { referralId: r.id, minutes: waitMin(r) }, `no-arrival:${r.id}`), ran = out[0]?.result;
    if (ran === "executed") toast.success(t("Alert added to the board.", "সতর্কতা যোগ হয়েছে।"));
    else toast.info(ran === "duplicate" ? t("Already alerted for this referral. The rule ran only once.", "এই রেফারেলের সতর্কতা আগেই দেওয়া হয়েছে। নিয়ম একবারই চলেছে।") : t("The rule is off or its condition was not met.", "নিয়ম বন্ধ, অথবা শর্ত মেলেনি।"));
  }

  return (
    <div className="space-y-6">
      {!canPii && <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{t("Names are masked because your role cannot read personal data.", "আপনার ভূমিকা ব্যক্তিগত তথ্য পড়তে পারে না, তাই নাম ঢাকা আছে।")}</p>}

      <section id="approvals" className="scroll-mt-20">
        <h2 className="text-lg font-semibold">{t("Red referrals that need you", "যে লাল রেফারেলে আপনাকে দরকার")} <span className="text-muted-foreground tabular-nums">({n(red.length)})</span></h2>
        {red.length ? <ul className="mt-2 divide-y rounded-lg border bg-card">{red.map((r) => {
          const f = facilities.find((x) => x.id === r.facilityId), worker = users.find((u) => u.id === chwOfMember(r.memberId));
          return (
            <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><RiskBadge level={r.level} score={r.score} /><span className="font-semibold">{patient(r.memberId)}</span><Pill>{r.status === "draft" ? t("Draft", "খসড়া") : t("Sent", "পাঠানো")}</Pill></div>
                <p className="mt-1 text-sm">{r.reason}. {t("To", "কোথায়")}: {f ? t(f.name, f.nameBn) : r.facilityId}{worker && `. ${t("Worker", "কর্মী")}: ${who(worker)}`}</p><EmergencyLinks /></div>
              {r.status === "draft" ? <Button className="min-h-11 shrink-0" disabled={!canApprove} onClick={() => move(r, "sent")}><Send />{t("Approve and send", "অনুমোদন করে পাঠান")}</Button>
                : <Button variant="outline" className="min-h-11 shrink-0" disabled={!canApprove} onClick={() => move(r, "accepted")}><Check />{t("Hospital accepted by phone", "হাসপাতাল ফোনে গ্রহণ করেছে")}</Button>}
            </li>);
        })}</ul> : <p className="mt-1 text-sm text-muted-foreground">{t("No red referral is waiting for approval.", "কোনো লাল রেফারেল অনুমোদনের অপেক্ষায় নেই।")}</p>}
        {!canApprove && <p className="mt-2 text-sm text-muted-foreground">{t("Only a supervisor can approve referrals.", "শুধু সুপারভাইজার রেফারেল অনুমোদন করতে পারেন।")}</p>}
      </section>

      <section id="late" className="scroll-mt-20">
        <h2 className="font-semibold">{t("No arrival within 2 hours", "২ ঘণ্টায় পৌঁছাননি")} <span className="text-muted-foreground tabular-nums">({n(late.length)})</span></h2>
        <p className="text-sm text-muted-foreground">{t("Target: danger-sign cases reach care within 2 hours. Counted from the time sent.", "লক্ষ্য: বিপদচিহ্নের রোগী ২ ঘণ্টায় সেবা পাবেন। পাঠানোর সময় থেকে গোনা।")}</p>
        {late.length ? <ul className="mt-2 divide-y border-y">{late.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3"><RiskBadge level={r.level} /><div className="min-w-0 flex-1"><p className="font-medium">{patient(r.memberId)} · {r.id}</p><p className="text-sm text-muted-foreground">{t(`${waitMin(r)} min since it was sent`, `পাঠানোর পর ${n(waitMin(r))} মিনিট`)}</p></div>{r.level === "red" && <EmergencyLinks />}<Button variant="outline" className="min-h-11" onClick={() => alertLate(r)}><BellRing />{t("Run alert rule", "সতর্কতার নিয়ম চালান")}</Button></li>
        ))}</ul> : <p className="mt-1 text-sm">{t("Nobody is late right now.", "এখন কেউ দেরিতে নেই।")}</p>}
        <Link href="/app/referrals" className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4">{t("Open the referral board", "রেফারেল বোর্ড খুলুন")}</Link>
      </section>

      <section id="workers" className="scroll-mt-20">
        <h2 className="font-semibold">{t("Where the team may need support", "টিমের কোথায় সাহায্য দরকার")}</h2>
        <p className="mb-3 max-w-prose text-sm text-muted-foreground">{t("Areas differ in distance, flooding and number of homes, so these counts are not a ranking. Use them to share supplies and offer help.", "এলাকার দূরত্ব, বন্যা ও বাড়ির সংখ্যা আলাদা, তাই এটি কোনো র‍্যাংকিং নয়। সরবরাহ ভাগ করতে ও সাহায্য দিতে ব্যবহার করুন।")}</p>
        <DataTable rows={team} columns={columns} rowKey={(r) => r.u.id} csvName="team-support.csv" caption={t("Community health workers", "স্বাস্থ্যকর্মী")} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel id="coverage" title={t("Homes visited in 30 days", "৩০ দিনে দেখা বাড়ি")} desc={t("Share of assigned homes", "দায়িত্বে থাকা বাড়ির অংশ")}>
          <PlainBars horizontal height={250} unit="%" name={t("Homes visited", "দেখা বাড়ি")} rows={team.map((r) => ({ label: who(r.u), value: r.cover }))} summary={t(`${total} homes in all. ${low.u.area} could use help first: ${low.cover}% of its homes were visited.`, `মোট ${n(total)}টি বাড়ি। ${low.u.area} এলাকায় আগে সাহায্য দরকার: ${n(low.cover)}% বাড়ি দেখা হয়েছে।`)} />
        </Panel>
        <section id="ai-queue" className="min-w-0 scroll-mt-20">
          <h2 className="font-semibold">{t("AI drafts waiting for a person", "মানুষের অপেক্ষায় এআই খসড়া")} <span className="text-muted-foreground tabular-nums">({n(pending.length)})</span></h2>
          {pending.length ? <ul className="mt-2 divide-y border-y">{pending.slice(0, 8).map((r) => (
            <li key={r.id} className="space-y-2 py-3"><div className="flex flex-wrap items-center gap-2"><span className="font-medium capitalize">{r.agent}</span><Pill tone="teal">{t("confidence", "নিশ্চয়তা")} {n(Math.round(r.confidence * 100))}%</Pill>{r.fallback && <Pill tone="amber">Fallback</Pill>}<span className="text-xs text-muted-foreground">{dateTime(r.at)}</span></div>
              <p className="line-clamp-3 text-sm break-words">{r.output}</p>
              <div className="flex gap-2"><Button className="min-h-11" variant="outline" disabled={!canApprove} onClick={() => { decideRun(r.id, "approved"); toast.success(t("Approved.", "অনুমোদিত।")); }}>{t("Approve", "অনুমোদন")}</Button><Button className="min-h-11" variant="ghost" disabled={!canApprove} onClick={() => { decideRun(r.id, "rejected"); toast(t("Rejected.", "বাতিল।")); }}>{t("Reject", "বাতিল")}</Button></div></li>
          ))}</ul> : <p className="mt-2 text-sm text-muted-foreground">{t("The queue is empty. Drafts from Scribe, Triage, Referral and Reporter show here until someone decides.", "তালিকা খালি। স্ক্রাইব, ট্রায়াজ, রেফারেল ও রিপোর্টারের খসড়া সিদ্ধান্ত না হওয়া পর্যন্ত এখানে থাকে।")}</p>}
        </section>
      </div>
      <p className="text-xs text-muted-foreground">{t("Synthetic demo data. No location or screen tracking of workers.", "কৃত্রিম ডেমো তথ্য। কর্মীদের অবস্থান বা স্ক্রিন অনুসরণ করা হয় না।")}</p>
    </div>
  );
}
