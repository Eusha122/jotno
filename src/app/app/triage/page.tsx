import { PageHeader } from "@/components/shared/page-header";
import { TriageClient } from "@/components/triage/triage-client";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/triage");
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, c = (Array.isArray(q.case) ? q.case[0] : q.case) ?? "";
  return <><PageHeader path="/app/triage" /><TriageClient key={c} initialCase={c} /></>;
}
