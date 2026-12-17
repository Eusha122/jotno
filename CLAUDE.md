# CLAUDE.md — Build constitution for a 45-minute AI-native product sprint

Generic project memory. Contains no application code. `MASTER_PROMPT.md` says WHAT to build; this file says HOW to build it without losing time. The master prompt wins on any conflict.

## 1. Operating rules
1. Never ask the user anything. Decide, log the decision in `docs/DECISIONS.md` (decision · reason · alternative rejected), continue.
2. **Skills:** this file and `MASTER_PROMPT.md` override any skill-routing rules from user-level CLAUDE.md files. Never invoke a skill that asks the user questions, waits for approval or writes a plan for review (e.g. brainstorming, interview-me, idea-refine, spec-driven-development, writing-plans, using-superpowers). Non-interactive skills are allowed only if they save time (frontend polish, verification). The master prompt already is the approved spec and plan.
3. Green build before new features. Commit + push after every phase.
4. Check the clock: `node -e "console.log(Math.round((Date.now()-+require('fs').readFileSync('.build-start','utf8'))/60000)+' min')"`. If it reaches the feature-freeze minute in `MASTER_PROMPT.md` §0: stop features, integrate, deploy.
5. Prefer boring, typed code. Server components by default, `"use client"` only for interactivity, no unused dependencies.
6. Truthful labels: "Simulated", "Target", "Synthetic demo data".

## 2. Environment facts (Windows + Git Bash)
- The Bash tool is Git Bash: use POSIX syntax, forward slashes and `/dev/null`.
- `.env.local` may already exist with keys. Never print or commit its values; read them with `node` or `grep -c`.
- Logged-in CLIs: `gh`, `vercel`. Don't run `login` commands.

## 3. Scaffold recipe (copy exactly)
```bash
npx create-next-app@latest _scaffold --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --disable-git --yes
shopt -s dotglob && cp -rn _scaffold/* . && rm -rf _scaffold && shopt -u dotglob
npm install
npx shadcn@latest init -d -y
npx shadcn@latest add button card badge input textarea tabs table dialog sheet dropdown-menu tooltip select switch progress separator avatar skeleton sonner scroll-area -y
npm i ai @ai-sdk/google zod zustand recharts lucide-react @supabase/supabase-js @supabase/ssr pg qrcode && npm i -D @types/qrcode
git init -b main && git add -A && git commit -m "scaffold"
gh repo create "<slug>" --public --source=. --remote=origin --push   # on a name clash, append -ztl or a short suffix
vercel --prod --yes
```
`cp -rn` keeps the existing `CLAUDE.md`, `MASTER_PROMPT.md` and `.env.local`.

## 4. Next.js 16 pitfalls (avoid these build breakers)
- `params` and `searchParams` are Promises: `const { id } = await params`.
- `cookies()` and `headers()` are async: `const c = await cookies()`. Set cookies only in Route Handlers or Server Actions, never in a Server Component render.
- Avoid middleware (renamed `proxy.ts` in v16). Do demo-session checks in layouts and route handlers.
- Charts (Recharts), Zustand, `localStorage` and `window` live in client components only. Guard with `useEffect` to avoid hydration errors.
- Pages that read cookies are dynamic automatically. Add `export const dynamic = "force-dynamic"` to `/api/*` routes that read state.
- Tailwind v4 is CSS-first: tokens go in `globals.css` under `@theme` and CSS variables; there may be no `tailwind.config`.
- Don't block on lint: the build gate is `npx tsc --noEmit` + `npm run build`.
- Read build output from the top: fix the first error first.

## 5. AI SDK usage
- Check the installed major version: `node -p "require('ai/package.json').version"`.
- Structured output: use `generateObject({ model, schema, system, prompt, abortSignal: AbortSignal.timeout(8000) })` if exported, otherwise `generateText` with `experimental_output`/`output: Output.object({ schema })`. Check the type definitions, don't guess.
- Provider: `import { google } from "@ai-sdk/google"`; model `google(process.env.AI_MODEL ?? "gemini-3.5-flash-lite")`.
- Embeddings: `embed`/`embedMany` with the Google text-embedding model `gemini-embedding-001` and `providerOptions: { google: { outputDimensionality: 768 } }`.
- Wrapper order: Guardian pre-screen → PII tokenise → LLM or fallback → rehydrate → Guardian post-screen → persist `agent_run` + audit event. Any thrown error, a missing key or a 429 → fallback, never a 500.

## 6. Demo sessions, RBAC, audit
- Cookie `demo_session` = base64url(JSON {role, tenantId, iat}) + "." + HMAC-SHA256 (Web Crypto or `node:crypto`). The secret is `DEMO_SESSION_SECRET` or a fixed demo constant, flagged by the audit.
- `/demo-user` and `/demo-admin` are route handlers: set the cookie, `redirect()`. The smoke test treats 3xx as a pass for these two.
- RBAC matrix in `src/lib/rbac.ts`; reuse it for the `/security` table and the `/admin` editor.
- Audit event `hash = sha256(prevHash + JSON.stringify(event))`; `verifyChain()` is used by `/admin` and `/audit`.

## 7. Subagent briefs (main agent writes them)
Each brief includes: the goal; **owned directories** (exclusive); shared contracts to import, read-only (`src/types`, `src/lib/*`, `src/data/seed.ts`, `src/components/ui`); acceptance checks (routes render with seed data, no type errors in owned files); "do not install packages, do not edit shared files, return a list of created files and any change requests". The main agent runs `npx tsc --noEmit` after each wave and fixes integration errors itself.

## 8. Deploy & env
- Push env vars only when present, once each: `printf '%s' "$VAL" | vercel env add NAME production`. Then `vercel --prod --yes`.
- `vercel.json`: `{ "regions": ["<region from §1.9>"], "crons": [{ "path": "/api/cron/daily-brief", "schedule": "0 15 * * *" }] }`.
- Supabase migration: a node script with `pg` using `DATABASE_URL` (ssl `{ rejectUnauthorized: false }`), executing `supabase/migrations/0001_init.sql`, then the seed. On any failure, keep MemoryRepo, log it, move on.
- `scripts/smoke.mjs <baseUrl>`: fetch every required route with `redirect: "manual"`; pass on 200 (or 3xx for the demo routes); print a table; exit 1 on failure. Run it locally (`npm run start` in the background after the build) and against production.

## 9. Final output
End the session with:
```
FINAL LINKS
Live URL:     https://...
GitHub URL:   https://github.com/...
Builder URL:  https://github.com/... (Claude Code project repository)
Demo user:    https://.../demo-user
Demo admin:   https://.../demo-admin
Prompt:       https://.../prompt
```
