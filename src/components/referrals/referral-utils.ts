import { DEMO_NOW } from "@/lib/clock";
import { facilities } from "@/data/seed";
import type { Referral, ReferralStatus, Transport } from "@/types";

export const COLUMNS: { status: ReferralStatus; en: string; bn: string }[] = [
  { status: "draft", en: "Draft", bn: "খসড়া" }, { status: "sent", en: "Sent", bn: "পাঠানো" }, { status: "accepted", en: "Accepted", bn: "গৃহীত" },
  { status: "arrived", en: "Arrived", bn: "পৌঁছেছে" }, { status: "closed", en: "Closed", bn: "শেষ" }, { status: "refused", en: "Refused", bn: "ফেরত" },
];
export const STATUS_WORD = Object.fromEntries(COLUMNS.map((c) => [c.status, [c.en, c.bn]])) as Record<ReferralStatus, [string, string]>;
export const TRANSPORT_WORD: Record<Transport, [string, string]> = { boat: ["Boat", "নৌকা"], van: ["Van", "ভ্যান"], ambulance: ["Ambulance", "অ্যাম্বুলেন্স"], foot: ["On foot", "হেঁটে"] };
export const facilityOf = (id: string) => facilities.find((f) => f.id === id);
export const consentKey = (id: string) => `referral:${id}`;

const lastAt = (r: Referral, s: ReferralStatus) => [...r.history].reverse().find((h) => h.status === s)?.at;
/** Minutes from the latest send to its acceptance, or null while nobody has accepted. */
export function minutesToAcceptance(r: Referral): number | null {
  const sent = lastAt(r, "sent"), accepted = lastAt(r, "accepted");
  return sent && accepted && accepted >= sent ? Math.round((Date.parse(accepted) - Date.parse(sent)) / 60_000) : null;
}
/** Minutes waiting on the demo clock. Null when the referral was sent after the demo clock (just now). */
export function minutesWaiting(r: Referral): number | null {
  const sent = lastAt(r, "sent");
  return r.status === "sent" && sent && sent <= DEMO_NOW ? Math.round((Date.parse(DEMO_NOW) - Date.parse(sent)) / 60_000) : null;
}
