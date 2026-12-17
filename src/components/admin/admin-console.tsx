"use client";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/rbac";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Agents, Cost, Reviews, Workflows, type AgentInfo } from "./ai-admin";
import { People, Tenants } from "./people";
import { AuditLog, Flags, HealthPanel } from "./platform";
import { TABS, type AdminTab } from "./tabs";

export function AdminConsole({ tab, agents, model }: { tab: AdminTab; agents: AgentInfo[]; model: string }) {
  const role = useStore((s) => s.role), pending = useStore((s) => s.runs.filter((r) => r.decision === "pending").length);
  return (
    <div className="min-w-0 space-y-5">
      {role !== "platform_admin" && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><p>You are here as {ROLE_LABEL[role]}. You can look around, but changes need the admin role.</p><a href="/demo-admin" className={buttonVariants({ className: "min-h-11" })}>Continue as demo admin</a></div>}
      <nav aria-label="Admin sections" className="flex flex-wrap gap-1 border-b pb-2">{TABS.map(([id, label]) => <Link key={id} href={`/admin?tab=${id}`} scroll={false} aria-current={tab === id ? "page" : undefined} className={cn("inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium", tab === id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{label}{id === "reviews" && pending > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-xs text-amber-950 tabular-nums">{pending}</span>}</Link>)}</nav>
      {tab === "tenants" && <Tenants />}{tab === "users" && <People />}{tab === "agents" && <Agents info={agents} model={model} />}{tab === "workflows" && <Workflows />}{tab === "reviews" && <Reviews />}
      {tab === "cost" && <Cost />}{tab === "health" && <HealthPanel />}{tab === "audit" && <AuditLog />}{tab === "flags" && <Flags />}
    </div>
  );
}
