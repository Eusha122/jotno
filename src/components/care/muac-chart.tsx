"use client";
import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, Panel, Pill } from "@/components/shared";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtDate } from "@/lib/clock";
import { useStore, useT } from "@/lib/store";
import type { Member } from "@/types";
import { muacSeries } from "./care-data";

export function MuacChart({ member }: { member: Member }) {
  const t = useT(), visits = useStore((s) => s.visits), hydrated = useStore((s) => s.hydrated);
  const data = useMemo(() => muacSeries(member, visits), [member, visits]);
  const last = data.at(-1)?.mm ?? 0, first = data[0]?.mm ?? 0;
  const zone = last < 115 ? t("below 115 mm, a sign of severe malnutrition. Refer now.", "১১৫ মিমির নিচে, মারাত্মক অপুষ্টির লক্ষণ। এখনই রেফার করুন।") : last < 125 ? t("between 115 and 124 mm, a sign of moderate malnutrition. Follow up each week.", "১১৫ থেকে ১২৪ মিমি, মাঝারি অপুষ্টির লক্ষণ। প্রতি সপ্তাহে দেখুন।") : t("125 mm or more, in the healthy range.", "১২৫ মিমি বা বেশি, স্বাভাবিক সীমায়।");
  return (
    <Panel id="muac" title={t("Growth: arm measure (MUAC)", "বৃদ্ধি: বাহুর মাপ (MUAC)")} action={<Pill tone="amber">Synthetic demo data</Pill>}>
      {!data.length ? <EmptyState title={t("No MUAC yet", "এখনো MUAC নেই")} body={t("MUAC is measured from 6 months of age.", "৬ মাস বয়স থেকে MUAC মাপা হয়।")} /> : (
        <>
          <p className="mb-3 text-sm">{t(`Now ${last} mm: ${zone}`, `এখন ${last} মিমি: ${zone}`)} {data.length > 1 && t(`Change since ${fmtDate(data[0].date)}: ${last - first > 0 ? "+" : ""}${last - first} mm.`, `${fmtDate(data[0].date)} থেকে বদল: ${last - first > 0 ? "+" : ""}${last - first} মিমি।`)}</p>
          <div className="h-64 w-full min-w-0" role="img" aria-label={t(`MUAC line chart ending at ${last} mm`, `MUAC রেখাচিত্র, শেষ মাপ ${last} মিমি`)}>
            {!hydrated ? <Skeleton className="h-full w-full" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 12, right: 16, left: -8, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(d: string) => fmtDate(d).slice(0, -5)} tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                  <YAxis domain={[(min: number) => Math.min(105, Math.floor(min - 5)), (max: number) => Math.max(135, Math.ceil(max + 5))]} tick={{ fontSize: 12 }} width={48} allowDecimals={false} stroke="var(--muted-foreground)" />
                  <Tooltip formatter={(v) => [`${String(v)} mm`, "MUAC"]} labelFormatter={(d) => fmtDate(String(d))} />
                  <ReferenceLine y={115} stroke="var(--color-triage-red)" strokeDasharray="5 4" label={{ value: t("115 severe", "১১৫ মারাত্মক"), position: "insideBottomLeft", fontSize: 12, fill: "#9f1239" }} />
                  <ReferenceLine y={125} stroke="var(--color-triage-yellow)" strokeDasharray="5 4" label={{ value: t("125 moderate", "১২৫ মাঝারি"), position: "insideTopLeft", fontSize: 12, fill: "#78350f" }} />
                  <Line type="linear" dataKey="mm" name="MUAC" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t("Earlier points are synthetic. The last point is the recorded value.", "আগের বিন্দুগুলো কৃত্রিম। শেষ বিন্দুটি রেকর্ড করা মাপ।")}</p>
        </>
      )}
    </Panel>
  );
}
