/** The demo runs on a fixed clock so every page, test and replay is deterministic. */
export const DEMO_NOW = "2026-12-17T03:30:00.000Z"; // 09:30 in Dhaka
export const DEMO_TODAY = "2026-12-17";
const DAY = 86_400_000;
export const toDay = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => toDay(new Date(Date.parse(iso.slice(0, 10) + "T00:00:00Z") + n * DAY));
export const diffDays = (a: string, b: string) =>
  Math.round((Date.parse(a.slice(0, 10) + "T00:00:00Z") - Date.parse(b.slice(0, 10) + "T00:00:00Z")) / DAY);
export const addMinutes = (iso: string, n: number) => new Date(Date.parse(iso) + n * 60_000).toISOString();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso: string) => `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
/** Dhaka time (UTC+6), locale-independent so server and client render the same text. */
export const fmtTime = (iso: string) => new Date(Date.parse(iso) + 6 * 3_600_000).toISOString().slice(11, 16);
export const fmtDateTime = (iso: string) => `${fmtDate(new Date(Date.parse(iso) + 6 * 3_600_000).toISOString())}, ${fmtTime(iso)}`;
const BN = "০১২৩৪৫৬৭৮৯";
export const toBnDigits = (s: string | number) => String(s).replace(/\d/g, (d) => BN[+d]);
export const fromBnDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));
