"use client";
import { RiskBadge, Timeline } from "@/components/shared";
import { EmergencyLinks } from "@/components/triage/result-view";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { memberOf, usePersonName } from "@/components/visits/people";
import { fmtDateTime } from "@/lib/clock";
import { useStore, useT } from "@/lib/store";
import { ReferralActions } from "./referral-actions";
import { ReferralAgent } from "./referral-agent";
import { ReferralSlip } from "./referral-slip";
import { STATUS_WORD, facilityOf, minutesToAcceptance } from "./referral-utils";

export function ReferralDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const t = useT(), nameOf = usePersonName(), r = useStore((s) => s.referrals.find((x) => x.id === id)), f = r && facilityOf(r.facilityId), min = r ? minutesToAcceptance(r) : null;
  return (
    <Dialog open={!!r} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {r && (
          <div className="min-w-0 space-y-6">
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2 pr-8 text-lg">{nameOf(memberOf(r.memberId))}<RiskBadge level={r.level} score={r.score} /></DialogTitle>
              <DialogDescription>{r.id}, {t(...STATUS_WORD[r.status])}. {r.reason}. {f && t(f.name, f.nameBn)}</DialogDescription>
            </DialogHeader>
            {r.level === "red" && <EmergencyLinks />}
            <section aria-label={t("Next step", "পরের ধাপ")}><ReferralActions key={`${r.id}-${r.status}`} r={r} /></section>
            {r.refusedReason && <p className="rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-950"><span className="font-semibold">{t("Refused", "ফেরত")}: </span>{r.refusedReason}</p>}
            {r.feedback && <p className="rounded-md bg-muted p-3 text-sm"><span className="font-semibold">{t("Hospital feedback (Simulated)", "হাসপাতালের মতামত (Simulated)")}: </span>{r.feedback}</p>}
            <section><h3 className="mb-2 font-semibold">{t("Choose the facility", "হাসপাতাল বাছাই")}</h3><ReferralAgent key={r.id} r={r} /></section>
            <section><h3 className="mb-2 font-semibold">{t("Referral slip", "রেফারেল স্লিপ")}</h3><ReferralSlip r={r} /></section>
            <section><h3 className="mb-2 font-semibold">{t("History", "ইতিহাস")}</h3>
              {min !== null && <p className="mb-2 text-sm">{t(`Accepted ${min} min after sending.`, `পাঠানোর ${min} মিনিট পরে গৃহীত।`)}</p>}
              <Timeline items={r.history.map((h, i) => ({ id: `${i}-${h.status}`, title: t(...STATUS_WORD[h.status]), meta: fmtDateTime(h.at), body: h.by, tone: h.status === "refused" ? "red" as const : h.status === "draft" ? "muted" as const : "green" as const }))} /></section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
