"use client";
import { useMemo, useState } from "react";
import { RiskBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { houseOf, memberOf, usePersonName } from "@/components/visits/people";
import { useCan, useStore, useT } from "@/lib/store";
import type { Referral } from "@/types";
import { useMove } from "./referral-actions";
import { ReferralDetail } from "./referral-detail";
import { COLUMNS, TRANSPORT_WORD, consentKey, facilityOf, minutesToAcceptance, minutesWaiting } from "./referral-utils";

const SHORT = 4;

export function ReferralBoard() {
  const t = useT(), referrals = useStore((s) => s.referrals), [openId, setOpenId] = useState<string | null>(null), [more, setMore] = useState<string[]>([]);
  const times = useMemo(() => referrals.map(minutesToAcceptance).filter((x): x is number => x !== null).sort((a, b) => a - b), [referrals]);
  const median = times.length ? times[Math.floor(times.length / 2)] : null, red = referrals.filter((r) => r.level === "red" && (r.status === "draft" || r.status === "sent")).length;
  return (
    <div className="space-y-4">
      <p className="text-sm">{t(`${red} red referral(s) still need an answer.`, `${red}টি লাল রেফারেলের উত্তর বাকি।`)} {median !== null && t(`Half of accepted referrals were accepted within ${median} min (synthetic demo data).`, `গৃহীত রেফারেলের অর্ধেক ${median} মিনিটের মধ্যে গৃহীত (Synthetic demo data)।`)}</p>
      <nav aria-label={t("Jump to a column", "কলামে যান")} className="flex flex-wrap gap-2 xl:hidden">{COLUMNS.map((c) => <a key={c.status} href={`#col-${c.status}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border bg-card px-3 text-sm hover:bg-muted">{t(c.en, c.bn)}<span className="font-semibold tabular-nums">{referrals.filter((r) => r.status === c.status).length}</span></a>)}</nav>
      <div className="snap-x overflow-x-auto pb-3" tabIndex={0} role="region" aria-label={t("Referral board", "রেফারেল বোর্ড")}>
        <div className="flex w-max items-start gap-3">
          {COLUMNS.map((c) => {
            const list = referrals.filter((r) => r.status === c.status), all = more.includes(c.status), shown = all ? list : list.slice(0, SHORT);
            return (
              <section key={c.status} id={`col-${c.status}`} aria-labelledby={`h-${c.status}`} className="w-[17rem] shrink-0 snap-start scroll-mt-20 rounded-lg bg-muted p-2">
                <h2 id={`h-${c.status}`} className="flex items-center justify-between px-1 py-1.5 text-sm font-semibold"><span>{t(c.en, c.bn)}</span><span className="tabular-nums">{list.length}</span></h2>
                <ul className="space-y-2">{shown.map((r) => <li key={r.id}><ReferralCard r={r} onOpen={() => setOpenId(r.id)} /></li>)}</ul>
                {!list.length && <p className="px-1 py-4 text-sm text-muted-foreground">{t("None here.", "এখানে কিছু নেই।")}</p>}
                {list.length > SHORT && <Button variant="ghost" className="mt-2 min-h-11 w-full" onClick={() => setMore((m) => (all ? m.filter((x) => x !== c.status) : [...m, c.status]))}>{all ? t("Show fewer", "কম দেখান") : t(`Show all ${list.length}`, `সব ${list.length}টি দেখান`)}</Button>}
              </section>
            );
          })}
        </div>
      </div>
      <ReferralDetail id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function ReferralCard({ r, onOpen }: { r: Referral; onOpen: () => void }) {
  const t = useT(), nameOf = usePersonName(), move = useMove(), canWrite = useCan("referrals.write"), agreed = useStore((s) => s.consents[consentKey(r.id)] ?? false);
  const m = memberOf(r.memberId), f = facilityOf(r.facilityId), min = minutesToAcceptance(r), wait = minutesWaiting(r);
  // Steps that need a reason, consent or feedback open the details first.
  const quick = r.status === "draft" && agreed ? { label: t("Send", "পাঠান"), go: () => move(r.id, "sent") }
    : r.status === "sent" ? { label: t("Accept (Simulated)", "গ্রহণ (Simulated)"), go: () => move(r.id, "accepted", { by: "UHC desk (simulated)", feedback: "Bed ready. Bring the ANC or EPI card." }) }
    : r.status === "accepted" ? { label: t("Arrived (Simulated)", "পৌঁছেছে (Simulated)"), go: () => move(r.id, "arrived", { by: "UHC desk (simulated)" }) }
    : r.status === "refused" ? { label: t("Back to draft", "খসড়ায় ফেরান"), go: () => move(r.id, "draft") } : null;
  return (
    <article className="rounded-md border bg-card p-3 text-sm">
      <div className="flex items-start justify-between gap-2"><h3 className="min-w-0 font-semibold break-words">{nameOf(m)}</h3><RiskBadge level={r.level} score={r.score} /></div>
      <p className="mt-1">{r.reason}</p>
      <p className="mt-1 text-muted-foreground">{f && t(f.name, f.nameBn)}. {t(...TRANSPORT_WORD[r.transport])}, {t("from", "থেকে")} {t(houseOf(m?.householdId)?.village ?? "", houseOf(m?.householdId)?.villageBn ?? "")}</p>
      {min !== null && <p className="mt-1 text-muted-foreground">{t(`Accepted in ${min} min`, `${min} মিনিটে গৃহীত`)}</p>}
      {wait !== null && <p className="mt-1 font-medium text-amber-900">{t(`Waiting ${wait} min for an answer`, `${wait} মিনিট ধরে উত্তরের অপেক্ষা`)}</p>}
      {r.refusedReason && <p className="mt-1 text-rose-900">{r.refusedReason}</p>}
      <div className="mt-2 flex flex-wrap gap-2"><Button variant="outline" className="min-h-11" aria-label={`${t("Details", "বিস্তারিত")}: ${r.id}`} onClick={onOpen}>{r.status === "draft" && !agreed ? t("Check and send", "দেখে পাঠান") : t("Details", "বিস্তারিত")}</Button>{quick && canWrite && <Button className="min-h-11" onClick={quick.go}>{quick.label}</Button>}</div>
    </article>
  );
}
