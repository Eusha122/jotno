import { Autopilot } from "@/components/autopilot/autopilot";
import { RedTeamBox } from "@/components/autopilot/red-team-box";
import { SCENARIO } from "@/components/autopilot/scenario";
import { SimulatedPill } from "@/components/shared";
import { HeaderText } from "@/components/shared/header-text";
import { PageHeader } from "@/components/shared/page-header";
import { fmtTime } from "@/lib/clock";
import { pageMeta } from "@/lib/routes";

export const metadata = pageMeta("/app/autopilot");
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { play } = await searchParams;
  return (
    <div className="min-w-0 space-y-8">
      <div><PageHeader path="/app/autopilot"><SimulatedPill /></PageHeader><Autopilot key={play === "1" ? "play" : "idle"} autoStart={play === "1"} /></div>
      <RedTeamBox />
      <section id="script" className="scroll-mt-20">
        <details className="rounded-lg border bg-card">
          <summary className="flex min-h-12 cursor-pointer items-center px-4 font-medium"><HeaderText en={`Read all ${SCENARIO.length} scripted events as text`} bn="সব ৪০টি ঘটনা লেখা আকারে পড়ুন" /></summary>
          <ol className="list-decimal space-y-2 border-t py-4 pr-4 pl-10 text-sm">
            {SCENARIO.map((e) => <li key={e.n}><strong>{fmtTime(e.at)} {e.from}{e.to ? ` to ${e.to}` : ""}:</strong> {e.decision}. <span className="text-muted-foreground">Reason: {e.reason}. Confidence {Math.round(e.confidence * 100)}%.</span></li>)}
          </ol>
        </details>
      </section>
    </div>
  );
}
