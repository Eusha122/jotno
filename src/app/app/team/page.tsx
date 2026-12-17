import { PageHeader } from "@/components/shared/page-header";
import { TeamView } from "@/components/team/team-view";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/team");
export default function Page() {
  return <><PageHeader path="/app/team" /><TeamView /></>;
}
