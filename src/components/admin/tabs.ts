export const TABS = [["tenants", "Tenants"], ["users", "Users and roles"], ["agents", "AI agents"], ["workflows", "Workflows"], ["reviews", "Review queue"], ["cost", "Usage and cost"], ["health", "Health"], ["audit", "Audit log"], ["flags", "Feature flags"]] as const;
export type AdminTab = (typeof TABS)[number][0];
export const toTab = (v: unknown): AdminTab => TABS.find(([id]) => id === v)?.[0] ?? "tenants";
