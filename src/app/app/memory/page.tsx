import { PageHeader } from "@/components/shared/page-header";
import { MemoryView } from "@/components/memory/memory-view";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/memory");
export default function Page() {
  return <><PageHeader path="/app/memory" /><MemoryView /></>;
}
