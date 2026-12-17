"use client";
import { useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AgentCard } from "@/components/shared";
import { AgentProblem } from "@/components/triage/result-view";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { houseOf, memberOf, namesOf, pregOf, useHidden } from "@/components/visits/people";
import { facilities } from "@/data/seed";
import { callAgent, type ClientResult } from "@/lib/agent-client";
import { maskName } from "@/lib/mask";
import { useCan, useStore, useT } from "@/lib/store";
import type { Referral } from "@/types";
import type { AgentResult, ReferralOutput } from "@/types/agents";
import { TRANSPORT_WORD, facilityOf } from "./referral-utils";

/** Asks the Referral agent for the best facility. The "full" switch shows how it picks the next one. */
export function ReferralAgent({ r }: { r: Referral }) {
  const t = useT(), hidden = useHidden(), referrals = useStore((s) => s.referrals), patch = useStore((s) => s.patch), log = useStore((s) => s.log), canWrite = useCan("referrals.write");
  const [full, setFull] = useState(false), [busy, setBusy] = useState(false), [res, setRes] = useState<AgentResult<ReferralOutput> | null>(null), [problem, setProblem] = useState<Extract<ClientResult<"referral">, { ok: false }> | null>(null);
  const m = memberOf(r.memberId), h = houseOf(m?.householdId), p = pregOf(r.memberId);
  const ask = async (uhcFull: boolean) => {
    if (!m) return;
    setBusy(true); setProblem(null);
    const a = await callAgent("referral", {
      memberId: m.id, patientName: hidden(m) ? maskName(m.name) : m.name, level: r.level, score: r.score, dangerSigns: [r.reason], gestWeeks: p?.gestWeeks ?? null, village: h?.village ?? "", flooded: h?.access === "boat", obstetric: !!p,
      facilities: facilities.map((f) => ({ id: f.id, name: f.name, open: f.open, bedsFree: uhcFull && f.id === "f-uhc" ? 0 : f.bedsFree, emergencyObstetric: f.emergencyObstetric, distanceKm: f.distanceKm, boatMin: f.boatMin })),
    }, { knownNames: namesOf(m) });
    setBusy(false);
    if (a.ok) setRes(a.result); else { setRes(null); setProblem(a); }
  };
  const apply = () => {
    if (!res || !facilityOf(res.output.facilityId)) return;
    patch({ referrals: referrals.map((x) => (x.id === r.id ? { ...x, facilityId: res.output.facilityId, transport: res.output.transport } : x)) });
    log("referral.facility_chosen", "referral", `${r.id}: ${res.output.facilityName} by ${res.output.transport}`);
    toast.success(t("Facility and transport are on the slip now.", "হাসপাতাল ও যানবাহন স্লিপে যোগ হয়েছে।"));
  };
  const o = res?.output, f = o && facilityOf(o.facilityId), editable = r.status === "draft" && canWrite;
  return (
    <div className="space-y-3">
      <label className="flex min-h-11 items-center gap-3 text-sm"><Switch checked={full} onCheckedChange={(v) => { setFull(v); if (res) void ask(v); }} /><span>{t("Pretend the Derai health complex is full (Simulated)", "ধরুন দিরাই স্বাস্থ্য কমপ্লেক্সে বেড নেই (Simulated)")}</span></label>
      <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => void ask(full)}>{busy ? <LoaderCircle className="animate-spin" /> : <Sparkles />}{t("Ask Referral agent", "রেফারেল এজেন্টকে জিজ্ঞাসা করুন")}</Button>
      <AgentProblem result={problem} />
      {res && o && (
        <AgentCard key={res.run.id} title={t("Where to send", "কোথায় পাঠাবেন")} run={res.run} output={o} approveLabel={t("Use this facility", "এই হাসপাতাল নিন")} onApprove={editable ? apply : undefined} onReject={editable ? () => setRes(null) : undefined}>
          <p className="font-medium">{f ? t(f.name, f.nameBn) : o.facilityName}</p>
          <p className="text-sm">{t(...TRANSPORT_WORD[o.transport])}, {t(`about ${o.etaMin} min`, `প্রায় ${o.etaMin} মিনিট`)}</p>
          <p lang="bn" className="text-sm">{o.slipBn}</p><p lang="en" className="text-sm text-muted-foreground">{o.slipEn}</p>
          {o.alternatives.length > 0 && <div><p className="text-sm font-medium">{t("Other options", "অন্য বিকল্প")}</p><ul className="mt-1 list-disc pl-5 text-sm">{o.alternatives.map((a) => <li key={a.facilityId}>{a.name}: {a.note}</li>)}</ul></div>}
          {!editable && <p className="text-xs text-muted-foreground">{t("The facility can change only while the referral is a draft.", "শুধু খসড়া অবস্থায় হাসপাতাল বদলানো যায়।")}</p>}
        </AgentCard>
      )}
    </div>
  );
}
