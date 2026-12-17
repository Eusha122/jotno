import { fail, ok, rateLimit } from "@/lib/http";
import { judgeReport } from "./report";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  if (!rateLimit(req, 60)) return fail("Too many requests. Try again in a minute.", 429);
  return ok(await judgeReport());
}
