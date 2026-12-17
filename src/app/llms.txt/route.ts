import { ROUTES } from "@/lib/routes";
export function GET() { return new Response(ROUTES.map((r) => r.path + ": " + r.desc).join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } }); }
