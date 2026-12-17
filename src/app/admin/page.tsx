import { AGENTS } from "@/ai/agents";
import { MODEL_ID } from "@/ai/core/run";
import { AdminConsole } from "@/components/admin/admin-console";
import { toTab } from "@/components/admin/tabs";
import { PageHeader } from "@/components/shared/page-header";
import { pageMeta } from "@/lib/routes";
import { AGENT_NAMES } from "@/types/agents";

export const metadata = pageMeta("/admin");
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const { tab } = await searchParams;
  const agents = AGENT_NAMES.map((name) => { const { title, purpose, version, usesModel } = AGENTS[name]; return { name, title, purpose, version, usesModel }; });
  return <><PageHeader path="/admin" /><AdminConsole tab={toTab(tab)} agents={agents} model={MODEL_ID} /></>;
}
