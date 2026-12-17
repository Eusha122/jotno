import { PageHeader } from "@/components/shared/page-header";
import { LearnView } from "@/components/learn/learn-view";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/learn");
export default function Page() {
  return <><PageHeader path="/app/learn" /><LearnView /></>;
}
