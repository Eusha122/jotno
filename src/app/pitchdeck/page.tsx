import type { ReactNode } from "react";
import { Deck } from "@/components/story/deck";
import { pageMeta } from "@/lib/routes";

export const metadata = pageMeta("/pitchdeck");
type Look = "light" | "dark" | "teal";
const BG: Record<Look, string> = { light: "bg-background text-foreground", dark: "bg-foreground text-background", teal: "bg-primary text-primary-foreground" };
const BIG = "text-3xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl xl:text-6xl";
const MID = "text-lg leading-snug sm:text-2xl xl:text-3xl";
const NOTE = "text-sm opacity-80 sm:text-lg";

const CHW = 100_000, PRICE = 149, YEAR = CHW * PRICE * 12;
const taka = (n: number) => `৳${(n / 1e7).toLocaleString("en-US", { maximumFractionDigits: 2 })} crore`;

const SLIDES: { title: string; look: Look; body: ReactNode }[] = [
  { title: "Problem", look: "dark", body: <>
    <h1 className={BIG}>Salma is 34 weeks pregnant. Her head hurts and her sight is blurred.</h1>
    <p className={`${MID} max-w-4xl`}>The nearest hospital with emergency care is 45 minutes away by boat. Her health worker has a paper register and no signal. Nobody knows this is an emergency.</p>
    <p className={NOTE}>Salma is a fictional case. Missed visits, late danger signs, no hospital feedback and empty ORS shelves are the problems we set out to fix.</p></> },
  { title: "Solution", look: "teal", body: <>
    <h2 className={BIG}>Speak once in Bangla. The agents do the paperwork. The health worker decides.</h2>
    <ol className={`${MID} grid gap-3 sm:grid-cols-4 sm:gap-8`}>{["Note becomes a record", "Danger signs turn it Red", "Slip and boat are drafted", "Hospital feedback returns"].map((t, i) => <li key={t} className="border-t border-current pt-3"><span className="font-bold tabular-nums">{i + 1}</span><br />{t}</li>)}</ol></> },
  { title: "Why now", look: "light", body: <>
    <h2 className={BIG}>Three things changed</h2>
    <dl className={`${MID} max-w-5xl space-y-5`}>
      <div><dt className="font-bold">Small models handle mixed Bangla and Banglish.</dt><dd className="text-muted-foreground">At a cost per note that a field budget can carry.</dd></div>
      <div><dt className="font-bold">Browsers work offline and listen.</dt><dd className="text-muted-foreground">A basic smartphone is enough to run the safety rules.</dd></div>
      <div><dt className="font-bold">Bangladesh is writing its data protection rules.</dt><dd className="text-muted-foreground">Health tools will need consent, logs and limits. Verify current legal status.</dd></div>
    </dl></> },
  { title: "Product", look: "light", body: <>
    <h2 className={BIG}>One case, start to finish</h2>
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
      <div className="space-y-3"><p lang="bn" className="text-xl leading-relaxed font-medium sm:text-3xl">&ldquo;সালমা আপার মাথা খুব ব্যথা, চোখে ঝাপসা দেখে, প্রেশার ১৬৮/১১২&rdquo;</p><p className={NOTE}>&ldquo;Salma has a very bad headache, her sight is blurred, pressure 168/112&rdquo;</p></div>
      <div className="space-y-3 border-t-2 border-triage-red pt-4"><p className="text-5xl font-bold text-triage-red sm:text-7xl">96 Red</p><p className={MID}>Severe high blood pressure, severe headache, blurred vision. Refer now. Call 999 or 16263.</p><p className={NOTE}>Rules on the phone decide this with no network. AI may raise a level, never lower it.</p></div>
    </div></> },
  { title: "Market", look: "light", body: <>
    <h2 className={BIG}>Health workers × ৳{PRICE} × 12 months</h2>
    <table className="w-full max-w-5xl text-left text-base sm:text-2xl"><caption className="sr-only">Market size formula. All worker counts are assumptions to verify.</caption>
      <thead><tr className="border-b-2 border-foreground">{["", "Workers (assumed)", "A year"].map((h, i) => <th key={i} scope="col" className="py-2 pr-4 font-semibold">{h || <span className="sr-only">Level</span>}</th>)}</tr></thead>
      <tbody className="divide-y tabular-nums">{([["TAM", "All community health workers in Bangladesh", CHW, YEAR], ["SAM", "30% in NGO or donor programmes", CHW * 0.3, YEAR * 0.3], ["SOM", "5% of that group in three years", CHW * 0.015, YEAR * 0.015]] as [string, string, number, number][]).map(([k, d, w, v]) => <tr key={k}><th scope="row" className="py-3 pr-4 font-bold">{k}<span className="block text-sm font-normal text-muted-foreground sm:text-lg">{d}</span></th><td className="pr-4">{w.toLocaleString("en-US")}</td><td className="font-semibold">{taka(v)}</td></tr>)}</tbody></table>
    <p className={NOTE}><strong>Assumption, verify.</strong> 100,000 workers, 30% and 5% are round planning numbers, not statistics. Change one and the rest follows.</p></> },
  { title: "Business model", look: "light", body: <>
    <h2 className={BIG}>৳149 per health worker per month</h2>
    <ul className={`${MID} max-w-5xl space-y-5`}>
      <li><strong>NGO plan.</strong> Pay per active worker. Start with one area.</li><li><strong>District licence.</strong> A yearly fee for a health office, with training and support.</li><li><strong>Donor-funded rollout.</strong> A funder pays for set-up. The programme keeps the monthly plan.</li>
    </ul>
    <p className={NOTE}>Price is a proposal and has not been tested with buyers. Rules answer for free when the model budget runs out.</p></> },
  { title: "Traction", look: "dark", body: <>
    <h2 className={BIG}>No users yet. Here is the plan.</h2>
    <dl className={`${MID} grid max-w-5xl gap-5 sm:grid-cols-2 sm:gap-x-14`}>
      <div><dt className="font-bold">Have</dt><dd>A working product on synthetic data, with public code, tests and an audit.</dd></div><div><dt className="font-bold">Next 30 days</dt><dd>Talk to 20 health workers and 5 supervisors. Get the rules reviewed by clinicians.</dd></div>
      <div><dt className="font-bold">By day 90</dt><dd>One NGO agrees to a supervised pilot in one upazila.</dd></div><div><dt className="font-bold">We stop if</dt><dd>Workers do not save time, or danger signs are missed.</dd></div>
    </dl>
    <p className={NOTE}>Targets, not results.</p></> },
  { title: "Competition", look: "light", body: <>
    <h2 className={BIG}>The real rival is the paper register</h2>
    <table className="w-full max-w-6xl text-left text-sm sm:text-xl"><caption className="sr-only">How Jotno compares with the alternatives</caption>
      <thead><tr className="border-b-2 border-foreground"><th scope="col" className="py-2 pr-3">Alternative</th><th scope="col" className="py-2 pr-3">Good at</th><th scope="col" className="py-2">What Jotno adds</th></tr></thead>
      <tbody className="divide-y">{[["Paper register", "Always works, no battery", "Due lists, warnings and reports from one note"], ["Form-building apps", "Flexible data collection", "Bangla voice, so there is less to type"], ["National reporting systems", "Official totals", "Help at the doorstep. Jotno feeds them, it does not replace them"], ["General chatbots", "Open questions", "Fixed safety rules, offline use and an audit trail"]].map((r) => <tr key={r[0]}>{r.map((c, i) => i === 0 ? <th key={c} scope="row" className="py-3 pr-3 align-top font-bold">{c}</th> : <td key={c} className="py-3 pr-3 align-top">{c}</td>)}</tr>)}</tbody></table>
    <p className={NOTE}>This is our own reading of each category. Named products should be compared in a pilot.</p></> },
  { title: "Go-to-market", look: "teal", body: <>
    <h2 className={BIG}>One upazila, then a district, then the directorate</h2>
    <ol className={`${MID} max-w-5xl space-y-5`}>
      <li><strong>1. NGO pilot.</strong> One upazila with boats, floods and weak signal. If it works there, it can work elsewhere.</li><li><strong>2. District.</strong> Supervisors bring in the next upazila. The hospital desk joins for referral feedback.</li><li><strong>3. DGHS.</strong> Share results, then ask for a formal DHIS2 link.</li>
    </ol>
    <p className={NOTE}>Planned sequence. No agreement exists with any of these bodies.</p></> },
  { title: "Expansion", look: "light", body: <>
    <h2 className={BIG}>Change the protocol pack, keep the product</h2>
    <p className={MID}><strong>Pack</strong> = language + care schedule + facility list + clinical sign-off</p>
    <ul className={`${MID} grid gap-5 sm:grid-cols-3 sm:gap-10`}>{[["Nepal", "Nepali, hill and Terai transport"], ["Kenya", "Swahili and English, county facilities"], ["Nigeria", "Hausa, Yoruba, Igbo and English"]].map(([c, t]) => <li key={c} className="border-t-2 border-primary pt-3"><strong>{c}</strong><br /><span className="text-muted-foreground">{t}</span></li>)}</ul>
    <p className={NOTE}>Future plan. Each country needs its own clinicians, its own data region and its own permission.</p></> },
  { title: "Team and advisors", look: "light", body: <>
    <h2 className={BIG}>One builder today. Four seats to fill.</h2>
    <div className={`${MID} grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-14`}>
      <p><strong>Builder</strong><br />Product and engineering. Built this with one prompt and a team of AI agents.</p>
      <ul className="space-y-3"><li><strong>Clinical lead</strong>, practising in Bangladesh</li><li><strong>Field lead</strong> who has worked as a health worker</li><li><strong>Partnerships lead</strong> for NGOs and health offices</li><li><strong>NRB advisors</strong>: obstetrics, child health, data protection</li></ul>
    </div>
    <p className={NOTE}>These roles are open. We name nobody until they agree.</p></> },
  { title: "Ask", look: "dark", body: <>
    <h2 className={BIG}>Help us test this with one NGO in one upazila</h2>
    <ul className={`${MID} max-w-5xl space-y-4`}><li><strong>An introduction</strong> to an NGO that works in the haor.</li><li><strong>Two clinicians</strong> to review the triage rules.</li><li><strong>Pilot funding</strong> for six months: phones, training, hosting and an independent safety review. Budget to be set with the partner.</li></ul>
    <p className={MID}>Try it now: <a href="/app/autopilot?play=1" className="underline underline-offset-4">watch the flood day</a> or <a href="/security#red-team" className="underline underline-offset-4">try to break it</a>.</p></> },
];

export default function Page() {
  return (
    <Deck titles={SLIDES.map((s) => s.title)}>
      {SLIDES.map((s, i) => (
        <section key={s.title} id={`slide-${i + 1}`} aria-label={`Slide ${i + 1} of ${SLIDES.length}: ${s.title}`} className={`deck-slide h-full w-full shrink-0 snap-start overflow-y-auto ${BG[s.look]}`}>
          <div className="mx-auto flex min-h-full max-w-7xl flex-col justify-center gap-6 px-5 pt-8 pb-24 sm:gap-10 sm:px-12 lg:px-20">{s.body}</div>
        </section>
      ))}
    </Deck>
  );
}
