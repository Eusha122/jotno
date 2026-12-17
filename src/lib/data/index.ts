import "server-only";
import { TENANT_ID } from "@/data/seed";
import { MemoryRepo } from "./memory";
import type { Repo } from "./repo";
import { supabaseFromEnv } from "./supabase";
export type { Repo } from "./repo";
const memory = new MemoryRepo();
let chosen: Promise<Repo> | null = null;
/** Supabase when its env vars exist and it answers within 2.5 s, otherwise the seeded in-memory store. */
export function getRepo(): Promise<Repo> {
  return (chosen ??= (async () => {
    const sb = supabaseFromEnv(TENANT_ID);
    if (!sb) return memory;
    try {
      const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/households?select=id&limit=1`, { headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` }, signal: AbortSignal.timeout(2500) });
      return r.ok ? sb : memory;
    } catch { return memory; }
  })());
}
