"use client";
import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { downloadFile } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SALMA_ID, households, members, pregnancies, vaccinations } from "@/data/seed";
import { viewName } from "@/lib/mask";
import { useStore } from "@/lib/store";

const PEOPLE = members.filter((m, i) => m.id === SALMA_ID || (i < 60 && !m.confidential)).slice(0, 12);
const PURPOSES: [string, string][] = [["care", "Keep a health record for home visits"], ["referral", "Share this record with the hospital on a referral"], ["ai", "Use AI to draft notes, with names removed first"], ["reports", "Count this person in reports, without a name"]];

/** Working demo of access, erasure and consent on the data held in this browser. */
export function PrivacyTools() {
  const s = useStore(), [id, setId] = useState(SALMA_ID), [sure, setSure] = useState(false), [msg, setMsg] = useState("");
  const m = members.find((x) => x.id === id)!, role = s.hydrated ? s.role : "auditor", erased = s.consents[`${id}:erased`] === true;
  const label = (x: (typeof members)[number]) => `${viewName(x.name, role, x.confidential)} (${x.id})`;
  const mine = () => ({ visits: s.visits.filter((v) => v.memberId === id), referrals: s.referrals.filter((r) => r.memberId === id), facts: s.memoryFacts.filter((f) => f.subject === m.name) });
  function exportData() {
    const hh = households.find((h) => h.id === m.householdId), d = mine(), readable = s.rbac[role].includes("pii.read") && (!m.confidential || s.rbac[role].includes("confidential.read"));
    if (!readable) { setMsg("Your role cannot export a person's record. Open the demo as a health worker to try it."); s.log("privacy.export_denied", "member", id, "warn"); return; }
    const out = { notice: "Synthetic demo data", exportedAt: new Date().toISOString(), person: erased ? { id, name: "Anonymised" } : m, household: erased ? null : hh && { code: hh.code, village: hh.village }, pregnancies: erased ? [] : pregnancies.filter((p) => p.memberId === id), vaccinations: erased ? [] : vaccinations.filter((v) => v.memberId === id), visits: d.visits, referrals: d.referrals, remembered: d.facts, consents: Object.fromEntries(PURPOSES.map(([k]) => [k, s.consents[`${id}:${k}`] ?? null])) };
    downloadFile(`jotno-export-${id}.json`, JSON.stringify(out, null, 2), "application/json"); s.log("privacy.exported", "member", `${id}: ${d.visits.length} visits, ${d.referrals.length} referrals`); setMsg(`Exported ${d.visits.length} visits and ${d.referrals.length} referrals for ${id}.`);
  }
  function erase() {
    const d = mine();
    s.patch({
      visits: s.visits.map((v) => (v.memberId === id ? { ...v, memberId: "anonymised", householdId: "anonymised", note: "" } : v)), referrals: s.referrals.map((r) => (r.memberId === id ? { ...r, memberId: "anonymised", feedback: null } : r)), memoryFacts: s.memoryFacts.filter((f) => f.subject !== m.name),
      consents: { ...Object.fromEntries(Object.entries(s.consents).filter(([k]) => !k.startsWith(`${id}:`))), [`${id}:erased`]: true },
    });
    s.log("privacy.erased", "member", `${id}: ${d.visits.length} visits and ${d.referrals.length} referrals anonymised, ${d.facts.length} remembered facts deleted`, "warn");
    setSure(false); setMsg(`${d.visits.length} visits and ${d.referrals.length} referrals no longer point to ${id}. ${d.facts.length} remembered facts were deleted.`); toast.success("Record anonymised in this browser");
  }
  const consent = (k: string, v: boolean) => { s.patch({ consents: { ...s.consents, [`${id}:${k}`]: v } }); s.log(v ? "consent.granted" : "consent.withdrawn", "consent", `${id}: ${k}`, v ? "info" : "warn"); };
  return (
    <div className="space-y-5 rounded-lg border bg-card p-4 sm:p-5">
      <label className="block max-w-sm text-sm font-medium">Person (synthetic)<select className="mt-1 h-11 w-full rounded-md border bg-card px-3" value={id} onChange={(e) => { setId(e.target.value); setSure(false); setMsg(""); }}>{PEOPLE.map((p) => <option key={p.id} value={p.id}>{label(p)}</option>)}</select></label>
      <fieldset disabled={erased}><legend className="text-sm font-medium">Consent, asked one purpose at a time</legend>
        <ul className="mt-1 divide-y">{PURPOSES.map(([k, d]) => { const v = s.consents[`${id}:${k}`]; return <li key={k} className="flex min-h-12 items-center justify-between gap-3 text-sm"><span>{d}</span><span className="flex items-center gap-2"><Switch aria-label={d} checked={v === true} disabled={erased} onCheckedChange={(x) => consent(k, x)} />{v === undefined ? "Not asked" : v ? "Yes" : "No"}</span></li>; })}</ul></fieldset>
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" onClick={exportData}><Download />Export this person&apos;s data</Button>
        {erased ? <p className="flex min-h-11 items-center text-sm font-medium">Already anonymised in this browser</p> : sure ? <><Button variant="destructive" className="min-h-11" onClick={erase}><Trash2 />Yes, anonymise {id}</Button><Button variant="outline" className="min-h-11" onClick={() => setSure(false)}>Keep the record</Button></> : <Button variant="outline" className="min-h-11" onClick={() => setSure(true)}><Trash2 />Delete or anonymise</Button>}
      </div>
      <p role="status" className="text-sm empty:hidden">{msg}</p>
      <p className="text-sm text-muted-foreground">This works on the demo data in your browser and writes to the audit log. Reset the demo to bring the record back. The base register is part of the demo files and is not erased.</p>
    </div>
  );
}
