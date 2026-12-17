import { runEvals } from "@/ai/evals/suite";
import { fail, ok, rateLimit } from "@/lib/http";
import { AGENT_NAMES } from "@/types/agents";

export const dynamic = "force-dynamic";
/** Runs the golden cases on the rules. No model call, so it is free and repeatable. */
export async function GET(req: Request) {
  if (!rateLimit(req, 20)) return fail("Too many requests. Wait a minute and try again.", 429);
  const results = await runEvals(), passed = results.filter((r) => r.pass).length;
  const byAgent = AGENT_NAMES.map((agent) => { const a = results.filter((r) => r.agent === agent), p = a.filter((r) => r.pass).length; return { agent, total: a.length, passed: p, passRate: a.length ? p / a.length : 0 }; });
  return ok({ mode: "rules", ranAt: new Date().toISOString(), total: results.length, passed, passRate: results.length ? passed / results.length : 0, byAgent, results });
}
