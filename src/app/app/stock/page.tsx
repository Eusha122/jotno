import { PageHeader } from "@/components/shared/page-header";
import { StockView } from "@/components/stock/stock-view";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/stock");
export default function Page() {
  return <><PageHeader path="/app/stock" /><StockView /></>;
}
