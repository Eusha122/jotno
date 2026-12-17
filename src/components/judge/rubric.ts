/** The official rubric, mapped to evidence pages and to real self-checks. Shared by /api/judge, /judge.json, Judge Mode and llms.txt. */
export type GroupId = "prompt" | "usability" | "governance";
export const GROUPS: { id: GroupId; title: string; weight: number }[] = [
  { id: "prompt", title: "Prompt Quality & Product Generation", weight: 60 },
  { id: "usability", title: "Usability, Navigation & Functional Experience", weight: 20 },
  { id: "governance", title: "Documentation, Governance, Admin, Data, Security & Audit", weight: 20 },
];
export type CheckName =
  | "promptHash" | "rolesSeeded" | "scribeReadsBangla" | "salmaIsRed" | "careAndReferral" | "edgeCases" | "nineAgents" | "floodStory"
  | "knowledgeCites" | "automationsOnce" | "memoryFacts" | "tenantsAndPlans"
  | "sessions" | "routeRegistry" | "tourLinks" | "bilingual" | "offlineRules" | "seedCounts"
  | "docsPresent" | "rbac" | "rowSecurity" | "guardian" | "auditChain" | "privacyAndFairness" | "deployment";
export interface Criterion {
  id: string; group: GroupId; title: string; promptSections: string;
  evidence: { label: string; href: string }[]; claim: string; check: CheckName;
}
export const RUBRIC: Criterion[] = [
  { id: "prompt-traceability", group: "prompt", title: "Prompt quality and traceability", promptSections: "§0, §4.4, §20", check: "promptHash",
    claim: "The whole prompt is published and its fingerprint matches.", evidence: [{ label: "Prompt to product", href: "/prompt" }, { label: "Build provenance", href: "/prompt#provenance" }] },
  { id: "vision-users", group: "prompt", title: "Vision, problem and users", promptSections: "§1.1, §1.2, §1.3", check: "rolesSeeded",
    claim: "One clear user, Rahima, plus a supervisor, an admin and an auditor, each with a working role.", evidence: [{ label: "Problem", href: "/presentation#problem" }, { label: "People", href: "/presentation#personas" }] },
  { id: "voice-visit", group: "prompt", title: "Bangla note to structured visit", promptSections: "§1.5, §1.6", check: "scribeReadsBangla",
    claim: "A Bangla or Banglish note becomes register fields with a confidence for each.", evidence: [{ label: "Visits", href: "/app/visits" }] },
  { id: "triage", group: "prompt", title: "Danger-sign triage with reasons", promptSections: "§1.5, §1.6, §1.7", check: "salmaIsRed",
    claim: "Salma scores 96 Red, with reasons and hotlines. Urgency can go up, never down.", evidence: [{ label: "Salma's case", href: "/app/triage?case=salma" }] },
  { id: "care-referral", group: "prompt", title: "Care calendar and referral loop", promptSections: "§1.5", check: "careAndReferral",
    claim: "Overdue doses are found by date, and a referral can only follow legal steps.", evidence: [{ label: "Care schedule", href: "/app/care" }, { label: "Referral board", href: "/app/referrals" }] },
  { id: "edge-cases", group: "prompt", title: "Real-world edge cases", promptSections: "§1.8", check: "edgeCases",
    claim: "Typing errors, unknown birth dates, twins, expired stock and refusals are handled.", evidence: [{ label: "Offline & sync", href: "/app/sync" }, { label: "Stock", href: "/app/stock" }] },
  { id: "agents", group: "prompt", title: "AI-native agents with versioned prompts", promptSections: "§1.6, §5", check: "nineAgents",
    claim: "Nine agents, each with its own versioned prompt.", evidence: [{ label: "Agent mesh", href: "/architecture#mesh" }, { label: "AI harness", href: "/harness" }] },
  { id: "autopilot", group: "prompt", title: "Agents working together", promptSections: "§1.7, §4.1", check: "floodStory",
    claim: "The flood-day simulation rests on the same rules and data as the app.", evidence: [{ label: "Autopilot", href: "/app/autopilot?play=1" }, { label: "Sequence diagram", href: "/architecture#sequence" }] },
  { id: "knowledge-memory", group: "prompt", title: "Knowledge with citations", promptSections: "§6", check: "knowledgeCites",
    claim: "Protocol answers point to the passage they came from.", evidence: [{ label: "Learn", href: "/app/learn" }, { label: "Knowledge base", href: "/data#kb" }] },
  { id: "memory", group: "prompt", title: "Memory people can see and correct", promptSections: "§6", check: "memoryFacts",
    claim: "Patient, organisation and past-decision facts carry a source and a confidence.", evidence: [{ label: "Memory", href: "/app/memory" }] },
  { id: "automation", group: "prompt", title: "Workflow automation", promptSections: "§7", check: "automationsOnce",
    claim: "Five rules react to events, and the same event never fires a rule twice.", evidence: [{ label: "Automations", href: "/app/automations" }] },
  { id: "business", group: "prompt", title: "Business model and global scale", promptSections: "§1.10, §14", check: "tenantsAndPlans",
    claim: "Pricing, rollout and protocol packs for other countries are set out with stated assumptions.", evidence: [{ label: "Pitch deck", href: "/pitchdeck" }, { label: "Scaling plan", href: "/architecture#scale" }] },

  { id: "access", group: "usability", title: "Public access and one-click demos", promptSections: "§3, §19", check: "sessions",
    claim: "No login wall. Demo sessions are signed, and a forged one is refused.", evidence: [{ label: "Try as user", href: "/demo-user" }, { label: "Try as admin", href: "/demo-admin" }] },
  { id: "navigation", group: "usability", title: "Navigation and required pages", promptSections: "§3", check: "routeRegistry",
    claim: "Every required page is in one registry that feeds the menu, the hub, the sitemap and the smoke test.", evidence: [{ label: "Judge Hub", href: "/" }] },
  { id: "walkthrough", group: "usability", title: "Guided walkthrough", promptSections: "§1.7, §4.3", check: "tourLinks",
    claim: "A five-step tour covers the main story without help from us.", evidence: [{ label: "Start the tour", href: "/app?tour=1" }, { label: "Quick start", href: "/docs#quick-start" }] },
  { id: "language", group: "usability", title: "Bangla and English", promptSections: "§1.2, §16", check: "bilingual",
    claim: "App pages, triage reasons and protocol notes exist in both languages.", evidence: [{ label: "Today", href: "/app" }, { label: "Learn", href: "/app/learn" }] },
  { id: "offline", group: "usability", title: "Works with no signal or AI key", promptSections: "§0.4, §1.5, §5", check: "offlineRules",
    claim: "Every agent has rules that return the same kind of answer as the model.", evidence: [{ label: "Offline & sync", href: "/app/sync" }, { label: "Models and fallback", href: "/architecture#models" }] },
  { id: "populated", group: "usability", title: "Useful from the first screen", promptSections: "§0.5, §1.8", check: "seedCounts",
    claim: "The demo opens with full synthetic registers, not empty pages.", evidence: [{ label: "Today", href: "/app" }, { label: "Data sources", href: "/data#sources" }] },

  { id: "documentation", group: "governance", title: "Documentation", promptSections: "§13, §15", check: "docsPresent",
    claim: "User, admin, decision and architecture documents ship with the product.", evidence: [{ label: "Docs", href: "/docs" }, { label: "Architecture", href: "/architecture" }] },
  { id: "admin", group: "governance", title: "Admin and access control", promptSections: "§9, §10", check: "rbac",
    claim: "Four roles with least privilege. Admins do not see patient names, auditors cannot write.", evidence: [{ label: "Roles", href: "/admin?tab=users" }, { label: "Access rules", href: "/security#authz" }] },
  { id: "data", group: "governance", title: "Data model and tenant isolation", promptSections: "§8, §11", check: "rowSecurity",
    claim: "Every table in the migration has row-level security.", evidence: [{ label: "ER diagram", href: "/data#er" }, { label: "Dictionary", href: "/data#dictionary" }] },
  { id: "security", group: "governance", title: "Defence against prompt attacks", promptSections: "§4.2, §5, §10", check: "guardian",
    claim: "Guardian blocks attacks and bulk requests for personal data, and lets normal questions through.", evidence: [{ label: "Try to break it", href: "/security#red-team" }, { label: "Threat model", href: "/security#threat-model" }] },
  { id: "audit", group: "governance", title: "Tamper-evident audit trail", promptSections: "§8, §12", check: "auditChain",
    claim: "Each event is hash-chained to the one before. A changed record is detected.", evidence: [{ label: "Global audit", href: "/audit" }, { label: "Audit log", href: "/admin?tab=audit" }] },
  { id: "responsible-ai", group: "governance", title: "Privacy and responsible AI", promptSections: "§1.9, §10", check: "privacyAndFairness",
    claim: "Known names and phones become tokens before a model call. Triage has no field for sex, religion or income.", evidence: [{ label: "Privacy", href: "/security#privacy" }, { label: "Responsible AI", href: "/security#responsible-ai" }] },
  { id: "deployment", group: "governance", title: "Deployment, region and headers", promptSections: "§1.9, §10, §13", check: "deployment",
    claim: "Functions are set to run in Singapore and security headers are set for every response.", evidence: [{ label: "Deployment", href: "/architecture#deployment" }, { label: "Sovereignty", href: "/security#sovereignty" }] },
];
