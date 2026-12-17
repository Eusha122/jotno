/** Proposed retention periods, shown on /data and /security. */
export const RETENTION: string[][] = [
  ["Voice audio", "P3", "Not stored", "Dropped once the text is made"], ["Visits, vitals, triage, referrals", "P3", "5 years", "Delete, keep counts without names"], ["Pregnancy and vaccine records", "P3", "5 years after the last entry", "Delete, keep counts without names"],
  ["Household and contact details", "P2", "While the family is served, plus 1 year", "Delete"], ["Consents", "P2", "As long as the record they cover", "Delete with the record"], ["Agent runs (redacted)", "P1", "12 months", "Delete, keep daily totals"],
  ["Audit events", "P2", "7 years", "Move to write-once archive, then delete"], ["Outbox on the phone", "P2", "Until synced, 30 days at most", "Clear after sync"],
];
