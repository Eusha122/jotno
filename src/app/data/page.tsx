import { PageHeader } from "@/components/shared/page-header";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/data");
export default function Page() {
  return <PageHeader path="/data" />;
}
