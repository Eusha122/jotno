"use client";
import { useMemo, useState } from "react";
import { Eye, EyeOff, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Tag } from "@/components/evidence/bits";
import { DataTable, KpiTile, Panel, type Column } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { households, members, tenants, users } from "@/data/seed";
import { viewName, viewPhone } from "@/lib/mask";
import { DEFAULT_RBAC, PERMISSIONS, ROLES, ROLE_LABEL, type Permission } from "@/lib/rbac";
import { useStore } from "@/lib/store";
import type { Role, Tenant, User } from "@/types";
import { useGuard } from "./use-guard";

const word = (n: number) => (n >= 85 ? "Good" : n >= 70 ? "Watch" : "Needs help");

export function Tenants() {
  const guard = useGuard(), log = useStore((s) => s.log), referrals = useStore((s) => s.referrals), visits = useStore((s) => s.visits), [viewing, setViewing] = useState<Tenant | null>(null);
  const open = (t: Tenant) => guard("tenant.view_as", () => { setViewing(t); log("tenant.view_as", "tenant", `${t.name}: read-only view opened`, "warn"); toast.success(`Viewing ${t.name}, read-only. This was added to the audit log.`); });
  const close = () => { if (viewing) log("tenant.view_as_ended", "tenant", `${viewing.name}: read-only view closed`); setViewing(null); };
  return (
    <div className="space-y-5">
      {viewing && (
        <section aria-live="polite" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Viewing as {viewing.name}</h2><p className="text-sm">Read-only. Names and phones stay masked. Opening and closing this view is audited.</p></div><Button variant="outline" className="min-h-11" onClick={close}><EyeOff />Stop viewing</Button></div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-foreground sm:grid-cols-4">
            <KpiTile label="Health workers" value={viewing.chws} /><KpiTile label="Households" value={viewing.households} />
            {viewing.id === "t-haor" ? <><KpiTile label="Visits" value={visits.length} /><KpiTile label="Open referrals" value={referrals.filter((r) => !["closed", "refused"].includes(r.status)).length} /></> : <><KpiTile label="Status" value={viewing.status} /><KpiTile label="Country" value={viewing.country} /></>}
          </div>
          {viewing.id === "t-haor" ? <ul className="mt-3 grid gap-x-6 text-sm sm:grid-cols-2">{households.slice(0, 6).map((h) => <li key={h.id} className="flex justify-between gap-2 border-b border-amber-200 py-2"><span>{h.code}, {h.village}</span><span>{viewName(h.headName, "platform_admin")}</span></li>)}</ul> : <p className="mt-3 text-sm">This synthetic tenant has summary figures only. Row level security keeps its records apart from the demo tenant.</p>}
        </section>
      )}
      <Panel title="Tenants" desc="Synthetic demo data. The health score is a seeded figure that stands for sync, coverage and open alerts.">
        <ul className="divide-y">{tenants.map((t) => (
          <li key={t.id} className="grid items-center gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_auto]">
            <div className="min-w-0"><p className="font-medium">{t.name} <Tag tone={t.status === "active" ? "teal" : "amber"}>{t.status}</Tag></p><p className="text-sm text-muted-foreground">{t.country}, {t.plan}. {t.chws} workers, {t.households} households, {t.region}</p></div>
            <div className="text-sm"><p className="flex justify-between"><span>Health: {word(t.health)}</span><span className="font-semibold tabular-nums">{t.health}</span></p><div aria-hidden className="mt-1 h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${t.health}%` }} /></div></div>
            <Button variant="outline" className="min-h-11" onClick={() => open(t)}><Eye />View as tenant</Button>
          </li>))}</ul>
      </Panel>
    </div>
  );
}

export function People() {
  const guard = useGuard(), role = useStore((s) => (s.hydrated ? s.role : "auditor")), rbac = useStore((s) => s.rbac), patch = useStore((s) => s.patch), log = useStore((s) => s.log);
  const cols = useMemo<Column<User>[]>(() => [
    { key: "name", label: "Name", value: (u) => viewName(u.name, role) }, { key: "role", label: "Role", value: (u) => ROLE_LABEL[u.role] }, { key: "area", label: "Area", value: (u) => u.area },
    { key: "phone", label: "Phone", value: (u) => viewPhone(u.phone, role) }, { key: "active", label: "Status", value: (u) => (u.active ? "Active" : "Off") },
  ], [role]);
  const toggle = (r: Role, p: Permission) => guard("users.manage", () => {
    if (r === "platform_admin" && p === "users.manage") { toast.error("This one stays on, so that an admin can never lock everyone out."); return; }
    const on = rbac[r].includes(p); patch({ rbac: { ...rbac, [r]: on ? rbac[r].filter((x) => x !== p) : [...rbac[r], p] } }); log("rbac.changed", "role", `${r}: ${p} ${on ? "removed" : "granted"}`, "warn");
  });
  return (
    <div className="space-y-5">
      <Panel title="Users" desc={`Synthetic staff. ${members.length} patients are not listed here, because admins have no access to patient names.`}><DataTable rows={users} columns={cols} rowKey={(u) => u.id} caption="Users" csvName="jotno-users.csv" /></Panel>
      <Panel title="Roles and permissions" desc="Changes apply at once in this browser and are audited. Server routes and the database keep the default matrix." action={<Button variant="outline" className="min-h-11" onClick={() => guard("users.manage", () => { patch({ rbac: DEFAULT_RBAC }); log("rbac.reset", "role", "Default matrix restored", "warn"); toast.success("Default permissions restored"); })}><RotateCcw />Restore defaults</Button>}>
        <div className="overflow-x-auto"><table className="w-full min-w-[40rem] text-sm"><caption className="sr-only">Permission matrix by role</caption>
          <thead className="bg-muted text-left"><tr><th scope="col" className="px-3 py-2 font-medium">Permission</th>{ROLES.map((r) => <th key={r} scope="col" className="px-3 py-2 text-center font-medium">{ROLE_LABEL[r]}</th>)}</tr></thead>
          <tbody>{PERMISSIONS.map((p) => <tr key={p} className="border-t"><th scope="row" className="px-3 text-left font-mono text-xs font-normal">{p}</th>{ROLES.map((r) => <td key={r} className="text-center"><label className="inline-flex size-11 cursor-pointer items-center justify-center"><input type="checkbox" className="size-5 accent-teal-700" aria-label={`${ROLE_LABEL[r]}: ${p}`} checked={rbac[r].includes(p)} onChange={() => toggle(r, p)} /></label></td>)}</tr>)}</tbody></table></div>
      </Panel>
    </div>
  );
}
