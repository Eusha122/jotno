import type { ReferralStatus } from "@/types";
export const REFERRAL_FLOW: Record<ReferralStatus, ReferralStatus[]> = {
  draft: ["sent"], sent: ["accepted", "refused"], accepted: ["arrived", "refused"], arrived: ["closed"], closed: [], refused: ["draft"],
};
export const canMove = (from: ReferralStatus, to: ReferralStatus) => REFERRAL_FLOW[from].includes(to);
