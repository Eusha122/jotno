# Incident runbook

Contacts are roles, not named people. Response times are targets for a pilot. No on-call team exists yet.

## Severity

| Level | Meaning | Example | First response (target) |
|---|---|---|---|
| SEV1 | Patient safety or personal data at risk | Red case shown as Green; records visible to another tenant | 15 minutes |
| SEV2 | Core work is blocked | Sync fails for a whole area; audit chain check fails | 1 hour |
| SEV3 | Reduced service | Model down, rules answering; slow pages | 4 hours |
| SEV4 | Small fault | Wrong label, broken chart | Next working day |

## Roles

- **Incident lead:** platform admin on duty. Owns decisions and the timeline.
- **Clinical safety lead:** reviews any effect on triage or referral.
- **Data protection lead:** decides on notices to people and to the regulator.
- **Supervisor:** tells health workers what to do in the field.
- **Engineer on duty:** contains, fixes and verifies.

## Steps

1. **Detect.** Sources: `/api/health`, `/audit`, the audit log, a report from a supervisor.
2. **Declare.** Give it a severity. Note the time and the first audit event id.
3. **Contain.** Switch off the agent at `/admin?tab=agents`, or turn off `live_model` so rules answer. Rotate any exposed key.
4. **Keep people safe.** For a triage fault, supervisors phone the workers and review every Red and Yellow case since the fault began. Emergencies go to 999 or 16263, never through the app alone.
5. **Preserve evidence.** Export the audit report and log. Do not edit or delete audit events.
6. **Fix and verify.** Run the evals at `/harness`, then the global audit at `/audit`.
7. **Tell people.** The data protection lead checks the current legal notice period and informs those affected.
8. **Learn.** Write a blameless review within five working days. Add a golden case so the fault cannot return unseen.

## Quick actions

- **Model wrong or unsafe:** kill switch for that agent. Rules keep the screen working.
- **Model provider down:** no action needed. Fallback starts after 8 seconds at most.
- **Database unreachable:** the app falls back to the seeded store. Tell users not to rely on new records until it is back.
- **Leaked key:** rotate it in the provider console, update the host's environment, redeploy, then scan the bundle with the global audit.
- **Audit chain broken:** SEV2. Freeze changes, export the log, compare it with the database copy.
