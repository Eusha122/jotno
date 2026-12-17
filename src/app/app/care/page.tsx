import { CareClient } from "@/components/care/care-client";
import { PageHeader } from "@/components/shared/page-header";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/care");
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, member = (Array.isArray(q.member) ? q.member[0] : q.member) ?? "";
  return <><PageHeader path="/app/care" /><CareClient key={member} member={member} /></>;
}
