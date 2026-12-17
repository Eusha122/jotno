// node --env-file=.env.local --import tsx scripts/seed-supabase.mjs
// Applies supabase/migrations/0001_init.sql and loads the synthetic seed. Does nothing without DATABASE_URL.
import fs from "node:fs";
import pg from "pg";
const url = process.env.DATABASE_URL;
if (!url) { console.log("No DATABASE_URL: the app stays on the in-memory store."); process.exit(0); }
const seed = await import("../src/data/seed.ts"), { KB } = await import("../src/data/kb.ts");
const db = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
try {
  await db.connect();
  await db.query(fs.readFileSync("supabase/migrations/0001_init.sql", "utf8"));
  const tables = { households: seed.households, members: seed.members, pregnancies: seed.pregnancies, vaccinations: seed.vaccinations, visits: seed.visits, referrals: seed.referrals, facilities: seed.facilities, medicines: seed.medicines, stock_movements: seed.stockMovements };
  for (const [table, rows] of Object.entries(tables)) {
    for (let i = 0; i < rows.length; i += 200) {
      const part = rows.slice(i, i + 200), v = part.flatMap((r) => [r.id, r.tenantId, JSON.stringify(r)]);
      await db.query(`insert into ${table} (id, tenant_id, data) values ${part.map((_, k) => `($${k * 3 + 1},$${k * 3 + 2},$${k * 3 + 3})`).join(",")} on conflict (id) do update set data = excluded.data`, v);
    }
    console.log(table, rows.length);
  }
  console.log("Seed loaded.", KB.length, "knowledge chunks are served from the local index until embeddings are added.");
} catch (e) { console.error("Supabase step failed, the app stays on the in-memory store:", e.message); process.exitCode = 1; } finally { await db.end().catch(() => undefined); }
