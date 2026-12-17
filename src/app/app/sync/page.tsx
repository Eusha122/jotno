import { PageHeader } from "@/components/shared/page-header";
import { SyncClient } from "@/components/sync/sync-client";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/sync");
export default function Page() {
  return <><PageHeader path="/app/sync" /><SyncClient /></>;
}
