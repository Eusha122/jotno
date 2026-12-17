import type { AuditEvent } from "@/types";
import { sha256 } from "./sha256";

export const GENESIS = "0".repeat(64);
export type AuditDraft = Omit<AuditEvent, "seq" | "id" | "prevHash" | "hash">;

const body = (e: Omit<AuditEvent, "hash" | "prevHash">) =>
  JSON.stringify([e.seq, e.id, e.tenantId, e.at, e.actor, e.role, e.action, e.entity, e.detail, e.severity]);
export const hashEvent = (prevHash: string, e: Omit<AuditEvent, "hash" | "prevHash">) => sha256(prevHash + body(e));

/** Append-only: returns a new array with the event chained on the end. */
export function appendEvent(chain: AuditEvent[], draft: AuditDraft): AuditEvent[] {
  const last = chain[chain.length - 1];
  const seq = (last?.seq ?? 0) + 1, prevHash = last?.hash ?? GENESIS;
  const e = { ...draft, seq, id: `aud-${String(seq).padStart(5, "0")}` };
  return [...chain, { ...e, prevHash, hash: hashEvent(prevHash, e) }];
}
export function verifyChain(chain: AuditEvent[]): { valid: boolean; checked: number; brokenAt: number | null } {
  let prev = chain[0]?.prevHash ?? GENESIS;
  for (const e of chain) {
    if (e.prevHash !== prev || hashEvent(prev, e) !== e.hash) return { valid: false, checked: chain.length, brokenAt: e.seq };
    prev = e.hash;
  }
  return { valid: true, checked: chain.length, brokenAt: null };
}
