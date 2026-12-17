/** Deterministic fallbacks for Referral, Planner, Stock and Reporter. Pure functions, safe in the browser. */
import type { Level } from "@/types";
import type { PlannerInput, PlannerOutput, ReferralInput, ReferralOutput, ReporterInput, ReporterOutput, StockInput, StockOutput } from "@/types/agents";
import { diffDays, fmtDate, toBnDigits } from "@/lib/clock";

const PTS: Record<Level, number> = { red: 100, yellow: 50, green: 10 };

/** Nearest open facility with a free bed that can handle the case. */
export function referralFallback(i: ReferralInput): ReferralOutput {
  const eta = (f: ReferralInput["facilities"][number]) => (i.flooded ? f.boatMin : Math.round(f.distanceKm * 4));
  const fits = (f: ReferralInput["facilities"][number]) => f.open && f.bedsFree > 0 && (!(i.obstetric && i.level === "red") || f.emergencyObstetric);
  const ranked = [...i.facilities].sort((a, b) => Number(fits(b)) - Number(fits(a)) || eta(a) - eta(b));
  const best = ranked[0], ok = best && fits(best), transport = i.flooded ? "boat" as const : i.level === "red" ? "ambulance" as const : "van" as const;
  const why = (f: ReferralInput["facilities"][number]) => (!f.open ? "Closed now" : f.bedsFree < 1 ? "No free bed" : i.obstetric && i.level === "red" && !f.emergencyObstetric ? "No emergency obstetric care" : `${eta(f)} min away`);
  return {
    facilityId: best?.id ?? "", facilityName: best?.name ?? "No facility found", transport, etaMin: best ? eta(best) : 0, confidence: ok ? 0.9 : 0.5,
    slipEn: `REFERRAL (${i.level.toUpperCase()}, score ${i.score}). Patient: ${i.patientName}${i.gestWeeks ? `, ${i.gestWeeks} weeks pregnant` : ""}, ${i.village}. Danger signs: ${i.dangerSigns.join("; ") || "none listed"}. To: ${best?.name ?? "?"}. Transport: ${transport}, about ${best ? eta(best) : "?"} min. Emergency: 999 or 16263. Decision support only; a clinician decides.`,
    slipBn: `রেফারেল (স্কোর ${toBnDigits(i.score)})। রোগী: ${i.patientName}${i.gestWeeks ? `, ${toBnDigits(i.gestWeeks)} সপ্তাহের গর্ভবতী` : ""}, ${i.village}। কোথায়: ${best?.name ?? "?"}। যানবাহন: ${transport === "boat" ? "নৌকা" : transport === "ambulance" ? "অ্যাম্বুলেন্স" : "ভ্যান"}, প্রায় ${toBnDigits(best ? eta(best) : 0)} মিনিট। জরুরি: ৯৯৯ বা ১৬২৬৩।`,
    alternatives: ranked.slice(1, 4).map((f) => ({ facilityId: f.id, name: f.name, note: why(f) })),
    reasons: best ? [`${best.name}: open, ${best.bedsFree} free bed(s), ${eta(best)} min by ${transport}`, ...(i.obstetric && i.level === "red" ? ["Red pregnancy case needs emergency obstetric care"] : []), ...(ok ? [] : ["No facility meets every rule: call 999 and the supervisor"])] : ["No facility data"],
    sources: ["Referral protocol: choosing a facility (kb-10)"],
  };
}

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 101);
/** Weighted sort: urgency, then overdue days, then the nearest next stop inside each urgency band. */
export function plannerFallback(i: PlannerInput): PlannerOutput {
  const scored = i.stops.map((s) => ({ ...s, score: PTS[s.level] + Math.min(40, s.overdueDays) })), route: PlannerOutput["route"] = [];
  let here = { lat: 24.785, lng: 91.35 }, clock = 0;
  for (const band of ["red", "yellow", "green"] as const) {
    const pool = scored.filter((s) => s.level === band);
    while (pool.length) {
      pool.sort((a, b) => km(here, a) - a.overdueDays / 10 - (km(here, b) - b.overdueDays / 10));
      const s = pool.shift()!, mode = s.flooded ? "boat" as const : "foot" as const;
      clock += Math.round((km(here, s) / (mode === "boat" ? 8 : 4)) * 60) + (route.length ? 15 : 0); here = s;
      route.push({ householdId: s.householdId, label: s.label, order: route.length + 1, score: s.score, mode, etaMin: clock, reason: s.reason });
    }
  }
  const boats = route.filter((r) => r.mode === "boat").length;
  return { route, confidence: 0.88, reasons: ["Red cases first, then longest overdue, then nearest stop", `${boats} of ${route.length} stops need a boat`], sources: ["Planner weights v1", "Flood-day checklist (kb-14)"], summaryEn: `${route.length} stops, ${boats} by boat, about ${Math.round(clock / 60)} h.`, summaryBn: `${toBnDigits(route.length)}টি বাড়ি, ${toBnDigits(boats)}টি নৌকায়, প্রায় ${toBnDigits(Math.round(clock / 60))} ঘণ্টা।` };
}

/** Moving average with more weight on the last 3 days. */
export function stockFallback(i: StockInput): StockOutput {
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const items = i.items.map((m) => {
    const dailyUse = +Math.max(avg(m.usage14d), avg(m.usage14d.slice(-3)) * 0.9).toFixed(1), toExpiry = diffDays(m.expiry, i.today), daysLeft = toExpiry <= 0 ? 0 : Math.round(dailyUse ? m.onHand / dailyUse : 999);
    const action = toExpiry <= 0 ? "discard" as const : daysLeft <= m.leadDays ? "urgent" as const : daysLeft < 7 || toExpiry < 30 ? "reorder" as const : "ok" as const;
    const reorderQty = action === "ok" ? 0 : Math.max(0, Math.ceil((dailyUse * 21 - (toExpiry < 30 ? 0 : m.onHand)) / 10) * 10);
    return { medicineId: m.medicineId, name: m.name, dailyUse, daysLeft, reorderQty, action, reason: toExpiry <= 0 ? `Expired on ${fmtDate(m.expiry)}: do not use` : toExpiry < 30 ? `Expires in ${toExpiry} days` : `${m.onHand} left, about ${dailyUse} a day` };
  }).sort((a, b) => ["discard", "urgent", "reorder", "ok"].indexOf(a.action) - ["discard", "urgent", "reorder", "ok"].indexOf(b.action) || a.daysLeft - b.daysLeft);
  const need = items.filter((x) => x.action !== "ok");
  return { items, confidence: 0.93, reasons: need.map((x) => `${x.name}: ${x.reason}`).concat(need.length ? [] : ["Every item has more than 7 days left"]), sources: ["14-day usage, weighted to the last 3 days", "Stock policy: 14 days of ORS in floods"], summaryEn: `${need.length} item(s) need action.`, summaryBn: `${toBnDigits(need.length)}টি জিনিসে ব্যবস্থা দরকার।` };
}

/** Counts, templates and a 3-in-48-hours diarrhoea threshold per village. */
export function reporterFallback(i: ReporterInput): ReporterOutput {
  const inPeriod = i.visits.filter((v) => { const d = diffDays(i.today, v.date); return d >= 0 && d < i.periodDays; }), n = (f: (v: ReporterInput["visits"][number]) => boolean) => inPeriod.filter(f).length;
  const totals = { visits: inPeriod.length, red: n((v) => v.level === "red"), yellow: n((v) => v.level === "yellow"), green: n((v) => v.level === "green"), anc: n((v) => v.type === "anc"), child: n((v) => v.type === "child") };
  const clusters = [...new Set(inPeriod.map((v) => v.village))].map((village) => {
    const t = inPeriod.filter((v) => v.village === village && v.symptoms.includes("diarrhoea")).map((v) => Date.parse(v.date)).sort((a, b) => a - b);
    return { village, count: t.reduce((best, x, k) => Math.max(best, t.slice(k).filter((y) => y - x <= 48 * 3_600_000).length), 0), windowHours: 48, signal: "Possible diarrhoea cluster: check water source and ORS stock" };
  }).filter((c) => c.count >= 3);
  const c = clusters.map((x) => `${x.village} (${x.count})`).join(", "), b = toBnDigits;
  return {
    totals, clusters, confidence: 0.92, titleEn: `Report for the ${i.periodDays} days to ${fmtDate(i.today)}`,
    bodyEn: `${totals.visits} visits: ${totals.anc} antenatal, ${totals.child} child health. Triage found ${totals.red} red, ${totals.yellow} yellow and ${totals.green} green cases. ${c ? `Diarrhoea signal in ${c}: 3 or more cases within 48 hours.` : "No diarrhoea cluster signal."}`,
    bodyBn: `মোট ${b(totals.visits)}টি ভিজিট: ${b(totals.anc)}টি গর্ভকালীন, ${b(totals.child)}টি শিশু। লাল ${b(totals.red)}, হলুদ ${b(totals.yellow)}, সবুজ ${b(totals.green)}। ${c ? `ডায়রিয়ার সংকেত: ${c}।` : "ডায়রিয়ার গুচ্ছ সংকেত নেই।"}`,
    reasons: [`Counted ${totals.visits} visit records`, c ? `Threshold passed: 3+ diarrhoea cases in 48 h in ${c}` : "No village passed the 3-in-48-h threshold"], sources: ["Visit register", "Cluster rule au-cluster"],
  };
}
