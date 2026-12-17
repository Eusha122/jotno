# Architecture decision records

Status of all records: accepted for the demo, to be reviewed before a pilot. Small build choices are in `DECISIONS.md`.

## ADR 1: Rules first, model second

**Context.** Health workers lose signal for hours. Safety checks cannot wait.
**Decision.** Triage, care dates, stock and routes run as TypeScript on the phone and on the server. The model adds language understanding on top.
**Consequence.** Every feature works with no key. Rules must be reviewed and versioned like clinical content.
**Rejected.** A model-only design.

## ADR 2: AI may raise urgency, never lower it

**Context.** A missed danger sign is worse than an extra referral.
**Decision.** The final triage level is the higher of the rules and the model.
**Consequence.** Some extra referrals. A pilot must count them.
**Rejected.** Trusting the level from the model.

## ADR 3: Guardian is deterministic

**Context.** A safety gate must work with no key, quota or network.
**Decision.** Pattern rules screen every input and output on both the server and the phone.
**Consequence.** New attack wording can get through until a rule is added. The red-team box and the evals help find gaps.
**Rejected.** A second model as the only gate.

## ADR 4: One repository interface, two stores

**Context.** The demo must start with no secrets.
**Decision.** `Repo` has a Supabase version and a seeded memory version. The app picks one at start-up and reports it at `/api/health`.
**Consequence.** In memory mode, server records last only as long as the server instance.
**Rejected.** Making a database a condition for starting.

## ADR 5: Work is saved on the device first

**Context.** Waiting for a network loses data and trust.
**Decision.** Changes go to browser storage and an outbox. Conflicts are settled by a person, field by field.
**Consequence.** Clearing browser data can lose unsent work. A pilot needs encrypted device storage and server-side version checks.
**Rejected.** Online-only forms, and "last write wins".

## ADR 6: Hash-chained audit log

**Context.** Reviewers must be able to see if a record was changed.
**Decision.** Each event stores the SHA-256 of the previous hash and its own content.
**Consequence.** Changes are detected, not prevented. Someone who can rewrite the whole chain could hide a change, so a pilot should store the latest hash elsewhere.
**Rejected.** A plain log table.

## ADR 7: No protected traits in triage

**Context.** Bias can enter through input fields.
**Decision.** The triage schema has no field for sex, religion or income.
**Consequence.** Bias can still enter through free text or uneven data, so the audit runs a parity test.
**Rejected.** Accepting the fields and filtering them later.

## ADR 8: Singapore region

**Context.** Vercel and Supabase both run in Singapore, close to Bangladesh.
**Decision.** Functions run in `sin1`. Supabase is planned for `ap-southeast-1`.
**Consequence.** Data would leave Bangladesh. Confirm the legal position before real use.
**Rejected.** The default US region.
