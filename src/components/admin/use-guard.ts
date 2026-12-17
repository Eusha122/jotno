"use client";
import { toast } from "sonner";
import type { Permission } from "@/lib/rbac";
import { useStore } from "@/lib/store";

/** Runs an admin action only when the current role holds the permission. A refusal is explained and audited. */
export function useGuard() {
  return (p: Permission, fn: () => void) => {
    const s = useStore.getState();
    if (s.rbac[s.role]?.includes(p)) return fn();
    s.log("access.denied", "admin", `${s.role} needs ${p}`, "warn");
    toast.error(`Your role does not have ${p}. Open the demo as admin to use this.`);
  };
}
export const field = "h-11 min-w-0 rounded-md border bg-card px-3 text-sm";
