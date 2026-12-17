// Bundles files that server code needs at runtime (prompts, SQL, docs) into one committed JSON file.
import fs from "node:fs";
import path from "node:path";
const read = (dir, ext) => (fs.existsSync(dir) ? Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith(ext)).sort().map((f) => [path.basename(f, ext), fs.readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n")])) : {});
const out = { prompts: read("src/ai/prompts", ".md"), migrations: read("supabase/migrations", ".sql"), docs: read("docs", ".md") };
fs.writeFileSync("src/data/generated.json", JSON.stringify(out, null, 1) + "\n");
console.log("generated.json:", Object.entries(out).map(([k, v]) => k + " " + Object.keys(v).length).join(", "));
