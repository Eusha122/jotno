/** Shared by the audit route, the page and the client runner. No server imports here. */
export const DOMAINS = ["Security", "Privacy", "Compliance", "Governance", "Responsible AI", "Data sovereignty", "Operations", "Risk"] as const;
export type Domain = (typeof DOMAINS)[number];
export type Severity = "pass" | "low" | "medium" | "high";
export interface Finding { id: string; domain: Domain; title: string; severity: Severity; evidence: string; remediation: string; owner: string }
export interface AuditReport { id: string; at: string; score: number; domains: { name: Domain; score: number }[]; findings: Finding[]; ms: number; scope: "full" | "server-only" }

export const POINTS: Record<Severity, number> = { pass: 100, low: 75, medium: 45, high: 0 };
const mean = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : 0);
export function buildReport(findings: Finding[], id: string, at: string, ms: number, scope: AuditReport["scope"]): AuditReport {
  const domains = DOMAINS.map((name) => ({ name, rows: findings.filter((f) => f.domain === name) })).filter((d) => d.rows.length).map((d) => ({ name: d.name, score: mean(d.rows.map((f) => POINTS[f.severity])) }));
  return { id, at, ms, scope, domains, findings, score: mean(domains.map((d) => d.score)) };
}

/** What each check does, in the order it is reported. `network` checks only run from the button. */
export const CHECK_LIST: { id: string; domain: Domain; title: string; how: string; network?: boolean }[] = [
  { id: "rls", domain: "Security", title: "Row level security on every table", how: "Parses the migration and looks for enable, force and a tenant policy for each created table." },
  { id: "headers", domain: "Security", title: "Security headers", how: "Requests the home page of this site and reads six response headers.", network: true },
  { id: "bundle", domain: "Security", title: "Secrets in browser files", how: "Downloads the home page and up to 15 script files, then scans for key patterns and for this server's own secret values. Matches are named, never printed.", network: true },
  { id: "session-secret", domain: "Security", title: "Demo session signing secret", how: "Checks whether the server signs cookies with a private secret or with the public demo constant." },
  { id: "rate-limit", domain: "Security", title: "Rate limiting", how: "Sends three calls to the limiter with a limit of two, and reports where its counters live." },
  { id: "demo-access", domain: "Security", title: "Public role switch", how: "Reports the open demo access that the evaluation needs." },
  { id: "masking", domain: "Privacy", title: "Names and phones masked by role", how: "Runs the masking functions on seeded people for all four roles, including a confidential record." },
  { id: "server-masking", domain: "Privacy", title: "Masking before data leaves the server", how: "Reports whether unmasked records reach the browser." },
  { id: "redaction", domain: "Privacy", title: "Personal data removed before model calls", how: "Tokenises a sample with a name, a phone, an email and an ID, checks nothing is left, then restores it." },
  { id: "consent", domain: "Privacy", title: "Consent before referral", how: "Counts stored consent records against open and closed referrals." },
  { id: "legal", domain: "Compliance", title: "Legal status of the map", how: "Reports laws and schedules that a person still has to verify." },
  { id: "clinical-review", domain: "Compliance", title: "Clinical review of the rules", how: "Looks for a signed clinical review in the documents." },
  { id: "chain", domain: "Governance", title: "Audit log cannot be changed unseen", how: "Verifies the hash chain, then edits one copy and deletes from another to prove both are detected." },
  { id: "model-cards", domain: "Governance", title: "Model card for every agent", how: "Looks for a section with a purpose and limits for each of the nine agents." },
  { id: "rbac", domain: "Governance", title: "Least privilege in the role matrix", how: "Checks that auditors cannot write, health workers cannot configure agents and admins cannot read patient names." },
  { id: "parity", domain: "Responsible AI", title: "Girl and boy Red-referral parity", how: "Runs the triage rules on matched cases: every under-five in the seed, same signs, sex swapped." },
  { id: "parity-live", domain: "Responsible AI", title: "Parity of the live model path", how: "Reports whether the model layer has had the same test." },
  { id: "golden", domain: "Responsible AI", title: "Golden case pass rate", how: "Runs the eval suite on the rules version of every agent." },
  { id: "hitl", domain: "Responsible AI", title: "People decide on drafts", how: "Counts approved, edited and rejected runs among those that need a person." },
  { id: "region", domain: "Data sovereignty", title: "Hosting region", how: "Compares the pinned region and the region this server reports with Singapore." },
  { id: "residency", domain: "Data sovereignty", title: "Model provider region", how: "Reports whether model calls can leave the hosting region." },
  { id: "health", domain: "Operations", title: "Database mode and service health", how: "Times a read from the active data store and reports its mode." },
  { id: "fallback", domain: "Operations", title: "Fallback rate", how: "Share of runs answered by rules because the model did not." },
  { id: "chain-anchor", domain: "Risk", title: "Outside copy of the audit log", how: "Reports whether the newest hash is stored anywhere the app cannot reach." },
];
