// node scripts/smoke.mjs [baseUrl]: every registered route must answer 200 (3xx for the demo routes)
import fs from "node:fs";
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const paths = [...fs.readFileSync("src/lib/routes.ts", "utf8").matchAll(/path: "([^"]+)"/g)].map((m) => m[1]).concat("/?kiosk=1", "/api/cron/daily-brief");
let bad = 0;
const rows = await Promise.all(paths.map(async (p) => {
  const t = Date.now();
  try {
    const r = await fetch(base + p, { redirect: "manual" }), body = await r.text(), demo = p.startsWith("/demo-");
    const pass = demo ? r.status >= 300 && r.status < 400 && (r.headers.get("set-cookie") ?? "").includes("demo_session") : r.status === 200;
    if (!pass) bad++;
    return { path: p, status: r.status, pass, ms: Date.now() - t, kb: Math.round(body.length / 1024) };
  } catch (e) { bad++; return { path: p, status: String(e.message), pass: false, ms: Date.now() - t, kb: 0 }; }
}));
console.table(rows);
console.log(bad ? bad + " route(s) failed" : "All " + rows.length + " routes pass");
process.exit(bad ? 1 : 0);
