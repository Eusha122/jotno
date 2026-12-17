import { AUDIT_TENANT, ownOrigin, runAudit } from "@/app/audit/checks";
import { getRepo } from "@/lib/data";
import { fail, ok, rateLimit } from "@/lib/http";
import { getSessionOrDemo } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 15;
/** Runs the global audit on the live app and records that it ran. */
export async function POST(req: Request) {
  if (!rateLimit(req, 12)) return fail("Too many audits. Wait a minute and try again.", 429);
  const report = await runAudit(ownOrigin(req.headers)), { role } = await getSessionOrDemo(), repo = await getRepo();
  await repo.addAudit({ tenantId: AUDIT_TENANT, at: report.at, actor: "Global audit", role, action: "audit.run", entity: "audit", detail: `Score ${report.score}, ${report.findings.filter((f) => f.severity !== "pass").length} open findings`, severity: "info" });
  return ok(report);
}
