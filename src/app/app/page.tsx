import { PageHeader } from "@/components/shared/page-header";
import { Dashboard } from "@/components/dashboard/dashboard";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app");
export default function Page() {
  return <><PageHeader path="/app" /><Dashboard /></>;
}
