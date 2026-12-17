import { MODEL_ID, aiMode, hasKey } from "@/ai/core/run";
import { getRepo } from "@/lib/data";
import { ok } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET() {
  const t0 = Date.now(), repo = await getRepo(), runs = (await repo.runs(200)).filter((r) => r.origin !== "seed");
  const errors = runs.filter((r) => r.fallbackReason && /error|timeout|quota|rejected/.test(r.fallbackReason)).length;
  return ok({
    status: "ok", time: new Date().toISOString(), region: process.env.VERCEL_REGION ?? "local", commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    db: { mode: repo.mode, note: repo.mode === "memory" ? "Seeded in-memory store, per server instance" : "Supabase Postgres" },
    ai: { mode: aiMode(), model: MODEL_ID, keyPresent: hasKey(), liveRuns: runs.length, fallbackRuns: runs.filter((r) => r.fallback).length, errorRate: runs.length ? +(errors / runs.length).toFixed(3) : 0 },
    latencyMs: Date.now() - t0,
  });
}
