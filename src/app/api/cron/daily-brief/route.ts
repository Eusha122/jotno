import { createHash, timingSafeEqual } from "node:crypto";
import { reporterFallback, stockFallback } from "@/ai/fallbacks/operations";
import { reporterInput, stockInput, villagesBn } from "@/components/dashboard/metrics";
import { TENANT_ID, medicines as seedMedicines, visits as seedVisits } from "@/data/seed";
import { DEMO_TODAY } from "@/lib/clock";
import { getRepo } from "@/lib/data";
import { fail, ok, rateLimit } from "@/lib/http";
import type { Medicine, Visit } from "@/types";

export const dynamic = "force-dynamic";

function buildBrief(visits: Visit[], medicines: Medicine[], source: "register" | "public demo copy") {
  const report = reporterFallback(reporterInput(visits)), stock = stockFallback(stockInput(medicines)), need = stock.items.filter((x) => x.action !== "ok");
  const nameBn = (id: string) => medicines.find((m) => m.id === id)?.nameBn ?? id;
  return {
    date: DEMO_TODAY, titleEn: `Daily brief: ${report.titleEn.replace("Report", "report")}`,
    bodyEn: `${report.bodyEn} Stock: ${need.length ? need.map((x) => `${x.name} (${x.action === "discard" ? "expired, do not use" : `${x.daysLeft} days left`})`).join(", ") : "every item has enough"}.`,
    bodyBn: `${villagesBn(report.bodyBn)} মজুদে ব্যবস্থা দরকার: ${need.length ? need.map((x) => nameBn(x.medicineId)).join(", ") : "কিছু নেই"}।`,
    clusters: report.clusters, stock: need, totals: report.totals, generatedBy: `rules (Reporter and Stock agents), ${source}`,
  };
}
let cached: ReturnType<typeof buildBrief> | null = null;
const publicBrief = () => (cached ??= buildBrief(seedVisits, seedMedicines, "public demo copy"));
const digest = (s: string) => createHash("sha256").update(s).digest();

/** Vercel Cron calls this once a day. Without a valid secret a visitor gets the cached demo brief, with no side effects. */
export async function GET(req: Request) {
  if (!rateLimit(req, 60)) return fail("Too many requests. Try again in a minute.", 429);
  const secret = process.env.CRON_SECRET;
  const trusted = secret ? timingSafeEqual(digest(req.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`)) : req.headers.has("x-vercel-cron");
  if (secret && !trusted) return ok(publicBrief());
  try {
    const repo = await getRepo(), [visits, medicines] = await Promise.all([repo.visits(), repo.medicines()]), brief = buildBrief(visits, medicines, "register");
    if (trusted) await repo.addAudit({ tenantId: TENANT_ID, at: new Date().toISOString(), actor: "Daily brief cron", role: "system", action: "cron.daily_brief", entity: "report", detail: `${brief.totals.visits} visits, ${brief.clusters.length} cluster signal(s)`, severity: "info" });
    return ok(brief);
  } catch {
    return ok(publicBrief());
  }
}
