"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Phone } from "lucide-react";
import { SYMPTOM_LABEL } from "@/components/triage/symptoms";
import { Panel, Pill, RiskBadge, Timeline } from "@/components/shared";
import { buttonVariants } from "@/components/ui/button";
import { members } from "@/data/seed";
import { fmtDate } from "@/lib/clock";
import { viewName, viewPhone } from "@/lib/mask";
import { useCan, useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ageText, houseOf, isUnderFive, memberOf, pregOf, useHidden, usePersonName } from "./people";

export function ProfilePanel({ memberId, onOpen }: { memberId: string; onOpen: (id: string) => void }) {
  const t = useT(), nameOf = usePersonName(), hidden = useHidden(), role = useStore((s) => s.role), visits = useStore((s) => s.visits), facts = useStore((s) => s.memoryFacts), seePhone = useCan("pii.read");
  const m = memberOf(memberId), h = houseOf(m?.householdId), preg = m && pregOf(m.id);
  const family = useMemo(() => members.filter((x) => x.householdId === m?.householdId), [m]);
  const past = useMemo(() => visits.filter((v) => v.memberId === memberId).sort((a, b) => (a.date < b.date ? 1 : -1)), [visits, memberId]);
  const known = useMemo(() => (m && h && !hidden(m) ? facts.filter((f) => f.scope === "entity" && (f.subject === m.name || f.subject === m.nameBn || f.subject === `Household ${h.code}`)) : []), [facts, m, h, hidden]);
  if (!m || !h) return null;
  const twin = m.twinOf ? memberOf(m.twinOf) : members.find((x) => x.twinOf === m.id);
  return (
    <Panel id="household" title={t("Household profile", "পরিবারের তথ্য")} desc={`${h.code}, ${t(h.village, h.villageBn)}, ${h.access === "boat" ? t("reach by boat", "নৌকায় যেতে হয়") : t("reach on foot", "হেঁটে যাওয়া যায়")}`}>
      <div className="space-y-5">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{nameOf(m)}</h3>{m.confidential && <Pill tone="amber">{t("Confidential", "গোপনীয়")}</Pill>}{preg && <RiskBadge level={preg.risk} />}</div>
          <p className="text-sm">{m.birthDate ? `${ageText(m, t)}, ${t("born", "জন্ম")} ${fmtDate(m.birthDate)}` : `${t("About", "প্রায়")} ${ageText(m, t)}`}</p>
          {preg && <p className="text-sm">{t(`${preg.gestWeeks} weeks pregnant, due ${fmtDate(preg.edd)}, pregnancy number ${preg.gravida}`, `${preg.gestWeeks} সপ্তাহের গর্ভবতী, প্রসবের তারিখ ${fmtDate(preg.edd)}, ${preg.gravida} নম্বর গর্ভ`)}</p>}
          {m.confidential && hidden(m) && <p className="mt-2 rounded-md bg-muted p-2 text-sm">{t("This is an adolescent record. The name is hidden for your role. Speak with her in private.", "এটি কিশোরীর তথ্য। আপনার ভূমিকায় নাম লুকানো। একান্তে কথা বলুন।")}</p>}
          {!m.birthDate && <p className="mt-2 rounded-md bg-amber-50 p-2 text-sm text-amber-950">{t("Birth date unknown. Ask for the EPI card before planning doses.", "জন্ম তারিখ জানা নেই। ডোজ ঠিক করার আগে ইপিআই কার্ড দেখুন।")}</p>}
          {twin && <p className="mt-2 rounded-md bg-muted p-2 text-sm">{t(`Twin of ${nameOf(twin)}. Check both children and both cards.`, `${nameOf(twin)}-এর যমজ। দুই শিশু ও দুই কার্ডই দেখুন।`)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>{t("Head of household", "পরিবারের প্রধান")}: <span className="font-medium">{viewName(t(h.headName, h.headNameBn), role)}</span></span>
          {seePhone ? <a href={`tel:${h.phone}`} className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary underline underline-offset-2"><Phone aria-hidden className="size-4" />{h.phone}</a> : <span className="tabular-nums">{viewPhone(h.phone, role)}</span>}
        </div>
        <div><h3 className="mb-1 text-sm font-semibold">{t("Members", "সদস্য")} ({family.length})</h3>
          <ul className="flex flex-wrap gap-2">{family.map((x) => <li key={x.id}><button type="button" onClick={() => onOpen(x.id)} aria-current={x.id === memberId ? "true" : undefined} className={cn("min-h-11 rounded-md border px-3 py-1 text-left text-sm hover:bg-muted", x.id === memberId && "border-primary bg-accent")}><span className="block font-medium">{nameOf(x)}</span><span className="text-xs text-muted-foreground">{ageText(x, t)}{pregOf(x.id) ? `, ${t("pregnant", "গর্ভবতী")}` : ""}</span></button></li>)}</ul></div>
        {known.length > 0 && <div><h3 className="mb-1 text-sm font-semibold">{t("What Jotno remembers", "যত্ন যা মনে রেখেছে")}</h3><ul className="space-y-2 text-sm">{known.map((f) => <li key={f.id}>{f.fact}<span className="block text-xs text-muted-foreground">{f.source}, {t("confidence", "নিশ্চয়তা")} {Math.round(f.confidence * 100)}%</span></li>)}</ul></div>}
        <div><h3 className="mb-2 text-sm font-semibold">{t("Recent visits", "সাম্প্রতিক ভিজিট")}</h3>
          {past.length ? <Timeline items={past.slice(0, 5).map((v) => ({ id: v.id, tone: v.level, title: <RiskBadge level={v.level} score={v.score} />, meta: `${fmtDate(v.date)}${v.status === "confirmed" ? `, ${t("on this phone", "এই ফোনে")}` : ""}`, body: <>{v.symptoms.length ? v.symptoms.map((s) => t(...SYMPTOM_LABEL[s])).join(", ") : t("No danger sign reported", "বিপদচিহ্ন নেই")}{v.vitals.systolic ? `. ${t("BP", "রক্তচাপ")} ${v.vitals.systolic}/${v.vitals.diastolic}` : ""}{v.vitals.muacMm ? `. MUAC ${v.vitals.muacMm} mm` : ""}</> }))} /> : <p className="text-sm text-muted-foreground">{t("No visits yet. The first note you save appears here.", "এখনো ভিজিট নেই। প্রথম নোট সেভ করলে এখানে দেখাবে।")}</p>}</div>
        {(preg || isUnderFive(m)) && <Link href={`/app/care?member=${m.id}`} className={buttonVariants({ variant: "outline", className: "min-h-11 px-4" })}>{t("Open care schedule", "সেবার সূচি দেখুন")}</Link>}
      </div>
    </Panel>
  );
}
