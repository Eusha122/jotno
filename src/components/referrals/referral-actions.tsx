"use client";
import { useState } from "react";
import { toast } from "sonner";
import { SimulatedPill } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useCan, useStore, useT } from "@/lib/store";
import type { Referral, ReferralStatus } from "@/types";
import { STATUS_WORD, consentKey } from "./referral-utils";

const DESK = "UHC desk (simulated)";
const REASONS: [string, string][] = [["Facility full: no free bed", "বেড খালি নেই"], ["Family declined", "পরিবার রাজি নয়"], ["Service not available today", "আজ এই সেবা নেই"]];

export function useMove() {
  const t = useT(), move = useStore((s) => s.moveReferral);
  return (id: string, to: ReferralStatus, o?: Parameters<typeof move>[2]) => {
    const r = move(id, to, o);
    if (r.ok) toast.success(`${id}: ${t(...STATUS_WORD[to])}`); else toast.error(r.error);
    return r.ok;
  };
}

/** Legal next steps only. Hospital steps are simulated and say so. */
export function ReferralActions({ r }: { r: Referral }) {
  const t = useT(), move = useMove(), canWrite = useCan("referrals.write"), consents = useStore((s) => s.consents), patch = useStore((s) => s.patch), log = useStore((s) => s.log);
  const [refusing, setRefusing] = useState(false), [reason, setReason] = useState(""), [feedback, setFeedback] = useState("");
  const agreed = consents[consentKey(r.id)] ?? false;
  if (!canWrite) return <p className="text-sm text-muted-foreground">{t("Your role can look but not move referrals.", "আপনার ভূমিকায় দেখা যায়, বদলানো যায় না।")}</p>;

  const refuse = (
    <form className="space-y-2 rounded-md border p-3" onSubmit={(e) => { e.preventDefault(); if (reason.trim() && move(r.id, "refused", { by: DESK, refusedReason: reason.trim() })) { setRefusing(false); setReason(""); } }}>
      <label className="block text-sm font-medium">{t("Reason (required)", "কারণ (লিখতেই হবে)")}<input required value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} className="mt-1 h-11 w-full rounded-md border bg-card px-3 font-normal" /></label>
      <div className="flex flex-wrap gap-2">{REASONS.map(([en, bn]) => <button key={en} type="button" className="min-h-10 rounded-full border px-3 text-sm hover:bg-muted" onClick={() => setReason(en)}>{t(en, bn)}</button>)}</div>
      <div className="flex gap-2"><Button type="submit" variant="destructive" className="min-h-11" disabled={!reason.trim()}>{t("Refuse referral", "রেফারেল ফেরত দিন")}</Button><Button type="button" variant="ghost" className="min-h-11" onClick={() => setRefusing(false)}>{t("Cancel", "বাতিল")}</Button></div>
    </form>
  );
  const desk = <div className="flex items-center gap-2 text-sm"><span className="font-medium">{t("Hospital reply", "হাসপাতালের উত্তর")}</span><SimulatedPill /></div>;

  if (r.status === "draft") return (
    <div className="space-y-3">
      <label className="flex min-h-11 items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5 accent-[var(--primary)]" checked={agreed} onChange={(e) => { patch({ consents: { ...consents, [consentKey(r.id)]: e.target.checked } }); log(e.target.checked ? "consent.given" : "consent.withdrawn", "referral", r.id); }} />
        <span>{t("The patient or guardian agrees to share this slip with the hospital.", "রোগী বা অভিভাবক এই স্লিপ হাসপাতালকে দিতে রাজি।")}</span></label>
      <Button className="min-h-12 w-full sm:w-auto sm:px-6" disabled={!agreed} onClick={() => move(r.id, "sent")}>{t("Approve and send", "অনুমোদন করে পাঠান")}</Button>
      {!agreed && <p className="text-xs text-muted-foreground">{t("Ask for consent first. In an emergency call 999 at once.", "আগে সম্মতি নিন। জরুরি হলে সঙ্গে সঙ্গে ৯৯৯ নম্বরে ফোন করুন।")}</p>}
    </div>
  );
  if (r.status === "sent" || r.status === "accepted") return (
    <div className="space-y-3">{desk}
      <div className="flex flex-wrap gap-2">
        {r.status === "sent" ? <Button className="min-h-11" onClick={() => move(r.id, "accepted", { by: DESK, feedback: "Bed ready. Bring the ANC or EPI card." })}>{t("Accept: bed ready", "গ্রহণ: বেড প্রস্তুত")}</Button>
          : <Button className="min-h-11" onClick={() => move(r.id, "arrived", { by: DESK, feedback: "Patient arrived. Assessment started." })}>{t("Patient arrived", "রোগী পৌঁছেছেন")}</Button>}
        {!refusing && <Button variant="outline" className="min-h-11" onClick={() => setRefusing(true)}>{t("Refuse", "ফেরত")}</Button>}
      </div>{refusing && refuse}</div>
  );
  if (r.status === "arrived") return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); move(r.id, "closed", { by: DESK, feedback: feedback.trim() || "Treated and discharged. Visit at home in 3 days." }); }}>{desk}
      <label className="block text-sm font-medium">{t("Feedback for the health worker", "স্বাস্থ্যকর্মীর জন্য মতামত")}<textarea rows={2} maxLength={400} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Treated and discharged. Visit at home in 3 days." className="mt-1 w-full rounded-md border bg-card px-3 py-2 font-normal" /></label>
      <Button type="submit" className="min-h-11">{t("Send feedback and close", "মতামত দিয়ে শেষ করুন")}</Button></form>
  );
  if (r.status === "refused") return <Button className="min-h-11" onClick={() => move(r.id, "draft")}>{t("Return to draft and choose another facility", "খসড়ায় ফিরিয়ে অন্য হাসপাতাল বাছুন")}</Button>;
  return <p className="text-sm text-muted-foreground">{t("This referral is closed. No more steps.", "রেফারেল শেষ। আর কোনো ধাপ নেই।")}</p>;
}
