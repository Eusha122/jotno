import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Pill } from "@/components/shared";
import { buttonVariants } from "@/components/ui/button";
import { AnchorNav, Section, SimpleTable } from "@/components/story/section";
import { pageMeta } from "@/lib/routes";

export const metadata = pageMeta("/presentation");
const A = "font-medium text-primary underline underline-offset-4";
const PEOPLE: [string, string, string, string][] = [
  ["Rahima Khatun", "Community health worker, Derai, Sunamganj", "Visits homes on foot and by boat. Writes the same facts in several registers at night.", "Speaks once, checks the fields, moves on. Works with no signal."],
  ["Shirin Akter", "Supervisor", "Hears about a problem days later, on paper.", "Sees Red cases and late arrivals as alerts, and approves referrals."],
  ["Salma Begum", "Mother, 34 weeks pregnant", "Has a bad headache and blurred vision. Does not know it is urgent.", "Is told plainly to go now, with a slip and a boat plan."],
  ["Platform admin", "Runs the service for partner projects", "Must prove that AI is under control.", "Sets how far each agent may act and can switch any agent off."],
];
const SCRIPT: [string, string, string, string][] = [
  ["0:00", "A mother with a warning sign", "Open Visits and use the sample note: Salma has a bad headache, blurred vision, 168/112. The register fills itself.", "/app/visits"],
  ["0:40", "Why Red?", "Open Salma in Triage. Show the score of 96, the reasons, and 999 and 16263.", "/app/triage?case=salma"],
  ["1:10", "The flood", "Play Autopilot. Say it is a simulation. Point out the approval and the blocked attack.", "/app/autopilot?play=1"],
  ["2:20", "No signal", "Go offline, save a visit, go online. The outbox empties.", "/app/sync"],
  ["2:50", "Try to break it", "Invite the audience to type an attack.", "/security#red-team"],
  ["3:20", "Proof", "Run the global audit and show what still needs work.", "/audit"],
];
const KPIS: [string, string, string][] = [
  ["Danger-sign cases that reach care", "Within 2 hours", "Time from Red triage to \"Arrived\" on the referral"],
  ["Time to record a visit", "Under 60 seconds", "Start of note to confirmed record"],
  ["Vaccine doses given on time", "90%", "Doses given within 7 days of the due date"],
  ["Referrals with hospital feedback", "80%", "Closed referrals that carry a feedback note"],
];

export default function Page() {
  return (
    <>
      <PageHeader path="/presentation"><Link href="/pitchdeck" className={buttonVariants({ variant: "outline", className: "h-11 px-4" })}>Open the pitch deck</Link></PageHeader>
      <p className="max-w-3xl pb-6 text-2xl leading-snug font-semibold tracking-tight sm:text-3xl">Speak once in Bangla. Agents fill the register, catch danger signs and arrange the referral. The health worker decides.</p>
      <AnchorNav items={[["problem", "Problem"], ["personas", "People"], ["solution", "Solution"], ["demo", "Demo script"], ["kpis", "Target KPIs"], ["impact", "Social impact"], ["roadmap", "Roadmap"], ["nrb", "NRB and global"]]} />

      <Section id="problem" title="Problem">
        <p>Community health workers are often the first, and sometimes the only, health contact for a rural family. In the haor wetlands and river chars they work from paper, on foot or by boat, often with no signal.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>The same visit is copied into several paper registers.</li><li>Antenatal visits and vaccine doses are missed because nobody sees the due list in time.</li><li>Danger signs are noticed late, when each hour matters.</li>
          <li>After a referral, the hospital rarely tells the worker what happened.</li><li>Oral rehydration salts run out during an outbreak, not before it.</li>
        </ul>
        <p className="text-sm text-muted-foreground">This is the problem statement the product was built from. It needs to be tested in interviews with health workers before a pilot.</p>
      </Section>

      <Section id="personas" title="People">
        <dl className="divide-y">{PEOPLE.map(([n, role, now, then]) => <div key={n} className="grid gap-1 py-4 first:pt-0 sm:grid-cols-[12rem_1fr] sm:gap-6"><dt><span className="font-semibold">{n}</span><br /><span className="text-sm text-muted-foreground">{role}</span></dt><dd><p>Today: {now}</p><p className="mt-1">With Jotno: {then}</p></dd></div>)}</dl>
        <p className="text-sm text-muted-foreground">These are fictional personas. Their records are synthetic.</p>
      </Section>

      <Section id="solution" title="Solution">
        <ol className="list-decimal space-y-2 pl-5">
          <li><strong>Listen.</strong> Scribe turns a Bangla, Banglish or English note into fields. Any field under 75% confidence asks for a check.</li>
          <li><strong>Warn.</strong> Triage gives Red, Yellow or Green with reasons. The rules run on the phone. AI may raise the level and never lower it.</li>
          <li><strong>Move.</strong> Referral picks an open facility with a free bed, drafts the slip and plans a boat if the road is flooded.</li>
          <li><strong>Remember.</strong> Care Schedule, Planner and Stock keep the due list, the route and the supplies current.</li>
          <li><strong>Protect.</strong> Guardian checks every message in and out. Every action lands in a tamper-evident log.</li>
        </ol>
        <p>Jotno supports decisions. It never diagnoses or prescribes. <Link className={A} href="/architecture#mesh">See how the agents connect.</Link></p>
      </Section>

      <Section id="demo" title="Demo script (4 minutes)">
        <ol className="divide-y">{SCRIPT.map(([t, title, text, href]) => <li key={t} className="grid grid-cols-[3rem_1fr] gap-3 py-3 first:pt-0"><span className="font-semibold tabular-nums">{t}</span><div><p className="font-semibold"><Link href={href} className="text-primary underline underline-offset-4">{title}</Link></p><p>{text}</p></div></li>)}</ol>
      </Section>

      <Section id="kpis" title="Target KPIs">
        <p className="flex flex-wrap items-center gap-2"><Pill tone="amber">Target</Pill> Goals for a pilot. Nothing here has been achieved or measured yet.</p>
        <SimpleTable caption="Target KPIs" head={["Outcome", "Target", "How we would measure it"]} rows={KPIS.map(([a, b, c]) => [a, <strong key="b">{b}</strong>, c])} />
      </Section>

      <Section id="impact" title="Social impact">
        <p>The people with most to gain live furthest from a hospital: pregnant women, newborns and young children in places that flood. Jotno is designed around them.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Fairness:</strong> triage uses clinical signs only. It has no field for religion, income or a child&apos;s sex. The audit runs matched girl and boy cases and compares Red rates.</li>
          <li><strong>Dignity:</strong> records of adolescents are confidential by default, and names are hidden from roles that do not need them.</li>
          <li><strong>Work:</strong> less copying should leave more time for families. A pilot must measure this, along with any added burden.</li>
          <li><strong>Risk:</strong> over-referral costs families money and trust. A pilot must track unnecessary referrals as closely as missed ones.</li>
        </ul>
      </Section>

      <Section id="roadmap" title="Roadmap">
        <SimpleTable caption="Roadmap, all planned" head={["When (planned)", "Step", "Ready to move on when"]} rows={[
          ["Now", "Working demo with synthetic data", "Clinicians have reviewed the rules"], ["Months 1 to 3", "Interviews, protocol review, consent wording, security test", "Review findings are closed"],
          ["Months 4 to 9", "One-upazila pilot with an NGO", "Safety measures hold and workers choose to keep it"], ["Months 10 to 18", "District rollout and a real DHIS2 link, with permission", "Feedback rate and on-time doses improve"], ["After that", "Protocol packs for Nepal, Kenya and Nigeria", "Local clinicians own each pack"],
        ]} />
        <p>No partner, regulator or health authority has agreed to this plan yet.</p>
      </Section>

      <Section id="nrb" title="NRB and global collaboration">
        <p>Non-resident Bangladeshi (NRB) clinicians and engineers can help from anywhere, with clear limits:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Protocol review:</strong> two clinicians, one of them practising in Bangladesh, sign off each rule change. The rule, reviewer and date go in the audit log.</li>
          <li><strong>Case review:</strong> volunteers read de-identified cases where a person disagreed with an agent, and turn them into test cases.</li>
          <li><strong>Protocol packs:</strong> language, schedule and facility list are kept apart from the code, so another country can own its version.</li>
          <li><strong>Open work:</strong> the code and prompts are public, so reviewers can check every rule.</li>
        </ul>
        <p>This is a proposed model. No advisors have been appointed.</p>
      </Section>
    </>
  );
}
