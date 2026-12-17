import * as seed from "@/data/seed";
import { KB, searchLocal } from "@/data/kb";
import { SEED_RUNS } from "@/data/seed-runs";
import { appendEvent, type AuditDraft } from "@/lib/audit";
import type { AuditEvent, Referral, Visit } from "@/types";
import type { AgentRun } from "@/types/agents";
import type { Repo } from "./repo";

/** Seeded, per-instance store. Kept on globalThis so it survives hot reloads and is shared by route handlers. */
type Box = { visits: Visit[]; referrals: Referral[]; runs: AgentRun[]; audit: AuditEvent[] };
const g = globalThis as unknown as { __jotno?: Box };
const box = (g.__jotno ??= { visits: [...seed.visits], referrals: [...seed.referrals], runs: [...SEED_RUNS], audit: [...seed.auditSeed] });
const upsert = <T extends { id: string }>(list: T[], x: T) => { const i = list.findIndex((y) => y.id === x.id); if (i >= 0) list[i] = x; else list.unshift(x); return x; };

export class MemoryRepo implements Repo {
  readonly mode = "memory" as const;
  async households() { return seed.households; }
  async members() { return seed.members; }
  async pregnancies() { return seed.pregnancies; }
  async visits(limit = 400) { return box.visits.slice(0, limit); }
  async referrals() { return box.referrals; }
  async facilities() { return seed.facilities; }
  async medicines() { return seed.medicines; }
  async saveVisit(v: Visit) { return upsert(box.visits, v); }
  async saveReferral(r: Referral) { return upsert(box.referrals, r); }
  async runs(limit = 200) { return box.runs.slice(0, limit); }
  async addRun(r: AgentRun) { box.runs.unshift(r); if (box.runs.length > 600) box.runs.length = 600; }
  async audit(limit = 500) { return box.audit.slice(-limit); }
  async addAudit(d: AuditDraft) { box.audit = appendEvent(box.audit, d); if (box.audit.length > 1500) box.audit = box.audit.slice(-1000); return box.audit[box.audit.length - 1]; }
  async searchKb(q: string, k = 4) { return searchLocal(q, k, KB); }
}
