import { PageHeader } from "@/components/shared/page-header";
import { AutomationsView } from "@/components/automations/automations-view";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/automations");
export default function Page() {
  return <><PageHeader path="/app/automations" /><AutomationsView /></>;
}
