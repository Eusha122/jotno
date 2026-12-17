"use client";
import { useMemo, useState, type FormEvent } from "react";
import { PackageSearch } from "lucide-react";
import { toast } from "sonner";
import { stockFallback } from "@/ai/fallbacks/operations";
import { stockInput } from "@/components/dashboard/metrics";
import { PlainBars, useFmt } from "@/components/dashboard/ui";
import { AgentCard, DataTable, Panel, Pill, type Column } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { callAgent } from "@/lib/agent-client";
import { DEMO_TODAY, addDays, diffDays } from "@/lib/clock";
import { useCan, useStore, useT } from "@/lib/store";
import type { Medicine, StockMovement } from "@/types";
import type { AgentResult, StockOutput } from "@/types/agents";

type Kind = StockMovement["kind"];
type Row = { med: Medicine; s: StockOutput["items"][number]; expired: boolean; requested: StockMovement | null };
const field = "h-11 w-full rounded-md border bg-card px-3";

export function StockView() {
  const t = useT(), { n, date, day, dateTime } = useFmt(), lang = useStore((s) => s.lang), medicines = useStore((s) => s.medicines), movements = useStore((s) => s.stockMovements), moveStock = useStore((s) => s.moveStock), canWrite = useCan("stock.write");
  const [res, setRes] = useState<AgentResult<StockOutput> | null>(null), [busy, setBusy] = useState(false), [form, setForm] = useState<{ id: string; kind: Kind } | null>(null);
  const out = useMemo(() => stockFallback(stockInput(medicines)), [medicines]);
  const nm = (m?: Medicine) => (m ? (lang === "bn" ? m.nameBn : m.name) : "");
  const rows: Row[] = useMemo(() => out.items.flatMap((s) => {
    const med = medicines.find((m) => m.id === s.medicineId); if (!med) return [];
    const last = movements.find((x) => x.medicineId === med.id && (x.kind === "request" || x.kind === "receive"));
    return [{ med, s, expired: med.expiry <= DEMO_TODAY, requested: last?.kind === "request" ? last : null }];
  }), [out, medicines, movements]);
  const urgent = rows.filter((r) => r.s.action !== "ok" && !(r.expired && r.med.onHand === 0));
  const verb: Record<Kind, string> = { request: t("Requested", "চাওয়া হয়েছে"), receive: t("Received", "পাওয়া গেছে"), issue: t("Issued", "দেওয়া হয়েছে"), discard: t("Discarded", "ফেলে দেওয়া হয়েছে") };

  function move(med: Medicine, kind: Kind, qty: number, note: string, expiry?: string) {
    const before = useStore.getState().syncQueue.length ? useStore.getState().syncQueue[0].id : "";
    moveStock(med.id, kind, qty, note);
    const s = useStore.getState(), moveId = s.stockMovements[0].id, queueId = s.syncQueue[0].id !== before ? s.syncQueue[0].id : "";
    if (expiry && expiry !== med.expiry) s.patch({ medicines: s.medicines.map((m) => (m.id === med.id ? { ...m, expiry } : m)) });
    const delta = kind === "receive" ? -qty : kind === "request" ? 0 : qty;
    toast.success(`${verb[kind]}: ${n(qty)} ${nm(med)}`, {
      duration: 8000,
      action: { label: t("Undo", "ফিরিয়ে নিন"), onClick: () => {
        const c = useStore.getState();
        if (!c.stockMovements.some((x) => x.id === moveId)) return;
        c.patch({ stockMovements: c.stockMovements.filter((x) => x.id !== moveId), syncQueue: c.syncQueue.filter((x) => x.id !== queueId), medicines: c.medicines.map((m) => (m.id === med.id ? { ...m, onHand: Math.max(0, m.onHand + delta), expiry: expiry ? med.expiry : m.expiry } : m)) });
        c.log("stock.undone", "stock", `${med.id}: ${kind} ${qty} undone`, "warn");
      } },
    });
    if (kind === "issue") {
      const now = stockFallback(stockInput(useStore.getState().medicines)).items.find((x) => x.medicineId === med.id);
      const ran = now && now.daysLeft <= 7 ? useStore.getState().emit("stock.low", { medicineId: med.id, daysLeft: now.daysLeft, qty: now.reorderQty || 10 }, `stock.low:${med.id}:${DEMO_TODAY}`) : [];
      if (ran.some((r) => r.result === "executed")) toast.info(t("Under 7 days left: the automation sent a supply request.", "৭ দিনের কম বাকি: অটোমেশন চাহিদা পাঠিয়েছে।"));
    }
  }

  async function check() {
    setBusy(true);
    const r = await callAgent("stock", stockInput(medicines));
    setBusy(false);
    if (r.ok) setRes(r.result); else toast.error(r.blocked ? r.guardian.reasons.join("; ") : r.error);
  }

  const badge = (r: Row) => r.expired ? (r.med.onHand ? <Pill tone="red">{t("Discard, do not use", "ফেলে দিন, ব্যবহার করবেন না")}</Pill> : <Pill>{t("Expired batch removed", "মেয়াদ শেষ ব্যাচ সরানো")}</Pill>)
    : r.s.action === "urgent" ? <Pill tone="red">{t("Request now", "এখনই চাহিদা দিন")}</Pill> : r.s.action === "reorder" ? <Pill tone="amber">{t("Reorder soon", "শিগগির চাহিদা দিন")}</Pill> : <Pill tone="teal">{t("Enough", "যথেষ্ট")}</Pill>;
  const reason = (r: Row) => { const d = diffDays(r.med.expiry, DEMO_TODAY); return r.expired ? t(`Expired ${date(r.med.expiry)}`, `মেয়াদ শেষ ${date(r.med.expiry)}`) : d < 30 ? t(`Expires in ${d} days`, `${n(d)} দিনে মেয়াদ শেষ`) : t(`About ${r.s.dailyUse} a day`, `দিনে প্রায় ${n(r.s.dailyUse)}`); };
  const columns: Column<Row>[] = [
    { key: "name", label: t("Medicine", "ওষুধ"), value: (r) => nm(r.med), render: (r) => <div className="min-w-36"><p className="font-medium">{nm(r.med)}</p><p className="text-xs text-muted-foreground">{reason(r)}</p></div> },
    { key: "left", label: t("Days left", "দিন বাকি"), value: (r) => r.s.daysLeft, render: (r) => <span className="text-lg font-semibold tabular-nums">{n(r.s.daysLeft >= 999 ? "-" : r.s.daysLeft)}</span> },
    { key: "hand", label: t("On hand", "হাতে আছে"), value: (r) => r.med.onHand, render: (r) => <span className="whitespace-nowrap tabular-nums">{n(r.med.onHand)} {lang === "en" && r.med.unit}</span> },
    { key: "expiry", label: t("Expiry", "মেয়াদ"), value: (r) => r.med.expiry, render: (r) => <span className="whitespace-nowrap">{date(r.med.expiry)}</span> },
    { key: "batch", label: t("Batch", "ব্যাচ"), value: (r) => r.med.batch },
    { key: "action", label: t("Status", "অবস্থা"), value: (r) => (r.expired ? "discard" : r.s.action), render: (r) => <div className="space-y-1">{badge(r)}{r.requested && <p className="text-xs text-muted-foreground">{t("Requested", "চাওয়া হয়েছে")}: {n(r.requested.qty)}, {day(r.requested.at)}</p>}</div> },
    { key: "do", label: t("Do", "কাজ"), value: () => "", render: (r) => (
      <div className="flex gap-1.5">
        {r.expired && r.med.onHand > 0 ? <Button variant="destructive" className="min-h-11" disabled={!canWrite} onClick={() => move(r.med, "discard", r.med.onHand, `Expired batch ${r.med.batch}`)}>{t("Discard", "ফেলে দিন")}</Button>
          : <Button variant={r.s.action === "urgent" ? "default" : "outline"} className="min-h-11" disabled={!canWrite} onClick={() => setForm({ id: r.med.id, kind: "request" })}>{t("Request", "চাহিদা")}</Button>}
        <Button variant="outline" className="min-h-11" disabled={!canWrite || (r.expired && r.med.onHand > 0)} onClick={() => setForm({ id: r.med.id, kind: "receive" })}>{t("Receive", "গ্রহণ")}</Button>
        <Button variant="outline" className="min-h-11" disabled={!canWrite || r.expired || !r.med.onHand} onClick={() => setForm({ id: r.med.id, kind: "issue" })}>{t("Issue", "বিতরণ")}</Button>
      </div>) },
  ];
  const ors = medicines.find((m) => m.id === "md-ors"), orsRow = rows.find((r) => r.med.id === "md-ors");
  const total = ors?.usage14d.reduce((a, b) => a + b, 0) ?? 0, recent = ors?.usage14d.slice(-3).reduce((a, b) => a + b, 0) ?? 0, early = ors?.usage14d.slice(0, 11).reduce((a, b) => a + b, 0) ?? 0;
  const active = form && rows.find((r) => r.med.id === form.id);

  return (
    <div className="space-y-6">
      <section id="summary" className="flex scroll-mt-20 flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <h2 className="text-lg font-semibold">{urgent.length ? t(`${urgent.length} items need action`, `${n(urgent.length)}টি জিনিসে ব্যবস্থা দরকার`) : t("Stock is fine today", "আজ মজুদ ঠিক আছে")}</h2>
          <ul className="mt-1 space-y-0.5 text-sm">{urgent.map((r) => <li key={r.med.id}><span className="font-medium">{nm(r.med)}</span>: {r.expired ? t("expired. Discard, do not use.", "মেয়াদ শেষ। ফেলে দিন, ব্যবহার করবেন না।") : `${t(`${r.s.daysLeft} days left`, `${n(r.s.daysLeft)} দিন বাকি`)}. ${reason(r)}.`}</li>)}</ul>
          {!canWrite && <p className="mt-2 text-sm text-muted-foreground">{t("Your role can look at stock but not change it.", "আপনার ভূমিকা মজুদ দেখতে পারে, বদলাতে পারে না।")}</p>}
        </div>
        <Button className="min-h-11" variant="outline" onClick={check} disabled={busy}><PackageSearch />{busy ? t("Checking...", "দেখা হচ্ছে...") : t("Check with Stock agent", "স্টক এজেন্ট দিয়ে দেখুন")}</Button>
      </section>

      {res && <AgentCard key={res.run.id} title={t("Stock agent", "স্টক এজেন্ট")} run={res.run} output={res.output}>
        <p>{t(res.output.summaryEn, res.output.summaryBn)}</p>
        <p className="text-xs break-all text-muted-foreground">{t("Run", "রান")} {res.run.id} · {t("audit event", "অডিট ইভেন্ট")} {res.auditId}</p>
      </AgentCard>}

      <section id="items" className="scroll-mt-20">
        <h2 className="mb-2 font-semibold">{t("All medicines", "সব ওষুধ")}</h2>
        <DataTable rows={rows} columns={columns} rowKey={(r) => r.med.id} csvName={`stock-${DEMO_TODAY}.csv`} caption={t("Medicine stock with days left and expiry", "ওষুধের মজুদ, দিন বাকি ও মেয়াদ")} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {ors && <Panel id="usage" title={t("ORS sachets used per day", "দিনে ওরস্যালাইন ব্যবহার")} desc={t("Last 14 days", "গত ১৪ দিন")}>
          <PlainBars name={t("Sachets", "প্যাকেট")} rows={ors.usage14d.map((value, i) => ({ value, label: day(addDays(DEMO_TODAY, i - 13)) }))} summary={t(`${total} sachets in 14 days. The last 3 days averaged ${Math.round(recent / 3)} a day, up from ${Math.round(early / 11)}. At this pace ${ors.onHand} sachets last ${orsRow?.s.daysLeft} days.`, `১৪ দিনে ${n(total)} প্যাকেট। শেষ ৩ দিনে গড়ে ${n(Math.round(recent / 3))}, আগে ছিল ${n(Math.round(early / 11))}। এই হারে ${n(ors.onHand)} প্যাকেট ${n(orsRow?.s.daysLeft ?? 0)} দিন চলবে।`)} />
        </Panel>}
        <section id="history" className="min-w-0 scroll-mt-20">
          <h2 className="font-semibold">{t("Stock history", "মজুদের ইতিহাস")}</h2>
          <ul className="mt-2 divide-y border-y">{movements.slice(0, 10).map((x) => <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2.5"><span><span className="font-medium">{verb[x.kind]}</span> {n(x.qty)} {nm(medicines.find((m) => m.id === x.medicineId))}</span><span className="text-xs text-muted-foreground">{dateTime(x.at)}</span><span className="w-full text-sm text-muted-foreground">{x.note} · {x.by}</span></li>)}</ul>
        </section>
      </div>

      <Dialog open={!!form} onOpenChange={(o) => { if (!o) setForm(null); }}>
        <DialogContent>{form && active && <MoveForm key={form.id + form.kind} row={active} kind={form.kind} label={nm(active.med)} onSubmit={(qty, note, expiry) => { move(active.med, form.kind, qty, note, expiry); setForm(null); }} />}</DialogContent>
      </Dialog>
    </div>
  );
}

function MoveForm({ row, kind, label, onSubmit }: { row: Row; kind: Kind; label: string; onSubmit: (qty: number, note: string, expiry?: string) => void }) {
  const t = useT(), { n } = useFmt(), suggested = row.s.reorderQty || Math.max(10, Math.ceil((row.s.dailyUse * 14) / 10) * 10);
  const [qty, setQty] = useState(String(kind === "issue" ? Math.min(2, row.med.onHand) : suggested)), [note, setNote] = useState(""), [expiry, setExpiry] = useState(row.expired ? "" : row.med.expiry), [err, setErr] = useState("");
  const title = { request: t("Request supply", "চাহিদা পাঠান"), receive: t("Receive stock", "মজুদ গ্রহণ"), issue: t("Issue to a household", "পরিবারকে দিন"), discard: "" }[kind];
  function submit(e: FormEvent) {
    e.preventDefault();
    const q = Number(qty);
    if (!Number.isInteger(q) || q < 1 || q > 5000) return setErr(t("Enter a whole number from 1 to 5000.", "১ থেকে ৫০০০ এর মধ্যে পূর্ণ সংখ্যা দিন।"));
    if (kind === "issue" && q > row.med.onHand) return setErr(t(`Only ${row.med.onHand} on hand.`, `হাতে আছে মাত্র ${n(row.med.onHand)}।`));
    if (kind === "receive" && (!expiry || expiry <= DEMO_TODAY)) return setErr(t("Enter an expiry date after today.", "আজকের পরের মেয়াদের তারিখ দিন।"));
    onSubmit(q, note.trim() || { request: "Supply request", receive: "Supply received", issue: "Issued at visit", discard: "Discarded" }[kind], kind === "receive" ? expiry : undefined);
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <DialogHeader><DialogTitle>{title}: {label}</DialogTitle><DialogDescription>{t(`${row.med.onHand} on hand.`, `হাতে আছে ${n(row.med.onHand)}।`)} {kind === "request" && t(`Suggested amount covers about 21 days.`, "প্রস্তাবিত পরিমাণ প্রায় ২১ দিন চলবে।")}</DialogDescription></DialogHeader>
      <label className="block space-y-1 text-sm font-medium"><span>{t("Quantity", "পরিমাণ")}</span><input className={field} type="number" inputMode="numeric" min={1} max={5000} value={qty} onChange={(e) => setQty(e.target.value)} aria-describedby="stock-err" aria-invalid={!!err} /></label>
      {kind === "receive" && <label className="block space-y-1 text-sm font-medium"><span>{t("Expiry on the box (the earliest, if mixed)", "বাক্সের মেয়াদ (একাধিক হলে আগেরটি)")}</span><input className={field} type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></label>}
      <label className="block space-y-1 text-sm font-medium"><span>{t("Note (optional, no names)", "নোট (ঐচ্ছিক, নাম লিখবেন না)")}</span><input className={field} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <p id="stock-err" role="alert" className="text-sm font-medium text-rose-800">{err}</p>
      <Button type="submit" className="min-h-11 w-full">{title}</Button>
    </form>
  );
}
