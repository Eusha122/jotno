# Admin guide

For platform admins and auditors. Open a demo admin session at [/demo-admin](/demo-admin).

In the demo, changes you make in Admin are kept in your own browser. **Reset demo data** puts everything back.

## Roles

| Role | Can | Cannot |
|---|---|---|
| Community health worker | Record visits, run triage, send referrals, use stock | Approve referrals, change agents |
| Supervisor | See the team, approve referrals, read reports, edit automations | Manage users or agents |
| Platform admin | Manage users, agents, flags and workflows | See patient names or phones |
| Auditor | Read reports and the audit log | Change anything |

Edit the matrix at [Users and roles](/admin?tab=users). Give each person the least access that lets them work.

## Control the agents

Open [AI agents](/admin?tab=agents). For each agent you can set:

- **On or off.** Off stops the agent in this browser's demo session.
- **Autonomy.** L0 suggests. L1 drafts and a person approves. L2 acts and can be undone. L3 acts and is logged.

Keep Triage and Referral at L1. They affect patient safety, so a person must decide.

## Turn off the model

Switch off `live_model` at [Feature flags](/admin?tab=flags). Rules then answer every request made from the app. Use this during an incident or when the budget is spent.

## Check quality

1. Open the [AI harness](/harness) and run the evals. Every agent has golden cases.
2. Read the trace of any run: context, Guardian verdicts, model or rules, time and cost.
3. Look at edited and rejected outputs first. They show where an agent is weak.

## Audit

1. Open the [Global audit](/audit) and run it. Export the report as JSON or PDF.
2. Open the [Audit log](/admin?tab=audit) and verify the hash chain. A break means a record was changed.
3. If the chain breaks, follow `docs/runbook.md`.

## Before real patients

The demo is not ready for real patient data. Finish these first:

1. Connect Supabase, run the migration, and test tenant isolation with two accounts.
2. Set `DEMO_SESSION_SECRET` and replace demo sessions with real sign-in.
3. Have clinicians in Bangladesh review every triage, vaccine and antenatal rule.
4. Confirm the current data protection law and reporting rules with counsel and DGHS.
5. Run a security test, a load test and a supervised pilot.
