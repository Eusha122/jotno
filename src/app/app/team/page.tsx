import { PageHeader } from "@/components/shared/page-header";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/team");
export default function Page() {
  return <PageHeader path="/app/team" />;
}
