// Writes src/data/provenance.json: the prompt, its SHA-256 and the commit timeline. Run before every deploy,
// because hosted builds have no git history. Only commit hash, time and subject are stored.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";

// Change these by hand if more prompts were used. They are a declaration, not something git can prove.
const PROMPTS = 1, FOLLOW_UP_PROMPTS = 0;

const promptText = fs.readFileSync("MASTER_PROMPT.md", "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const started = fs.existsSync(".build-start") ? Number(fs.readFileSync(".build-start", "utf8").trim()) : NaN;
const now = Date.now();
let commits = [];
try {
  commits = execFileSync("git", ["log", "--reverse", "--date=iso-strict", "--pretty=format:%h%x09%cI%x09%s"], { encoding: "utf8" })
    .split("\n").filter(Boolean).map((l) => { const [hash, at, ...s] = l.split("\t"); return { hash, at: new Date(at).toISOString(), subject: s.join(" ") }; });
} catch { console.warn("git log is not available: the commit list is empty"); }

const out = {
  promptSha256: createHash("sha256").update(promptText, "utf8").digest("hex"),
  promptChars: promptText.length,
  promptWords: promptText.split(/\s+/).filter(Boolean).length,
  startedAt: Number.isFinite(started) ? new Date(started).toISOString() : null,
  generatedAt: new Date(now).toISOString(),
  buildMinutes: Number.isFinite(started) ? Math.round((now - started) / 60_000) : null,
  prompts: PROMPTS, followUpPrompts: FOLLOW_UP_PROMPTS,
  commits, repo: "https://github.com/Eusha122/jotno", promptText,
};
fs.writeFileSync("src/data/provenance.json", JSON.stringify(out, null, 1) + "\n");
console.log(`provenance.json: ${out.promptWords} words, ${commits.length} commit(s), ${out.buildMinutes} min, sha256 ${out.promptSha256.slice(0, 12)}`);
