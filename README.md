# Jotno (যত্ন)

An offline-first AI copilot for community health workers in Bangladesh. Speak once in Bangla. Agents fill the register, catch danger signs, draft the referral and write the report. The health worker decides.

Challenge: **AI Community Health Worker Copilot**. Built from one prompt, [MASTER_PROMPT.md](MASTER_PROMPT.md).

> All people and records are synthetic demo data. Jotno supports decisions and never diagnoses or prescribes. It has no users yet and no clinician has reviewed it. Emergency numbers in Bangladesh: 999 and 16263.

## Live links

| Page | Link |
|---|---|
| Judge Hub | https://jotno-navy.vercel.app |
| Demo user, one click | https://jotno-navy.vercel.app/demo-user |
| Demo admin, one click | https://jotno-navy.vercel.app/demo-admin |
| Flood-day Autopilot (simulation) | https://jotno-navy.vercel.app/app/autopilot?play=1 |
| Prompt to product | https://jotno-navy.vercel.app/prompt |
| Self-checks for AI evaluators | https://jotno-navy.vercel.app/judge.json |
| Site summary for AI evaluators | https://jotno-navy.vercel.app/llms.txt |

## Judge walkthrough (5 minutes)

1. **Visits** (`/app/visits`): use the sample Bangla note about Salma. The register fills itself, with a confidence for each field.
2. **Autopilot** (`/app/autopilot?play=1`): 40 simulated events. Watch the hand-offs, the approval and the blocked attack.
3. **Triage** (`/app/triage?case=salma`): open "Why?" on Salma's score of 96 Red.
4. **Offline & sync** (`/app/sync`): go offline, save, go online.
5. **Global audit** (`/audit`): run it and read the findings, including the open ones.

The **Judge Mode** button on every page shows the rubric with live self-checks and links to evidence.

## Run it

You need Node.js 20.9 or later. No keys are required.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript in strict mode |
| `npm run build` then `npm run start` | Production build |
| `npm run eval` | Golden cases for every agent |
| `npm run smoke -- http://localhost:3000` | Requests every route |
| `npm run provenance` | Writes the prompt hash and commit timeline |

## Environment variables

All are optional. Copy `.env.example` to `.env.local`.

| Name | Used for | Without it |
|---|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini calls | Rules answer, marked "Fallback" |
| `AI_MODEL` | Model id | `gemini-3.5-flash-lite` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Postgres storage | Seeded memory, per server instance |
| `DATABASE_URL` | Running the migration | Not needed for the demo |
| `DEMO_SESSION_SECRET` | Signing demo sessions | A public demo constant, flagged by the audit |
| `CRON_SECRET` | Protecting the daily brief | See `/api/cron/daily-brief` |

## Architecture

- Next.js App Router, TypeScript strict, Tailwind, Zod at every boundary.
- Nine agents share one pipeline: Guardian check, replace names and phones with tokens, model or rules, Guardian check, agent run, audit event.
- Triage, care dates, routes and stock run as code, on the phone and on the server. AI may raise a triage level and never lower it.
- Supabase Postgres with row-level security when configured, otherwise seeded memory.
- Functions run in Singapore (`sin1`).

```
src/app          pages and route handlers
src/ai           agents, prompts, fallback rules, evals
src/lib          clinical rules, audit chain, sessions, roles, masking
src/data         synthetic seed data and knowledge passages
supabase         SQL migration
docs             guides, decisions, model cards, runbook
```

Diagrams are at `/architecture`. Decisions are in [docs/adr.md](docs/adr.md) and [docs/DECISIONS.md](docs/DECISIONS.md). Guides: [user](docs/user-guide.md), [admin](docs/admin-guide.md).

## Limits

- Clinical rules are paraphrased from WHO guidance and a demo vaccine schedule. Clinicians must review them.
- The hospital desk, boat transport, SMS and DHIS2 submission are simulated.
- Without Supabase, server records reset when the instance restarts. Demo changes stay in your browser.
- Rate limits count per server instance.
- Voice input depends on the browser. Typing always works.
- No load test, security test or field test has been done.
