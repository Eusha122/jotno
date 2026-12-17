import { ReferralBoard } from "@/components/referrals/referral-board";
import { PageHeader } from "@/components/shared/page-header";
import { pageMeta } from "@/lib/routes";
export const metadata = pageMeta("/app/referrals");
export default function Page() {
  return <><PageHeader path="/app/referrals" /><ReferralBoard /></>;
}
