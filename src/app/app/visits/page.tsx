import { PageHeader } from "@/components/shared/page-header";
import { VisitsClient } from "@/components/visits/visits-client";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/visits");
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, note = one(q.note).slice(0, 2000), member = one(q.member);
  return <><PageHeader path="/app/visits" /><VisitsClient key={`${note}|${member}`} note={note} member={member} /></>;
}
