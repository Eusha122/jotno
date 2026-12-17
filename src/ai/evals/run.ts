/** npm run eval            rules only, deterministic
 *  node --env-file=.env.local --import tsx src/ai/evals/run.ts --live [--agent=triage]   uses the model */
import { AGENT_NAMES, type AgentName } from "@/types/agents";
import { runEvals } from "./suite";

async function main() {
  const live = process.argv.includes("--live"), agent = process.argv.find((a) => a.startsWith("--agent="))?.slice(8) as AgentName | undefined;
  const rows = await runEvals({ live, agent });
  for (const r of rows) console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.id.padEnd(13)} ${String(r.ms).padStart(5)} ms  ${r.name}${r.pass && !live ? "" : `  [${r.detail}]`}`);
  console.log(`\n${live ? "Live model" : "Rules"} pass rate by agent`);
  for (const a of AGENT_NAMES) { const x = rows.filter((r) => r.agent === a); if (x.length) console.log(`  ${a.padEnd(10)} ${x.filter((r) => r.pass).length}/${x.length}`); }
  const ok = rows.filter((r) => r.pass).length;
  console.log(`  ${"total".padEnd(10)} ${ok}/${rows.length} (${Math.round((ok / rows.length) * 100)}%)`);
  process.exit(ok === rows.length ? 0 : 1);
}
void main();
