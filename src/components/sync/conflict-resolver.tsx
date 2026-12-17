"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Panel, Pill } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useCan, useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { SyncItem } from "@/types";

const FIELD_BN: Record<string, string> = { "Blood pressure": "রক্তচাপ", "Next visit": "পরের ভিজিট", Note: "নোট" };

/** Two phones edited the same visit: choose field by field, or keep one whole version. */
export function ConflictResolver({ item }: { item: SyncItem }) {
  const t = useT(), resolve = useStore((s) => s.resolveConflict), online = useStore((s) => s.online), canWrite = useCan("visits.write");
  const mine = item.mine ?? {}, theirs = item.theirs ?? {}, fields = [...new Set([...Object.keys(mine), ...Object.keys(theirs)])];
  const [pick, setPick] = useState<Record<string, "mine" | "theirs">>({});
  const left = fields.filter((f) => !pick[f]).length;
  const finish = (choice: Parameters<typeof resolve>[1]) => { resolve(item.id, choice); toast.success(online ? t("Conflict solved and synced.", "মিল করা হয়েছে, সিঙ্ক হয়েছে।") : t("Conflict solved. It will sync when the signal returns.", "মিল করা হয়েছে। সিগন্যাল এলে সিঙ্ক হবে।")); };
  const option = (f: string, side: "mine" | "theirs", value: string) => (
    <label className={cn("flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-md border p-2 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50", pick[f] === side ? "border-primary bg-accent" : "hover:bg-muted")}>
      <input type="radio" name={`${item.id}-${f}`} className="size-4 shrink-0 accent-[var(--primary)]" checked={pick[f] === side} onChange={() => setPick((p) => ({ ...p, [f]: side }))} />
      <span className="min-w-0"><span className="block text-xs text-muted-foreground">{side === "mine" ? t("This phone", "এই ফোন") : t("Other phone", "অন্য ফোন")}</span><span className="font-medium break-words">{value || t("Empty", "খালি")}</span></span>
    </label>
  );
  return (
    <Panel id="conflict" title={t("Two phones changed the same visit", "দুই ফোনে একই ভিজিট বদলেছে")} desc={t(`Visit ${item.entityId}. Choose the right value for each line. Nothing is lost: the choice is in the audit log.`, `ভিজিট ${item.entityId}। প্রতি ঘরে সঠিক মান বাছুন। সিদ্ধান্তটি অডিট লগে থাকে।`)} action={<Pill tone="red">{t("Conflict", "অমিল")}</Pill>}>
      <div className="space-y-4">
        {fields.map((f) => <fieldset key={f}><legend className="mb-1 text-sm font-medium">{t(f, FIELD_BN[f] ?? f)}</legend><div className="grid gap-2 sm:grid-cols-2">{option(f, "mine", mine[f] ?? "")}{option(f, "theirs", theirs[f] ?? "")}</div></fieldset>)}
        <p className="text-sm text-muted-foreground">{t("Not sure about a blood pressure? Measure it again.", "রক্তচাপ নিয়ে সন্দেহ? আবার মাপুন।")}</p>
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" disabled={left > 0 || !canWrite} onClick={() => finish(Object.fromEntries(fields.map((f) => [f, (pick[f] === "mine" ? mine : theirs)[f] ?? ""])))}>{left ? t(`Choose ${left} more`, `আরও ${left}টি বাছুন`) : t("Save my choices", "বাছাই সেভ করুন")}</Button>
          <Button variant="outline" className="min-h-11" disabled={!canWrite} onClick={() => finish("mine")}>{t("Keep all from this phone", "এই ফোনের সব রাখুন")}</Button>
          <Button variant="outline" className="min-h-11" disabled={!canWrite} onClick={() => finish("theirs")}>{t("Keep all from the other phone", "অন্য ফোনের সব রাখুন")}</Button>
        </div>
      </div>
    </Panel>
  );
}
