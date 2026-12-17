"use client";
import { useMemo } from "react";
import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, Panel, Pill, SimulatedPill, Timeline } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/clock";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { SyncItem } from "@/types";
import { ConflictResolver } from "./conflict-resolver";
import { TryIt } from "./try-it";

const ENTITY_BN: Record<string, [string, string]> = { visit: ["Visit", "ভিজিট"], referral: ["Referral", "রেফারেল"], stock: ["Stock", "মজুদ"], care: ["Care schedule", "সেবার সূচি"] };

export function SyncClient() {
  const t = useT(), online = useStore((s) => s.online), setOnline = useStore((s) => s.setOnline), sync = useStore((s) => s.sync), queue = useStore((s) => s.syncQueue), audit = useStore((s) => s.audit);
  const pending = queue.filter((q) => q.status === "pending").length, conflicts = queue.filter((q) => q.status === "conflict");
  const ordered = useMemo(() => { const rank = { conflict: 0, pending: 1, synced: 2 }; return [...queue].sort((a, b) => rank[a.status] - rank[b.status] || (a.queuedAt < b.queuedAt ? 1 : -1)).slice(0, 12); }, [queue]);
  const log = useMemo(() => audit.filter((a) => a.action.startsWith("sync.") || a.action.startsWith("device.")).slice(-6).reverse(), [audit]);
  const flip = () => { const to = !online, n = pending; setOnline(to); toast(to ? t(`Back online. ${n} record(s) synced.`, `আবার অনলাইনে। ${n}টি রেকর্ড সিঙ্ক হয়েছে।`) : t("Offline. Work stays on this phone.", "অফলাইন। কাজ এই ফোনে থাকবে।")); };
  const status = (s: SyncItem["status"]) => (s === "synced" ? <Pill tone="teal">{t("Synced", "সিঙ্ক হয়েছে")}</Pill> : s === "pending" ? <Pill tone="amber">{t("Waiting", "অপেক্ষায়")}</Pill> : <Pill tone="red">{t("Conflict", "অমিল")}</Pill>);
  return (
    <div className="space-y-5">
      <section id="switch" className={cn("flex flex-wrap items-center gap-4 rounded-lg border p-4 sm:p-6", online ? "bg-card" : "border-amber-400 bg-amber-50 text-amber-950")}>
        <button type="button" role="switch" aria-checked={!online} aria-labelledby="off-label" onClick={flip} className={cn("flex h-14 w-28 shrink-0 items-center rounded-full border-2 p-1 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", online ? "justify-start border-slate-400 bg-slate-200" : "justify-end border-amber-700 bg-amber-400")}><span className="grid size-11 place-items-center rounded-full bg-white text-slate-900 shadow-sm">{online ? <Wifi aria-hidden /> : <WifiOff aria-hidden />}</span></button>
        <div className="min-w-48 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 id="off-label" className="text-lg font-semibold">{t("Go offline", "অফলাইনে যান")}</h2><SimulatedPill /></div>
          <p aria-live="polite" className="text-sm">{online ? t("You are online. New work syncs at once.", "আপনি অনলাইনে। নতুন কাজ সঙ্গে সঙ্গে সিঙ্ক হয়।") : t(`You are offline. ${pending} record(s) wait on this phone.`, `আপনি অফলাইনে। ${pending}টি রেকর্ড এই ফোনে অপেক্ষায়।`)}</p></div>
      </section>
      {conflicts.map((c) => <ConflictResolver key={c.id} item={c} />)}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel id="outbox" title={t("Outbox", "আউটবক্স")} desc={t(`${pending} waiting, ${conflicts.length} in conflict`, `${pending}টি অপেক্ষায়, ${conflicts.length}টি অমিল`)} action={<Button className="min-h-11" disabled={!online || !pending} onClick={() => toast.success(t(`${sync()} record(s) synced.`, "সিঙ্ক হয়েছে।"))}><RefreshCw />{t("Sync now", "এখনই সিঙ্ক")}</Button>}>
          {!online && <p className="mb-2 text-sm text-muted-foreground">{t("Sync starts by itself when the signal returns.", "সিগন্যাল এলে নিজে থেকেই সিঙ্ক হবে।")}</p>}
          {ordered.length ? <ul className="divide-y">{ordered.map((q) => <li key={q.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm"><div className="min-w-40 flex-1"><p className="font-medium">{t(...(ENTITY_BN[q.entity] ?? [q.entity, q.entity]))}: {q.summary}</p><p className="text-xs text-muted-foreground">{fmtDateTime(q.queuedAt)}, {q.op === "create" ? t("new", "নতুন") : t("change", "বদল")}</p></div>{status(q.status)}</li>)}</ul>
            : <EmptyState title={t("The outbox is empty", "আউটবক্স খালি")} />}
        </Panel>
        <div className="space-y-5">
          <TryIt />
          <Panel id="log" title={t("Last sync log", "শেষ সিঙ্ক লগ")}>{log.length ? <Timeline items={log.map((a) => ({ id: a.id, title: a.detail, meta: fmtDateTime(a.at), tone: a.severity === "warn" ? "yellow" as const : "green" as const }))} /> : <p className="text-sm text-muted-foreground">{t("No sync in this session yet. Use the three steps above.", "এই সেশনে এখনো সিঙ্ক হয়নি। ওপরের তিন ধাপ দেখুন।")}</p>}</Panel>
        </div>
      </div>
      <section id="works-offline" className="grid gap-6 border-t pt-5 sm:grid-cols-2">
        <div><h2 className="font-semibold">{t("Works with no signal", "সিগন্যাল ছাড়াই চলে")}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>{t("Typed notes turned into a visit form", "লেখা নোট থেকে ভিজিট ফর্ম")}</li><li>{t("Red, yellow and green triage", "লাল, হলুদ, সবুজ ট্রায়াজ")}</li><li>{t("Vaccine and ANC dates", "টিকা ও গর্ভকালীন সেবার তারিখ")}</li><li>{t("Referral drafts, route order and stock counts", "রেফারেল খসড়া, পথের ক্রম ও মজুদ")}</li></ul></div>
        <div><h2 className="font-semibold">{t("Needs a signal", "সিগন্যাল লাগে")}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>{t("The hospital's answer to a referral", "রেফারেলে হাসপাতালের উত্তর")}</li><li>{t("A second look by the language model", "ভাষা মডেলের দ্বিতীয় মতামত")}</li><li>{t("Voice input in most browsers", "বেশির ভাগ ব্রাউজারে ভয়েস")}</li></ul>
          <p className="mt-2 text-sm text-muted-foreground">{t("In an emergency, a phone call to 999 or 16263 needs only a mobile network.", "জরুরি হলে ৯৯৯ বা ১৬২৬৩ নম্বরে ফোন করতে শুধু মোবাইল নেটওয়ার্ক লাগে।")}</p></div>
      </section>
    </div>
  );
}
