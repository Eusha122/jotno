# Decisions

Each entry: decision, reason, alternative rejected.

| # | Decision | Reason | Rejected |
|---|---|---|---|
| 1 | Scaffold into `scaffold-tmp`, then move to the root | npm refuses package names that start with an underscore | `_scaffold`, as written in the prompt |
| 2 | Turn off `cacheComponents` and `partialPrefetching` | Pages read a session cookie and live state; per-request rendering is simpler and correct here | Suspense boundaries on every page |
| 3 | Fixed demo clock: 17 Dec 2026, 09:30 in Dhaka | Same result on every load, test and replay; no hydration mismatch | Real date with moving seed data |
| 4 | Rules live in `src/lib/clinical` and run in the browser and on the server | One rule table, tested once, works with no signal | Separate offline copy |
| 5 | AI may raise a triage level, never lower it | A missed danger sign is worse than an extra referral | Trusting the model alone |
| 6 | Guardian is deterministic | A safety gate must not depend on a model, a key or a quota | Model-based moderation as the only gate |
| 7 | Care Schedule, Planner and Stock do not call the model | Dates, sorting and averages have one right answer; rules are faster and free | Model call for every agent |
| 8 | Demo state is kept in the browser, server runs in memory per instance | No database URL was supplied; every feature still works | Blocking on Supabase setup |
| 9 | Triage input has no field for sex, religion or income | Bias cannot enter through a field that does not exist | Filtering those fields later |
| 10 | No login wall: a visitor without a cookie gets the demo health-worker role | Every evaluation route must be public; all data is synthetic | Forced sign-in |
| 11 | Commits use the GitHub no-reply address | The repository is public, so a private email must not be in its history | Global git identity |
| 12 | The audit reports real gaps as findings | Trust needs honest limits: in-memory storage, per-instance rate limits, no clinical review yet | A report with only passes |
| 13 | Deploy from the CLI to `sin1` | Nearest Vercel region to Bangladesh that matches Supabase Singapore | Default US region |
| 14 | Run Gemini with minimal thinking | In our local test calls fell from 5-7 s to about 2 s, well inside the 8 s limit; the rules still guard safety | Default thinking level |
