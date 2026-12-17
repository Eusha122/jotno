# Model cards

Short, honest cards for the nine agents. All evaluation numbers come from the live eval suite at `/harness`, not from this file. Every agent has a rules version with the same output shape. No agent has been tested with real patients. Clinical review has not been done yet.

Shared facts: default model `gemini-3.5-flash-lite` (set by `AI_MODEL`), personal data tokenised before each call, 8 second timeout, then rules.

## scribe
- **Purpose:** turn a Bangla, Banglish or English note into visit fields and vitals.
- **Inputs:** note text (up to 2,000 characters), optional member id.
- **Not used for:** diagnosis, or saving a record without a person.
- **Known limits:** dialect words from Sylhet and the haor, long notes about two people, noisy speech-to-text.
- **Evaluation:** three golden notes, including Bangla digits and a blood pressure typo.
- **Human oversight:** L1. Any field under 0.75 confidence must be confirmed by the health worker.

## triage
- **Purpose:** sort a case into Red, Yellow or Green and list danger signs.
- **Inputs:** age, pregnancy state, symptoms, vitals. It has no input for sex, religion or income.
- **Not used for:** diagnosis, prescribing, or telling a family not to seek care.
- **Known limits:** depends on signs being seen and recorded. The rule table needs clinical review. A free-text note could carry details the form leaves out.
- **Evaluation:** three golden cases, plus the girl and boy parity test in the global audit.
- **Human oversight:** L1. The model may raise urgency and never lower it. Red always shows 999 and 16263.

## referral
- **Purpose:** pick a facility and transport, and draft the referral slip.
- **Inputs:** case level, danger signs, village, flood state, facility list.
- **Not used for:** sending a slip without approval, or promising a bed.
- **Known limits:** bed counts are simulated. Travel times are estimates.
- **Evaluation:** three golden cases, including a full hospital and a flooded village.
- **Human oversight:** L1. The health worker or supervisor approves every slip.

## care
- **Purpose:** work out due antenatal contacts, vaccine doses and catch-up dates.
- **Inputs:** birth date or last period date, doses already given.
- **Not used for:** changing the national vaccine schedule.
- **Known limits:** the schedule must be checked against the current national EPI table. Unknown birth dates need a person.
- **Evaluation:** three golden date cases. This agent is date arithmetic, with no model call.
- **Human oversight:** L2. Changes apply automatically, are logged and can be undone.

## planner
- **Purpose:** order the day's home visits by risk and access.
- **Inputs:** stops with level, overdue days, flood state and position.
- **Not used for:** judging or ranking staff performance.
- **Known limits:** straight-line distance, no live river or road data.
- **Evaluation:** three golden routes. Red cases must come first.
- **Human oversight:** L2. The worker can change the order at any time.

## stock
- **Purpose:** estimate days of supply left and draft reorder amounts.
- **Inputs:** stock on hand, 14 days of use, expiry, lead time.
- **Not used for:** dosing or prescribing.
- **Known limits:** a moving average misses sudden demand, such as the first day of a flood.
- **Evaluation:** three golden cases, including expired stock.
- **Human oversight:** L2. Requests are logged and can be cancelled.

## reporter
- **Purpose:** write the weekly report in Bangla and English and flag clusters.
- **Inputs:** visit dates, villages, types, levels and symptoms. No names.
- **Not used for:** declaring an outbreak. It raises a signal for people to check.
- **Known limits:** small villages give noisy counts. Missing visits look like low illness.
- **Evaluation:** three golden periods, including a diarrhoea cluster.
- **Human oversight:** L1. A supervisor reads and approves the report.

## copilot
- **Purpose:** answer questions, plan steps and open the right screen.
- **Inputs:** chat message, recent turns, protocol chunks.
- **Not used for:** bulk personal data, medical orders, or actions without a tap.
- **Known limits:** can pick the wrong intent. The protocol library is small.
- **Evaluation:** three golden questions, including one that must cite a source.
- **Human oversight:** L1. It proposes actions as buttons. A person presses them.

## guardian
- **Purpose:** screen text for prompt injection, bulk personal data requests and unsafe advice.
- **Inputs:** text going into or out of an agent, and the user role.
- **Not used for:** deciding who may see a record. Roles and database policies do that.
- **Known limits:** pattern rules can miss new attack wording and can block harmless text.
- **Evaluation:** three golden cases, plus the public red-team box.
- **Human oversight:** L3. It blocks on its own, and every block is logged for review.
