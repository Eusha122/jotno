import type { AuditEvent, Facility, Household, KbChunk, Medicine, Member, Pregnancy, Referral, Visit } from "@/types";
import type { AgentRun } from "@/types/agents";
import type { AuditDraft } from "@/lib/audit";
export interface Repo {
  readonly mode: "memory" | "supabase";
  households(): Promise<Household[]>; members(): Promise<Member[]>; pregnancies(): Promise<Pregnancy[]>; visits(limit?: number): Promise<Visit[]>;
  referrals(): Promise<Referral[]>; facilities(): Promise<Facility[]>; medicines(): Promise<Medicine[]>;
  saveVisit(v: Visit): Promise<Visit>; saveReferral(r: Referral): Promise<Referral>;
  runs(limit?: number): Promise<AgentRun[]>; addRun(r: AgentRun): Promise<void>;
  audit(limit?: number): Promise<AuditEvent[]>; addAudit(d: AuditDraft): Promise<AuditEvent>;
  searchKb(query: string, k?: number): Promise<{ chunk: KbChunk; score: number }[]>;
}
