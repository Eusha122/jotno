"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import * as seed from "@/data/seed";
import { SEED_RUNS } from "@/data/seed-runs";
import type { Automation, AutomationRun, AuditEvent, DomainEvent, EventType, MemoryFact, Medicine, PlanItem, Referral, ReferralStatus, Role, StockMovement, SyncItem, Visit } from "@/types";
import { AGENT_NAMES, type AgentName, type AgentRun, type Autonomy } from "@/types/agents";
import { appendEvent } from "./audit";
import { evaluate } from "./automations";
import { DEFAULT_RBAC, type Permission, type RbacMatrix } from "./rbac";
import { canMove } from "./state-machine";

export type Lang = "bn" | "en";
export interface Alert { id: string; at: string; title: string; titleBn: string; href: string; level: "red" | "yellow"; read: boolean }
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();
const DEFAULT_AUTONOMY: Record<AgentName, Autonomy> = { scribe: "L1", triage: "L1", referral: "L1", care: "L2", planner: "L2", stock: "L2", reporter: "L1", copilot: "L1", guardian: "L3" };

function initial() {
  return {
    role: "chw" as Role, online: true, visits: seed.visits as Visit[], referrals: seed.referrals as Referral[], planItems: seed.planItems as PlanItem[], medicines: seed.medicines as Medicine[],
    stockMovements: seed.stockMovements as StockMovement[], syncQueue: seed.syncQueue as SyncItem[], automations: seed.automations as Automation[], automationRuns: seed.automationRuns as AutomationRun[],
    memoryFacts: seed.memoryFacts as MemoryFact[], audit: seed.auditSeed as AuditEvent[], runs: SEED_RUNS as AgentRun[],
    alerts: [
      { id: "al-1", at: "2026-12-17T02:40:00.000Z", title: "Referral r-003: no arrival after 2 h", titleBn: "রেফারেল r-003: ২ ঘণ্টায় পৌঁছায়নি", href: "/app/referrals", level: "red", read: false },
      { id: "al-2", at: "2026-12-17T01:10:00.000Z", title: "ORS: under 7 days left", titleBn: "ওরস্যালাইন: ৭ দিনের কম মজুদ", href: "/app/stock", level: "yellow", read: false },
    ] as Alert[],
    /** codes marked as given or done in the app, by member id, e.g. { "m-039": ["PENTA2"] } */
    careDone: {} as Record<string, string[]>,
    autonomy: DEFAULT_AUTONOMY, agentEnabled: Object.fromEntries(AGENT_NAMES.map((a) => [a, true])) as Record<AgentName, boolean>,
    flags: { autopilot: true, voice_input: true, daily_brief: true, live_model: true, red_team_box: true, dhis2_export: true } as Record<string, boolean>,
    rbac: DEFAULT_RBAC as RbacMatrix, /** keys: `referral:<id>` and `<memberId>:<purpose>` */
    consents: { "referral:r-001": true } as Record<string, boolean>,
  };
}
type Data = ReturnType<typeof initial>;
export interface StoreState extends Data {
  lang: Lang; hydrated: boolean;
  setLang: (l: Lang) => void; setRole: (r: Role) => void; reset: () => void;
  /** Generic setter for admin screens: patch any data slice. Call log() beside it. */
  patch: (p: Partial<Data>) => void;
  log: (action: string, entity: string, detail: string, severity?: AuditEvent["severity"], actor?: string) => AuditEvent;
  /** Going online also syncs the outbox. */
  setOnline: (v: boolean) => void;
  queue: (entity: string, entityId: string, op: SyncItem["op"], summary: string) => void;
  sync: () => number;
  resolveConflict: (id: string, choice: "mine" | "theirs" | Record<string, string>) => void;
  /** Saves, audits, queues when offline and fires automations (red: alert + referral draft; diarrhoea: cluster check). */
  saveVisit: (v: Omit<Visit, "id" | "tenantId" | "version" | "status"> & { id?: string }) => Visit;
  createReferral: (r: Pick<Referral, "memberId" | "facilityId" | "level" | "score" | "reason" | "transport">) => Referral;
  /** Goes through the state machine. An illegal move returns an error and is audited. */
  moveReferral: (id: string, to: ReferralStatus, o?: { by?: string; feedback?: string; refusedReason?: string }) => { ok: boolean; error?: string };
  moveStock: (medicineId: string, kind: StockMovement["kind"], qty: number, note: string) => void;
  markCareDone: (memberId: string, code: string, done: boolean) => void;
  emit: (type: EventType, payload: DomainEvent["payload"], id?: string) => AutomationRun[];
  addRun: (r: AgentRun) => void;
  decideRun: (id: string, d: AgentRun["decision"], note?: string) => void;
  addAlert: (a: Pick<Alert, "title" | "titleBn" | "href" | "level">) => void;
  readAlerts: () => void;
  upsertFact: (f: Omit<MemoryFact, "id" | "tenantId" | "at"> & { id?: string }) => void;
  deleteFact: (id: string) => void;
}
const ACTOR: Record<Role, string> = { chw: "Rahima Khatun", supervisor: "Shirin Akter", platform_admin: "Platform Admin", auditor: "Demo Auditor" };
const T = seed.TENANT_ID;

export const useStore = create<StoreState>()(persist((set, get) => ({
  ...initial(), lang: "en" as Lang, hydrated: false,
  setLang: (lang) => set({ lang }),
  setRole: (role) => { if (role !== get().role) set({ role }); },
  reset: () => set({ ...initial(), role: get().role }),
  patch: (p) => set(p as Partial<StoreState>),
  log: (action, entity, detail, severity = "info", actor) => {
    const s = get(), audit = appendEvent(s.audit, { tenantId: T, at: now(), actor: actor ?? ACTOR[s.role], role: actor ? "system" : s.role, action, entity, detail, severity });
    set({ audit }); return audit[audit.length - 1];
  },
  queue: (entity, entityId, op, summary) => set((s) => ({ syncQueue: [{ id: uid("sq"), tenantId: T, entity, entityId, op, queuedAt: now(), status: s.online ? "synced" : "pending", summary } as SyncItem, ...s.syncQueue].slice(0, 80) })),
  setOnline: (online) => {
    set({ online }); get().log(online ? "device.online" : "device.offline", "sync", online ? "Signal is back" : "Working offline: changes stay on this phone");
    if (online) get().sync();
  },
  sync: () => {
    const n = get().syncQueue.filter((q) => q.status === "pending").length;
    if (!get().online || !n) return 0;
    set((s) => ({ syncQueue: s.syncQueue.map((q) => (q.status === "pending" ? { ...q, status: "synced" as const } : q)), visits: s.visits.map((v) => (v.status === "confirmed" ? { ...v, status: "synced" as const } : v)) }));
    get().log("sync.completed", "sync", `${n} record(s) synced`); return n;
  },
  resolveConflict: (id, choice) => {
    const q = get().syncQueue.find((x) => x.id === id); if (!q) return;
    const picked: Record<string, string> = (choice === "mine" ? q.mine : choice === "theirs" ? q.theirs : choice) ?? {};
    set((s) => ({ syncQueue: s.syncQueue.map((x) => (x.id === id ? { ...x, status: s.online ? "synced" as const : "pending" as const } : x)), visits: s.visits.map((v) => {
        if (v.id !== q.entityId) return v;
        const bp = picked["Blood pressure"]?.match(/^(\d+)\/(\d+)/);
        return { ...v, version: v.version + 1, note: picked.Note ?? v.note, vitals: bp ? { ...v.vitals, systolic: +bp[1], diastolic: +bp[2] } : v.vitals };
      }) }));
    get().log("sync.conflict_resolved", q.entity, `${q.entityId}: ${typeof choice === "string" ? `kept ${choice === "mine" ? "this phone" : "the other phone"}` : "merged field by field"}`, "warn");
  },
  saveVisit: (v) => {
    const s = get(), old = v.id ? s.visits.find((x) => x.id === v.id) : undefined;
    const visit: Visit = { ...v, id: old?.id ?? uid("v"), tenantId: T, version: (old?.version ?? 0) + 1, status: s.online ? "synced" : "confirmed" };
    set({ visits: [visit, ...s.visits.filter((x) => x.id !== visit.id)], planItems: s.planItems.map((p) => (p.memberId === v.memberId ? { ...p, status: "done" as const } : p)) });
    get().queue("visit", visit.id, old ? "update" : "create", `${visit.type.toUpperCase()} visit, ${visit.level}`);
    get().log("visit.saved", "visit", `${visit.id} confirmed by the health worker, ${visit.level} ${visit.score}`, visit.level === "red" ? "warn" : "info");
    get().emit("visit.saved", { visitId: visit.id, level: visit.level, score: visit.score });
    if (visit.level === "red") get().emit("triage.red", { visitId: visit.id, memberId: visit.memberId, score: visit.score });
    if (visit.symptoms.includes("diarrhoea")) {
      const village = (hid: string) => seed.households.find((h) => h.id === hid)?.village, here = village(visit.householdId), cut = Date.parse(visit.date) - 48 * 3_600_000;
      const count = get().visits.filter((x) => x.symptoms.includes("diarrhoea") && Date.parse(x.date) >= cut && village(x.householdId) === here).length;
      if (here) get().emit("visits.diarrhoea_cluster", { village: here, count });
    }
    return visit;
  },
  createReferral: (r) => {
    const at = now(), ref: Referral = { ...r, id: uid("r"), tenantId: T, status: "draft", createdAt: at, updatedAt: at, feedback: null, refusedReason: null, history: [{ status: "draft", at, by: ACTOR[get().role] }] };
    set((s) => ({ referrals: [ref, ...s.referrals] }));
    get().queue("referral", ref.id, "create", `Referral draft, ${r.level}`); get().log("referral.drafted", "referral", `${ref.id}: ${r.reason}`, "warn");
    return ref;
  },
  moveReferral: (id, to, o = {}) => {
    const r = get().referrals.find((x) => x.id === id);
    if (!r) return { ok: false, error: "Referral not found" };
    if (!canMove(r.status, to)) { get().log("referral.illegal_transition", "referral", `${id}: ${r.status} to ${to} rejected`, "warn"); return { ok: false, error: `A ${r.status} referral cannot move to ${to}` }; }
    if (to === "sent" && !get().consents[`referral:${id}`]) { get().log("referral.no_consent", "referral", `${id}: sending stopped, no consent recorded`, "warn"); return { ok: false, error: "Consent is not recorded. Open the referral, ask the patient, then send. In an emergency call 999." }; }
    const at = now();
    set((s) => ({ referrals: s.referrals.map((x) => (x.id !== id ? x : {
      ...x, status: to, updatedAt: at, feedback: o.feedback ?? x.feedback, refusedReason: to === "refused" ? o.refusedReason ?? "No reason given" : to === "draft" ? null : x.refusedReason,
      history: [...x.history, { status: to, at, by: o.by ?? ACTOR[s.role] }],
    })) }));
    get().queue("referral", id, "update", `Referral ${to}`); get().log(`referral.${to}`, "referral", `${id}: ${r.status} to ${to}`, to === "refused" ? "warn" : "info");
    if (to === "sent") get().emit("referral.sent", { referralId: id, score: r.score });
    return { ok: true };
  },
  moveStock: (medicineId, kind, qty, note) => {
    const sign = kind === "receive" ? 1 : kind === "request" ? 0 : -1;
    set((s) => ({ medicines: s.medicines.map((m) => (m.id === medicineId ? { ...m, onHand: Math.max(0, m.onHand + sign * qty) } : m)), stockMovements: [{ id: uid("sm"), tenantId: T, medicineId, kind, qty, at: now(), by: ACTOR[s.role], note }, ...s.stockMovements] }));
    get().queue("stock", medicineId, "update", `${kind} ${qty}`); get().log(`stock.${kind}`, "stock", `${medicineId}: ${qty} · ${note}`);
  },
  markCareDone: (memberId, code, done) => {
    set((s) => { const cur = s.careDone[memberId] ?? []; return { careDone: { ...s.careDone, [memberId]: done ? [...new Set([...cur, code])] : cur.filter((c) => c !== code) } }; });
    get().queue("care", memberId, "update", `${code} ${done ? "done" : "undone"}`); get().log(done ? "care.done" : "care.undone", "care", `${memberId}: ${code}`);
  },
  emit: (type, payload, id) => {
    const ev: DomainEvent = { id: id ?? `${type}:${Object.values(payload).join(":")}`, type, tenantId: T, at: now(), payload };
    const out = evaluate(ev, get().automations, get().automationRuns); if (!out.length) return [];
    const ran = out.filter((x) => x.run.result === "executed");
    set((s) => ({ automationRuns: [...out.map((x) => x.run), ...s.automationRuns].slice(0, 200), automations: s.automations.map((a) => (ran.some((x) => x.rule.id === a.id) ? { ...a, runs: a.runs + 1 } : a)) }));
    const red = type === "triage.red";
    for (const { rule } of ran) {
      get().log("automation.executed", "automation", `${rule.name} (${ev.id})`, "info", "Automation engine");
      for (const act of rule.actions) {
        if (act === "alert_supervisor") get().addAlert({ title: red ? `Red case, score ${payload.score}: act now` : `${rule.name}: ${payload.referralId ?? "check the board"}`, titleBn: red ? `লাল কেস, স্কোর ${payload.score}: এখনই ব্যবস্থা নিন` : rule.nameBn, href: "/app/referrals", level: "red" });
        if (act === "cluster_alert") get().addAlert({ title: `${payload.count} diarrhoea cases in ${payload.village} in 48 h`, titleBn: `৪৮ ঘণ্টায় ${payload.village} গ্রামে ${payload.count}টি ডায়রিয়া`, href: "/app/reports", level: "red" });
        if (act === "draft_referral" && typeof payload.memberId === "string" && !get().referrals.some((r) => r.memberId === payload.memberId && !["closed", "refused"].includes(r.status))) {
          const hh = seed.households.find((h) => h.id === seed.members.find((m) => m.id === payload.memberId)?.householdId);
          get().createReferral({ memberId: payload.memberId, facilityId: "f-uhc", level: "red", score: Number(payload.score), reason: "Danger sign found at visit", transport: hh?.access === "boat" ? "boat" : "van" });
        }
        if (act === "request_stock") get().moveStock(String(payload.medicineId ?? "md-ors"), "request", Number(payload.qty ?? 120), "Automatic request");
        if (act === "add_to_route" && typeof payload.memberId === "string" && !get().planItems.some((p) => p.memberId === payload.memberId)) {
          const m = seed.members.find((x) => x.id === payload.memberId);
          if (m) set((s) => ({ planItems: [...s.planItems, { id: uid("pl"), tenantId: T, chwId: seed.DEMO_CHW, householdId: m.householdId, memberId: m.id, order: s.planItems.length + 1, reason: `Dose overdue ${payload.daysOverdue} days`, reasonBn: "টিকা বাকি", level: "yellow", status: "todo" }] }));
        }
      }
    }
    return out.map((x) => x.run);
  },
  addRun: (r) => set((s) => ({ runs: [r, ...s.runs].slice(0, 250) })),
  decideRun: (id, d, note) => {
    const r = get().runs.find((x) => x.id === id);
    set((s) => ({ runs: s.runs.map((x) => (x.id === id ? { ...x, decision: d } : x)) })); get().log(`ai.${d}`, r?.agent ?? "agent", note ?? `${id}: ${d} by a person`);
    if (d === "edited" && note) get().upsertFact({ scope: "episodic", subject: r?.agent ?? "agent", fact: note, source: "Edited output", confidence: 0.9 });
  },
  addAlert: (a) => set((s) => ({ alerts: [{ ...a, id: uid("al"), at: now(), read: false }, ...s.alerts].slice(0, 30) })),
  readAlerts: () => set((s) => ({ alerts: s.alerts.map((a) => ({ ...a, read: true })) })),
  upsertFact: (f) => {
    const row: MemoryFact = { ...f, id: f.id ?? uid("mf"), tenantId: T, at: now() };
    set((s) => ({ memoryFacts: [row, ...s.memoryFacts.filter((x) => x.id !== row.id)] })); get().log("memory.saved", "memory", f.subject);
  },
  deleteFact: (id) => { set((s) => ({ memoryFacts: s.memoryFacts.filter((x) => x.id !== id) })); get().log("memory.deleted", "memory", id, "warn"); },
}), {
  name: "jotno-demo-v1", storage: createJSONStorage(() => localStorage), skipHydration: true,
  partialize: (s) => Object.fromEntries(Object.entries(s).filter(([k, v]) => typeof v !== "function" && k !== "hydrated" && k !== "role")) as unknown as StoreState,
}));

/** Inline bilingual text: const t = useT(); t("Today's route", "আজকের পথ") */
export function useT() { const lang = useStore((s) => s.lang); return (en: string, bn: string) => (lang === "bn" ? bn : en); }
export const useCan = (p: Permission) => useStore((s) => s.rbac[s.role]?.includes(p) ?? false);
