import type { Role } from "@/types";
export const ROLES: Role[] = ["chw", "supervisor", "platform_admin", "auditor"];
export const ROLE_LABEL: Record<Role, string> = { chw: "Community health worker", supervisor: "Supervisor", platform_admin: "Platform admin", auditor: "Auditor (read-only)" };
export const PERMISSIONS = [
  "visits.read", "visits.write", "triage.run", "referrals.read", "referrals.write", "referrals.approve", "stock.read", "stock.write",
  "reports.read", "team.read", "pii.read", "confidential.read", "agents.configure", "automations.write", "users.manage", "audit.read", "flags.write", "tenant.view_as",
] as const;
export type Permission = (typeof PERMISSIONS)[number];
export type RbacMatrix = Record<Role, Permission[]>;
export const DEFAULT_RBAC: RbacMatrix = {
  chw: ["visits.read", "visits.write", "triage.run", "referrals.read", "referrals.write", "stock.read", "stock.write", "pii.read"],
  supervisor: ["visits.read", "triage.run", "referrals.read", "referrals.write", "referrals.approve", "stock.read", "stock.write", "reports.read", "team.read", "pii.read", "confidential.read", "automations.write", "audit.read"],
  platform_admin: ["reports.read", "team.read", "agents.configure", "automations.write", "users.manage", "audit.read", "flags.write", "tenant.view_as"],
  auditor: ["reports.read", "audit.read"],
};
export const can = (role: Role, p: Permission, matrix: RbacMatrix = DEFAULT_RBAC) => matrix[role]?.includes(p) ?? false;
