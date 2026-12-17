"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, Circle, Footprints, LoaderCircle, Route, Ship } from "lucide-react";
import { toast } from "sonner";
import { AgentCard, EmptyState, Panel, Pill, RiskBadge } from "@/components/shared";
import { AgentProblem } from "@/components/triage/result-view";
import { careFor } from "@/components/care/care-data";
import { Button } from "@/components/ui/button";
import { callAgent, type ClientResult } from "@/lib/agent-client";
import { useCan, useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Level } from "@/types";
import type { AgentResult, PlannerInput, PlannerOutput } from "@/types/agents";
import { houseOf, memberOf, usePersonName } from "./people";

const RANK: Record<Level, number> = { red: 2, yellow: 1, green: 0 };

export function RoutePanel({ memberId, onOpen }: { memberId: string; onOpen: (id: string) => void }) {
  const t = useT(), nameOf = usePersonName(), planItems = useStore((s) => s.planItems), careDone = useStore((s) => s.careDone), patch = useStore((s) => s.patch), log = useStore((s) => s.log), canWrite = useCan("visits.write");
  const [busy, setBusy] = useState(false), [plan, setPlan] = useState<AgentResult<PlannerOutput> | null>(null), [problem, setProblem] = useState<Extract<ClientResult<"planner">, { ok: false }> | null>(null);
  const items = useMemo(() => [...planItems].sort((a, b) => a.order - b.order), [planItems]);
  const todo = items.filter((p) => p.status === "todo"), done = items.filter((p) => p.status === "done").length;

  const replan = async () => {
    const stops = new Map<string, PlannerInput["stops"][number]>();
    for (const p of todo) {
      const h = houseOf(p.householdId), m = memberOf(p.memberId); if (!h || !m) continue;
      const overdueDays = Math.max(0, ...careFor(m, careDone[m.id]).items.map((i) => i.daysOverdue)), old = stops.get(h.id);
      stops.set(h.id, { householdId: h.id, label: h.code, village: h.village, level: old && RANK[old.level] > RANK[p.level] ? old.level : p.level, overdueDays: Math.max(overdueDays, old?.overdueDays ?? 0), flooded: h.access === "boat", lat: h.lat, lng: h.lng, reason: old ? `${old.reason}; ${p.reason}` : p.reason });
    }
    setBusy(true); setProblem(null); setPlan(null);
    const r = await callAgent("planner", { stops: [...stops.values()] });
    setBusy(false);
    if (r.ok) setPlan(r.result); else setProblem(r);
  };
  const apply = () => {
    if (!plan) return;
    const pos = new Map(plan.output.route.map((r) => [r.householdId, r.order])), at = (hid: string) => pos.get(hid) ?? 999;
    const next = [...items.filter((p) => p.status !== "todo"), ...[...todo].sort((a, b) => at(a.householdId) - at(b.householdId) || a.order - b.order)].map((p, i) => ({ ...p, order: i + 1 }));
    patch({ planItems: next }); log("route.reordered", "plan", `${todo.length} stops put in a new order by a person`);
    toast.success(t("New route is in use.", "নতুন পথ চালু হয়েছে।"));
  };
  const toggle = (id: string) => {
    const p = planItems.find((x) => x.id === id); if (!p) return;
    const status = p.status === "done" ? "todo" as const : "done" as const;
    patch({ planItems: planItems.map((x) => (x.id === id ? { ...x, status } : x)) }); log(`route.${status}`, "plan", `${id}: marked ${status}`);
  };

  return (
    <Panel id="route" title={t("Today's route", "আজকের পথ")} desc={t(`${done} of ${items.length} done`, `${items.length}টির মধ্যে ${done}টি শেষ`)} action={<Button variant="outline" className="min-h-11" disabled={busy || !todo.length} onClick={() => void replan()}>{busy ? <LoaderCircle className="animate-spin" /> : <Route />}{t("Plan again", "আবার সাজান")}</Button>}>
      <div className="mb-3 empty:hidden"><AgentProblem result={problem} />
        {plan && <AgentCard title={t("Suggested order", "প্রস্তাবিত ক্রম")} run={plan.run} output={plan.output} approveLabel={t("Use this order", "এই ক্রম নিন")} onApprove={apply} onReject={() => setPlan(null)}>
          <p className="text-sm">{t(plan.output.summaryEn, plan.output.summaryBn)}</p>
          <ol className="space-y-1 text-sm">{plan.output.route.map((r) => <li key={r.householdId} className="flex flex-wrap gap-x-2"><span className="w-5 tabular-nums">{r.order}.</span><span className="font-medium">{r.label}</span><span className="text-muted-foreground">{r.mode === "boat" ? t("boat", "নৌকা") : t("foot", "হেঁটে")}, {r.etaMin} {t("min from start", "মিনিট শুরু থেকে")}</span></li>)}</ol>
        </AgentCard>}
      </div>
      {!items.length ? <EmptyState title={t("No stops today", "আজ কোনো বাড়ি নেই")} body={t("Add overdue doses to the route from Care schedule.", "সেবার সূচি থেকে বাকি ডোজ পথে যোগ করুন।")} /> : (
        <ol className="divide-y">
          {items.map((p) => {
            const m = memberOf(p.memberId), h = houseOf(p.householdId), boat = h?.access === "boat", isDone = p.status === "done";
            return (
              <li key={p.id} className="flex items-start gap-1 py-2">
                <button type="button" disabled={!canWrite} aria-pressed={isDone} aria-label={`${isDone ? t("Mark not done", "শেষ হয়নি") : t("Mark done", "শেষ")}: ${nameOf(m)}`} onClick={() => toggle(p.id)} className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-muted disabled:opacity-60">{isDone ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5 text-muted-foreground" />}</button>
                <button type="button" onClick={() => onOpen(p.memberId)} aria-current={p.memberId === memberId ? "true" : undefined} className={cn("min-h-11 min-w-0 flex-1 rounded-md px-2 py-1 text-left hover:bg-muted", p.memberId === memberId && "bg-accent")}>
                  <span className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground tabular-nums">{p.order}.</span><span className={cn("font-medium", isDone && "line-through")}>{nameOf(m)}</span><RiskBadge level={p.level} />{isDone && <Pill tone="teal">{t("Done", "শেষ")}</Pill>}{p.status === "moved" && <Pill tone="amber">{t("Moved", "সরানো")}</Pill>}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{t(p.reason, p.reasonBn)}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">{boat ? <Ship aria-hidden className="size-3.5" /> : <Footprints aria-hidden className="size-3.5" />}{boat ? t("By boat", "নৌকায়") : t("On foot", "হেঁটে")}, {t(h?.village ?? "", h?.villageBn ?? "")}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
