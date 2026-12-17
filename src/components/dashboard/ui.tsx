"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, UserCog } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { fmtDate, fmtTime, toBnDigits } from "@/lib/clock";
import { useStore, useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { LevelRow } from "./metrics";

const MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const dayOf = (iso: string) => (iso.length > 10 ? new Date(Date.parse(iso) + 6 * 3_600_000).toISOString() : iso);

/** Numbers and dates in the chosen language. */
export function useFmt() {
  const bn = useStore((s) => s.lang) === "bn";
  const n = (x: string | number) => (bn ? toBnDigits(x) : String(x));
  const date = (iso: string) => { const d = dayOf(iso); return bn ? toBnDigits(`${+d.slice(8, 10)} ${MONTHS_BN[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`) : fmtDate(d); };
  const day = (iso: string) => { const d = dayOf(iso); return bn ? toBnDigits(`${+d.slice(8, 10)}/${+d.slice(5, 7)}`) : fmtDate(d).split(" ").slice(0, 2).join(" "); };
  return { n, date, day, dateTime: (iso: string) => `${date(iso)}, ${n(fmtTime(iso))}` };
}

/** Emergency numbers, shown beside every red case. */
export function EmergencyLinks({ className }: { className?: string }) {
  const t = useT(), { n } = useFmt();
  return (
    <span className={cn("flex flex-wrap items-center gap-x-3 text-sm", className)}>
      {["999", "16263"].map((x) => <a key={x} href={`tel:${x}`} aria-label={`${t("Call", "কল করুন")} ${x}`} className="inline-flex min-h-11 items-center gap-1 font-semibold text-rose-800 underline underline-offset-4"><Phone aria-hidden className="size-4" />{n(x)}</a>)}
    </span>
  );
}

/** Demo only: changes the signed demo session to the supervisor role. */
export function SwitchToSupervisor() {
  const t = useT(), setRole = useStore((s) => s.setRole), router = useRouter(), [busy, setBusy] = useState(false);
  return (
    <Button className="min-h-11" disabled={busy} onClick={async () => {
      setBusy(true); setRole("supervisor");
      try {
        const r = await fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: "supervisor" }) });
        if (!r.ok) throw new Error();
        router.refresh();
      } catch { toast.info(t("Switched on this phone only. The server session did not change.", "শুধু এই ফোনে বদলেছে। সার্ভারের সেশন বদলায়নি।")); }
      setBusy(false);
    }}><UserCog />{t("Switch to supervisor view (demo)", "সুপারভাইজার ভিউতে যান (ডেমো)")}</Button>
  );
}

const SERIES = [["red", "Red", "লাল", "var(--chart-3)"], ["yellow", "Yellow", "হলুদ", "var(--chart-2)"], ["green", "Green", "সবুজ", "var(--chart-1)"]] as const;
const TICK = { fontSize: 12, fill: "var(--muted-foreground)" };
export const TOOLTIP = { contentStyle: { borderRadius: 8, border: "1px solid var(--border)", background: "var(--card)", color: "var(--foreground)", fontSize: 13 }, cursor: { fill: "var(--muted)" } };

/** Visits stacked by triage level. The summary says in words what the bars show. */
export function LevelBars({ rows, summary, horizontal = false, height = 220 }: { rows: LevelRow[]; summary: string; horizontal?: boolean; height?: number }) {
  const t = useT(), { n } = useFmt();
  return (
    <figure className="min-w-0">
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{SERIES.map(([k, en, bn, c]) => <li key={k} className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-sm" style={{ background: c }} />{t(en, bn)}<span className="text-muted-foreground tabular-nums">{n(rows.reduce((s, r) => s + r[k], 0))}</span></li>)}</ul>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 4, right: 8, bottom: 0, left: horizontal ? 8 : -24 }} accessibilityLayer={false}>
            <CartesianGrid vertical={horizontal} horizontal={!horizontal} stroke="var(--border)" />
            {horizontal
              ? [<XAxis key="x" type="number" allowDecimals={false} tick={TICK} tickFormatter={n} tickLine={false} axisLine={false} />, <YAxis key="y" type="category" dataKey="label" width={92} tick={TICK} tickLine={false} axisLine={false} />]
              : [<XAxis key="x" dataKey="label" tick={TICK} tickLine={false} axisLine={false} />, <YAxis key="y" allowDecimals={false} tick={TICK} tickFormatter={n} tickLine={false} axisLine={false} />]}
            <Tooltip {...TOOLTIP} formatter={(v) => n(String(v))} />
            {SERIES.map(([k, en, bn, c]) => <Bar key={k} dataKey={k} name={t(en, bn)} stackId="a" fill={c} stroke="var(--card)" strokeWidth={1} maxBarSize={36} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-sm text-muted-foreground">{summary}</figcaption>
    </figure>
  );
}

/** One plain series, for usage and coverage. */
export function PlainBars({ rows, name, summary, unit = "", horizontal = false, height = 200 }: { rows: { label: string; value: number }[]; name: string; summary: string; unit?: string; horizontal?: boolean; height?: number }) {
  const { n } = useFmt();
  return (
    <figure className="min-w-0">
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 18, right: horizontal ? 40 : 8, bottom: 0, left: horizontal ? 8 : -24 }} accessibilityLayer={false}>
            <CartesianGrid vertical={horizontal} horizontal={!horizontal} stroke="var(--border)" />
            {horizontal
              ? [<XAxis key="x" type="number" domain={unit === "%" ? [0, 100] : undefined} tick={TICK} tickFormatter={(v) => n(v) + unit} tickLine={false} axisLine={false} />, <YAxis key="y" type="category" dataKey="label" width={104} tick={TICK} tickLine={false} axisLine={false} />]
              : [<XAxis key="x" dataKey="label" tick={TICK} tickLine={false} axisLine={false} />, <YAxis key="y" allowDecimals={false} tick={TICK} tickFormatter={n} tickLine={false} axisLine={false} />]}
            <Tooltip {...TOOLTIP} formatter={(v) => n(String(v)) + unit} />
            <Bar dataKey="value" name={name} fill="var(--chart-4)" maxBarSize={28} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} isAnimationActive={false} label={{ position: horizontal ? "right" : "top", fontSize: 12, fill: "var(--foreground)", formatter: (v: unknown) => n(String(v)) + unit }} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-sm text-muted-foreground">{summary}</figcaption>
    </figure>
  );
}
