import { AuditRunner } from "@/components/evidence/audit-report";
import { Grid, Section, Tag } from "@/components/evidence/bits";
import { PageHeader } from "@/components/shared/page-header";
import { pageMeta } from "@/lib/routes";
import { runAudit } from "./checks";
import { CHECK_LIST, POINTS } from "./types";

export const metadata = pageMeta("/audit");
export const dynamic = "force-dynamic";
export default async function Page() {
  const initial = await runAudit();
  return (
    <>
      <PageHeader path="/audit" />
      <p className="mb-6 max-w-prose">The audit tests this running app and reports what it finds, including gaps that would stop a real pilot. A high finding here is expected: the clinical rules have not been signed off.</p>
      <AuditRunner initial={initial} />
      <div className="mt-10 space-y-8">
        <Section id="checks" title={`What the ${CHECK_LIST.length} checks do`} lead="Checks that need the network run only when you press the button.">
          <Grid caption="Audit checks" head={["Check", "Domain", "How it works", "Runs"]} rows={CHECK_LIST.map((c) => [c.title, c.domain, c.how, c.network ? <Tag key="n" tone="amber">On button</Tag> : <Tag key="n" tone="teal">Page load and button</Tag>])} />
        </Section>
        <Section id="scoring" title="How the score works">
          <p className="max-w-prose">Each finding earns points: pass {POINTS.pass}, low {POINTS.low}, medium {POINTS.medium}, high {POINTS.high}. A domain score is the average of its findings. The overall score is the average of the domains, so one busy domain cannot hide another. It is a self-check, not a certification or an outside audit.</p>
        </Section>
      </div>
    </>
  );
}
