import { PageHeader } from "@/components/shared/page-header";
import { ReportsView } from "@/components/reports/reports-view";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/reports");
export default function Page() {
  return <><PageHeader path="/app/reports" /><ReportsView /></>;
}
