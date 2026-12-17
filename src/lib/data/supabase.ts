import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuditEvent, Facility, Household, Medicine, Member, Pregnancy, Referral, Visit } from "@/types";
import type { AgentRun } from "@/types/agents";
import type { AuditDraft } from "@/lib/audit";
import type { Repo } from "./repo";
import { MemoryRepo } from "./memory";

/** Every table stores the validated entity in `data` (jsonb) beside its indexed columns. Any failed call falls back to the seeded store. */
export class SupabaseRepo implements Repo {
  readonly mode = "supabase" as const;
  private local = new MemoryRepo();
  constructor(private db: SupabaseClient, private tenantId: string) {}
  private async list<T>(table: string, fallback: () => Promise<T[]>, limit = 1000): Promise<T[]> {
    const { data, error } = await this.db.from(table).select("data").eq("tenant_id", this.tenantId).order("created_at", { ascending: false }).limit(limit);
    return error || !data?.length ? fallback() : data.map((r) => r.data as T);
  }
  private async put(table: string, id: string, data: unknown) { await this.db.from(table).upsert({ id, tenant_id: this.tenantId, data }); }
  households() { return this.list<Household>("households", () => this.local.households()); }
  members() { return this.list<Member>("members", () => this.local.members()); }
  pregnancies() { return this.list<Pregnancy>("pregnancies", () => this.local.pregnancies()); }
  visits(limit = 400) { return this.list<Visit>("visits", () => this.local.visits(limit), limit); }
  referrals() { return this.list<Referral>("referrals", () => this.local.referrals()); }
  facilities() { return this.list<Facility>("facilities", () => this.local.facilities()); }
  medicines() { return this.list<Medicine>("medicines", () => this.local.medicines()); }
  async saveVisit(v: Visit) { await this.put("visits", v.id, v); return this.local.saveVisit(v); }
  async saveReferral(r: Referral) { await this.put("referrals", r.id, r); return this.local.saveReferral(r); }
  runs(limit = 200) { return this.list<AgentRun>("agent_runs", () => this.local.runs(limit), limit); }
  async addRun(r: AgentRun) { await this.local.addRun(r); await this.put("agent_runs", r.id, r); }
  audit(limit = 500): Promise<AuditEvent[]> { return this.local.audit(limit); }
  async addAudit(d: AuditDraft) { const e = await this.local.addAudit(d); await this.db.from("audit_events").insert({ tenant_id: this.tenantId, data: e, prev_hash: e.prevHash, hash: e.hash }); return e; }
  searchKb(q: string, k = 4) { return this.local.searchKb(q, k); }
}
export function supabaseFromEnv(tenantId: string): SupabaseRepo | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? new SupabaseRepo(createClient(url, key, { auth: { persistSession: false } }), tenantId) : null;
}
