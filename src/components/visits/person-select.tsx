"use client";
import { useId, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { members as ALL } from "@/data/seed";
import { useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Member } from "@/types";
import { ageText, houseOf, memberOf, pregOf, usePersonName } from "./people";

/** Searchable person picker. Search uses the name this role is allowed to see. */
export function PersonSelect({ value, onChange, people = ALL, label }: { value: string; onChange: (id: string) => void; people?: Member[]; label: string }) {
  const t = useT(), nameOf = usePersonName(), id = useId();
  const [open, setOpen] = useState(false), [q, setQ] = useState("");
  const current = memberOf(value);
  const info = (m: Member) => [ageText(m, t), pregOf(m.id) ? `${pregOf(m.id)!.gestWeeks} ${t("weeks pregnant", "সপ্তাহের গর্ভবতী")}` : "", t(houseOf(m.householdId)?.village ?? "", houseOf(m.householdId)?.villageBn ?? "")].filter(Boolean).join(", ");
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return people.filter((m) => !n || [nameOf(m), m.id, houseOf(m.householdId)?.code, houseOf(m.householdId)?.village, houseOf(m.householdId)?.villageBn].join(" ").toLowerCase().includes(n));
  }, [people, q, nameOf]);
  return (
    <div className="min-w-0" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <p id={`${id}-l`} className="mb-1 text-sm font-medium">{label}</p>
      <button type="button" aria-labelledby={`${id}-l ${id}-v`} aria-expanded={open} aria-controls={`${id}-p`} onClick={() => setOpen((o) => !o)} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border bg-card px-3 py-1.5 text-left hover:bg-muted">
        <span id={`${id}-v`} className="min-w-0"><span className="block truncate font-medium">{nameOf(current)}</span>{current && <span className="block truncate text-xs text-muted-foreground">{info(current)}</span>}</span>
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id={`${id}-p`} className="mt-1 rounded-md border bg-popover p-2">
          <div className="relative"><Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input autoFocus aria-label={t("Search by name, village or household code", "নাম, গ্রাম বা বাড়ির কোড দিয়ে খুঁজুন")} placeholder={t("Name, village or code", "নাম, গ্রাম বা কোড")} value={q} onChange={(e) => setQ(e.target.value)} className="h-11 w-full rounded-md border bg-card pr-3 pl-9" /></div>
          <ul className="mt-1 max-h-64 overflow-y-auto">
            {shown.slice(0, 40).map((m) => (
              <li key={m.id}><button type="button" aria-current={m.id === value ? "true" : undefined} onClick={() => { onChange(m.id); setOpen(false); setQ(""); }} className={cn("min-h-11 w-full rounded-md px-3 py-1.5 text-left hover:bg-muted", m.id === value && "bg-accent text-accent-foreground")}>
                <span className="block font-medium">{nameOf(m)}</span><span className="block text-xs text-muted-foreground">{info(m)}</span></button></li>
            ))}
            {!shown.length && <li className="p-3 text-sm text-muted-foreground">{t("No one matches. Try a village name.", "কেউ মেলেনি। গ্রামের নাম দিয়ে দেখুন।")}</li>}
          </ul>
          {shown.length > 40 && <p className="px-3 pt-1 text-xs text-muted-foreground">{t(`Showing 40 of ${shown.length}. Type to narrow the list.`, `${shown.length} জনের মধ্যে ৪০ জন দেখাচ্ছে। লিখে খুঁজুন।`)}</p>}
        </div>
      )}
    </div>
  );
}
