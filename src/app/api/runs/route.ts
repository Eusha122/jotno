import { getRepo } from "@/lib/data";
import { fail, ok, rateLimit } from "@/lib/http";

export const dynamic = "force-dynamic";
/** Public on purpose: run inputs are stored already redacted, and the demo holds synthetic data only. */
export async function GET(req: Request) {
  if (!rateLimit(req, 60)) return fail("Too many requests. Wait a minute and try again.", 429);
  const repo = await getRepo(), [runs, audit] = await Promise.all([repo.runs(100), repo.audit(100)]);
  return ok({ mode: repo.mode, runs, audit });
}
