"use client";
import { useState, type FormEvent } from "react";
import { FlaskConical, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SwitchToSupervisor, useFmt } from "@/components/dashboard/ui";
import { DataTable, Panel, Pill, SimulatedPill, type Column } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TENANT_ID } from "@/data/seed";
import { useCan, useStore, useT } from "@/lib/store";
import { ActionKindSchema, AutomationSchema, EVENT_TYPES, type Automation, type AutomationRun, type DomainEvent, type EventType } from "@/types";

type Bi = [string, string];
type Action = Automation["actions"][number];
type Op = Automation["conditions"][number]["op"];
const FIELD: Record<string, { label: Bi; kind: "number" | "text"; hint: string }> = {
  score: { label: ["the score", "স্কোর"], kind: "number", hint: "70" }, daysOverdue: { label: ["days overdue", "বাকি দিন"], kind: "number", hint: "7" }, daysLeft: { label: ["days of stock left", "মজুদের দিন"], kind: "number", hint: "7" },
  minutes: { label: ["minutes waiting", "অপেক্ষার মিনিট"], kind: "number", hint: "120" }, count: { label: ["the number of cases", "কেসের সংখ্যা"], kind: "number", hint: "3" }, village: { label: ["the village", "গ্রাম"], kind: "text", hint: "Taral" }, level: { label: ["the level", "স্তর"], kind: "text", hint: "yellow" },
};
/** For each trigger: wording, the fields its event carries, and a sensible test event. */
const TRIGGER: Record<EventType, { label: Bi; fields: string[]; sample: DomainEvent["payload"] }> = {
  "triage.red": { label: ["a visit is triaged red", "ভিজিটে লাল ট্রায়াজ হয়"], fields: ["score"], sample: { visitId: "v-test", memberId: "m-002", score: 82 } },
  "dose.overdue": { label: ["a vaccine dose is overdue", "টিকার ডোজ বাকি পড়ে"], fields: ["daysOverdue"], sample: { memberId: "m-039", daysOverdue: 12 } },
  "stock.low": { label: ["a medicine runs low", "ওষুধ কমে যায়"], fields: ["daysLeft"], sample: { medicineId: "md-ors", daysLeft: 3, qty: 120 } },
  "referral.no_arrival": { label: ["a referred patient has not arrived", "রেফার করা রোগী পৌঁছাননি"], fields: ["minutes"], sample: { referralId: "r-003", minutes: 135 } },
  "visits.diarrhoea_cluster": { label: ["diarrhoea cases group in one village within 48 h", "৪৮ ঘণ্টায় এক গ্রামে ডায়রিয়া জমা হয়"], fields: ["count", "village"], sample: { village: "Taral", count: 4 } },
  "visit.saved": { label: ["a visit is saved", "ভিজিট সংরক্ষিত হয়"], fields: ["score", "level"], sample: { visitId: "v-test", level: "yellow", score: 56 } },
  "referral.sent": { label: ["a referral is sent", "রেফারেল পাঠানো হয়"], fields: ["score"], sample: { referralId: "r-003", score: 82 } },
};
const ACTION: Record<Action, Bi> = {
  alert_supervisor: ["alert the supervisor", "সুপারভাইজারকে জানাও"], draft_referral: ["draft a referral", "রেফারেল খসড়া করো"], add_to_route: ["add the home to the route", "বাড়িটি পথে যোগ করো"],
  request_stock: ["request supply", "চাহিদা পাঠাও"], cluster_alert: ["raise a cluster alert", "গুচ্ছ সতর্কতা দাও"], log: ["write it to the log", "লগে লেখো"],
};
const OPS: Record<Op, Bi> = { ">=": ["is at least", "অন্তত"], "<=": ["is at most", "সর্বোচ্চ"], "=": ["is", "সমান"], "!=": ["is not", "সমান নয়"] };
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}`;
const field = "h-11 w-full min-w-0 rounded-md border bg-card px-3";

export function AutomationsView() {
  const t = useT(), { n, dateTime } = useFmt(), rules = useStore((s) => s.automations), history = useStore((s) => s.automationRuns), patch = useStore((s) => s.patch), log = useStore((s) => s.log), emit = useStore((s) => s.emit), role = useStore((s) => s.role), canWrite = useCan("automations.write");
  const [tests, setTests] = useState<Record<string, { id: string; runs: AutomationRun[]; presses: number }>>({}), [building, setBuilding] = useState(false);
  const join = (xs: string[], en: string, bn: string) => xs.join(` ${t(en, bn)} `);
  const sentence = (a: Pick<Automation, "trigger" | "conditions" | "actions">) => {
    const ifs = join(a.conditions.map((c) => `${FIELD[c.field] ? t(...FIELD[c.field].label) : c.field} ${t(...OPS[c.op])} ${n(String(c.value))}`), "and", "এবং"), then = join(a.actions.map((x) => t(...ACTION[x])), "and", "এবং");
    return t(`When ${TRIGGER[a.trigger].label[0]}, if ${ifs || "anything"}, then ${then}.`, `যখন ${TRIGGER[a.trigger].label[1]}, যদি ${ifs || "যেকোনো"} হয়, তবে ${then}।`);
  };
  const result: Record<AutomationRun["result"], [string, "teal" | "amber" | "muted"]> = { executed: [t("Executed", "চলেছে"), "teal"], skipped: [t("Skipped", "বাদ"), "muted"], duplicate: [t("Duplicate", "পুনরাবৃত্তি"), "amber"] };

  function test(a: Automation) {
    const old = tests[a.id], id = old?.id ?? newId(`test-${a.id}`), runs = emit(a.trigger, TRIGGER[a.trigger].sample, id);
    setTests((s) => ({ ...s, [a.id]: { id, runs, presses: (old?.presses ?? 0) + 1 } }));
  }
  function remove(a: Automation) {
    patch({ automations: rules.filter((x) => x.id !== a.id) }); log("automation.deleted", "automation", a.name, "warn");
    toast(t("Rule deleted.", "নিয়ম মোছা হয়েছে।"), { action: { label: t("Undo", "ফিরিয়ে নিন"), onClick: () => { const s = useStore.getState(); if (!s.automations.some((x) => x.id === a.id)) { s.patch({ automations: [...s.automations, a] }); s.log("automation.restored", "automation", a.name); } } } });
  }
  const columns: Column<AutomationRun>[] = [
    { key: "at", label: t("Time", "সময়"), value: (r) => r.at, render: (r) => <span className="whitespace-nowrap">{dateTime(r.at)}</span> },
    { key: "rule", label: t("Rule", "নিয়ম"), value: (r) => { const a = rules.find((x) => x.id === r.automationId); return a ? t(a.name, a.nameBn) : r.automationId; }, className: "min-w-48" },
    { key: "result", label: t("Result", "ফল"), value: (r) => r.result, render: (r) => <Pill tone={result[r.result][1]}>{result[r.result][0]}</Pill> },
    { key: "detail", label: t("Detail", "বিবরণ"), value: (r) => r.detail, className: "min-w-48" },
    { key: "event", label: t("Event id", "ইভেন্ট আইডি"), value: (r) => r.eventId, className: "font-mono text-xs break-all" },
  ];

  return (
    <div className="space-y-8">
      {!canWrite && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"><p className="max-w-prose text-sm">{t("You can read and test rules. Changing them needs a supervisor.", "আপনি নিয়ম পড়তে ও পরীক্ষা করতে পারেন। বদলাতে সুপারভাইজার লাগে।")}</p><SwitchToSupervisor /></div>}

      <section id="rules" className="scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{t("Rules", "নিয়ম")} <span className="text-muted-foreground tabular-nums">({n(rules.length)})</span></h2>{canWrite && !building && <Button className="min-h-11" onClick={() => setBuilding(true)}><Plus />{t("New rule", "নতুন নিয়ম")}</Button>}</div>
        <ul className="mt-3 divide-y rounded-lg border bg-card">{rules.map((a) => {
          const ran = tests[a.id];
          return (
            <li key={a.id} id={a.id} className="scroll-mt-20 p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1"><p className="font-semibold">{t(a.name, a.nameBn)}</p><p className="mt-0.5 text-sm">{sentence(a)}</p><p className="mt-1 text-xs text-muted-foreground tabular-nums">{t(`Ran ${a.runs} times`, `${n(a.runs)} বার চলেছে`)}</p></div>
                <label className="flex min-h-11 shrink-0 items-center gap-2 text-sm"><span>{a.enabled ? t("On", "চালু") : t("Off", "বন্ধ")}</span><Switch checked={a.enabled} disabled={!canWrite} aria-label={`${t("Enable", "চালু করুন")}: ${t(a.name, a.nameBn)}`} onCheckedChange={(v) => { patch({ automations: rules.map((x) => (x.id === a.id ? { ...x, enabled: v } : x)) }); log(v ? "automation.enabled" : "automation.disabled", "automation", a.name, "warn"); }} /></label>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button variant="outline" className="min-h-11" disabled={role === "auditor"} onClick={() => test(a)}><FlaskConical />{ran ? t("Send the same event again", "একই ইভেন্ট আবার পাঠান") : t("Send test event", "পরীক্ষার ইভেন্ট পাঠান")}</Button>
                {ran && <Button variant="ghost" className="min-h-11" onClick={() => setTests((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== a.id)))}>{t("Use a new event", "নতুন ইভেন্ট নিন")}</Button>}
                {canWrite && a.id.startsWith("au-custom") && <Button variant="ghost" className="min-h-11" onClick={() => remove(a)}><Trash2 />{t("Delete rule", "নিয়ম মুছুন")}</Button>}
              </div>
              {ran && <div role="status" className="mt-2 space-y-1.5 rounded-md bg-muted p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2"><SimulatedPill /><span className="font-mono text-xs break-all">{ran.id}</span></p>
                {ran.runs.length ? ran.runs.map((r, i) => { const other = rules.find((x) => x.id === r.automationId); return <p key={r.id + i} className="flex flex-wrap items-center gap-2"><Pill tone={result[r.result][1]}>{result[r.result][0]}</Pill><span>{other && other.id !== a.id ? `${t(other.name, other.nameBn)}: ` : ""}{r.detail}</span></p>; }) : <p>{t("The rule is off, so nothing ran.", "নিয়ম বন্ধ, তাই কিছু চলেনি।")}</p>}
                {ran.presses === 1 && ran.runs.some((r) => r.result === "executed") && <p className="text-muted-foreground">{t("Send the same event again: the rule will not act twice.", "একই ইভেন্ট আবার পাঠান: নিয়ম দুবার কাজ করবে না।")}</p>}
              </div>}
            </li>);
        })}</ul>
        <p className="mt-2 text-sm text-muted-foreground">{t("Test events run the real rule on demo data, so alerts, drafts and requests do appear in the app.", "পরীক্ষার ইভেন্ট ডেমো তথ্যে আসল নিয়ম চালায়, তাই সতর্কতা, খসড়া ও চাহিদা অ্যাপে দেখা যাবে।")}</p>
      </section>

      {building && canWrite && <Builder sentence={sentence} onClose={() => setBuilding(false)} onSave={(a) => { patch({ automations: [...rules, a] }); log("automation.created", "automation", `${a.name}: ${a.trigger}`, "warn"); setBuilding(false); toast.success(t("Rule saved and switched on.", "নিয়ম সংরক্ষিত ও চালু।")); }} />}

      <section id="history" className="scroll-mt-20"><h2 className="mb-2 text-lg font-semibold">{t("Run history", "চলার ইতিহাস")}</h2>
        <DataTable rows={history} columns={columns} rowKey={(r) => `${r.id}-${r.at}-${r.result}`} csvName="automation-runs.csv" caption={t("Automation run history", "অটোমেশনের ইতিহাস")} /></section>
    </div>
  );
}

interface Cond { field: string; op: Op; value: string }
function Builder({ onSave, onClose, sentence }: { onSave: (a: Automation) => void; onClose: () => void; sentence: (a: Pick<Automation, "trigger" | "conditions" | "actions">) => string }) {
  const t = useT(), { n } = useFmt();
  const fresh = (tr: EventType): Cond => { const f = TRIGGER[tr].fields[0]; return { field: f, op: f === "daysLeft" ? "<=" : ">=", value: FIELD[f].hint }; };
  const [name, setName] = useState(""), [trigger, setTrigger] = useState<EventType>("visit.saved"), [conds, setConds] = useState<Cond[]>([fresh("visit.saved")]), [actions, setActions] = useState<Action[]>(["alert_supervisor"]), [err, setErr] = useState("");
  const typed = conds.map((c) => ({ ...c, value: FIELD[c.field].kind === "number" && c.value.trim() ? Number(c.value) : c.value.trim() }));
  const setCond = (i: number, p: Partial<Cond>) => setConds((s) => s.map((c, k) => (k === i ? { ...c, ...p } : c)));
  function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 3) return setErr(t("Give the rule a name of 3 letters or more.", "নিয়মের নাম অন্তত ৩ অক্ষরের দিন।"));
    if (typed.some((c) => c.value === "" || (FIELD[c.field].kind === "number" && !Number.isFinite(c.value)))) return setErr(t("Every condition needs a valid value.", "প্রতিটি শর্তে সঠিক মান দিন।"));
    if (!actions.length) return setErr(t("Choose at least one action.", "অন্তত একটি কাজ বেছে নিন।"));
    const r = AutomationSchema.safeParse({ id: newId("au-custom"), tenantId: TENANT_ID, name: name.trim(), nameBn: name.trim(), enabled: true, trigger, conditions: typed, actions, runs: 0 });
    if (!r.success) return setErr(r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    onSave(r.data);
  }
  return (
    <Panel id="builder" title={t("New rule", "নতুন নিয়ম")}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <label className="block max-w-lg space-y-1 text-sm font-medium"><span>{t("Name", "নাম")}</span><input autoFocus className={field} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block max-w-lg space-y-1 text-sm font-medium"><span>{t("When", "যখন")}</span><select className={field} value={trigger} onChange={(e) => { const tr = e.target.value as EventType; setTrigger(tr); setConds([fresh(tr)]); }}>{EVENT_TYPES.map((x) => <option key={x} value={x}>{t(...TRIGGER[x].label)} ({x})</option>)}</select></label>
        <fieldset className="space-y-2"><legend className="text-sm font-medium">{t("If (all must be true)", "যদি (সব সত্য হতে হবে)")}</legend>
          {conds.map((c, i) => (
            <div key={i} className="grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-[2fr_1.5fr_1fr_auto]">
              <select aria-label={`${t("Field", "ক্ষেত্র")} ${n(i + 1)}`} className={field} value={c.field} onChange={(e) => setCond(i, { field: e.target.value, value: FIELD[e.target.value].hint, op: FIELD[e.target.value].kind === "text" ? "=" : ">=" })}>{TRIGGER[trigger].fields.map((f) => <option key={f} value={f}>{t(...FIELD[f].label)}</option>)}</select>
              <select aria-label={`${t("Comparison", "তুলনা")} ${n(i + 1)}`} className={field} value={c.op} onChange={(e) => setCond(i, { op: e.target.value as Op })}>{(FIELD[c.field].kind === "text" ? (["=", "!="] as const) : ([">=", "<=", "=", "!="] as const)).map((o) => <option key={o} value={o}>{t(...OPS[o])}</option>)}</select>
              <input aria-label={`${t("Value", "মান")} ${n(i + 1)}`} className={field} type={FIELD[c.field].kind} maxLength={40} value={c.value} onChange={(e) => setCond(i, { value: e.target.value })} />
              <Button type="button" variant="ghost" className="min-h-11" disabled={conds.length === 1} onClick={() => setConds((s) => s.filter((_, k) => k !== i))}><Trash2 />{t("Remove", "সরান")}</Button>
            </div>))}
          <Button type="button" variant="outline" className="min-h-11" disabled={conds.length >= 4} onClick={() => setConds((s) => [...s, fresh(trigger)])}><Plus />{t("Add condition", "শর্ত যোগ")}</Button>
        </fieldset>
        <fieldset><legend className="text-sm font-medium">{t("Then", "তবে")}</legend><div className="mt-1 grid max-w-2xl gap-x-4 sm:grid-cols-2">{ActionKindSchema.options.map((a) => <label key={a} className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-primary" checked={actions.includes(a)} onChange={(e) => setActions((s) => (e.target.checked ? [...s, a] : s.filter((x) => x !== a)))} />{t(...ACTION[a])}</label>)}</div></fieldset>
        {actions.length > 0 && <p className="rounded-md bg-muted p-3 text-sm" aria-live="polite">{sentence({ trigger, conditions: typed, actions })}</p>}
        <p role="alert" className="text-sm font-medium text-rose-800">{err}</p>
        <div className="flex flex-wrap gap-2"><Button type="submit" className="min-h-11">{t("Save rule", "নিয়ম সংরক্ষণ")}</Button><Button type="button" variant="ghost" className="min-h-11" onClick={onClose}>{t("Cancel", "বাতিল")}</Button></div>
      </form>
    </Panel>
  );
}
