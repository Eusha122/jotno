import { PageHeader } from "@/components/shared/page-header";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/architecture");
export default function Page() {
  return <PageHeader path="/architecture" />;
}
