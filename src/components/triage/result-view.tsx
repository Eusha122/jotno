"use client";
import { Phone } from "lucide-react";
import { RiskBadge } from "@/components/shared";
import { buttonVariants } from "@/components/ui/button";
import type { ClientResult } from "@/lib/agent-client";
import { useT } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { AgentName, TriageOutput } from "@/types/agents";

/** 999 and Shasthya Batayon 16263. Shown with every red case. */
export function EmergencyLinks() {
  const t = useT(), c = buttonVariants({ variant: "outline", className: "min-h-11 border-rose-300 px-4 text-rose-900" });
  return (
    <div className="flex flex-wrap gap-2">
      <a href="tel:999" className={c}><Phone />{t("Call 999 (emergency)", "৯৯৯ (জরুরি)")}</a>
      <a href="tel:16263" className={c}><Phone />{t("Call 16263 (health line)", "১৬২৬৩ (স্বাস্থ্য বাতায়ন)")}</a>
    </div>
  );
}

/** Level, score, next step in both languages and danger signs. */
export function TriageResultView({ output }: { output: Pick<TriageOutput, "level" | "score" | "dangerSigns" | "nextStep" | "nextStepBn" | "aiRaised"> }) {
  const t = useT(), red = output.level === "red";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn("text-4xl font-bold tabular-nums", red ? "text-triage-red" : output.level === "yellow" ? "text-amber-700" : "text-primary")}>{output.score}</span>
        <div><RiskBadge level={output.level} /><p className="mt-0.5 text-xs text-muted-foreground">{t("Urgency score, 0 to 100", "জরুরি মাত্রা, ০ থেকে ১০০")}</p></div>
        {output.aiRaised && <p className="text-sm font-medium">{t("AI raised this level above the rules.", "এআই নিয়মের চেয়ে মাত্রা বাড়িয়েছে।")}</p>}
      </div>
      <div className={cn("rounded-md p-3", red ? "bg-rose-50 text-rose-950" : output.level === "yellow" ? "bg-amber-50 text-amber-950" : "bg-emerald-50 text-emerald-950")}>
        <p lang="bn" className="font-semibold">{output.nextStepBn}</p>
        <p lang="en" className="mt-1 text-sm">{output.nextStep}</p>
      </div>
      {output.dangerSigns.length > 0 && <div><p className="text-sm font-medium">{t("Danger signs", "বিপদচিহ্ন")}</p><ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{output.dangerSigns.map((d) => <li key={d}>{d}</li>)}</ul></div>}
      {red && <EmergencyLinks />}
      <p className="text-xs text-muted-foreground">{t("Decision support only, not a diagnosis. A clinician decides.", "এটি রোগ নির্ণয় নয়, শুধু সিদ্ধান্তে সহায়তা। চিকিৎসক সিদ্ধান্ত নেবেন।")}</p>
    </div>
  );
}

/** What to show when an agent was blocked by Guardian or could not answer. */
export function AgentProblem({ result }: { result: Extract<ClientResult<AgentName>, { ok: false }> | null }) {
  const t = useT();
  if (!result) return null;
  return result.blocked ? (
    <div role="alert" className="rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-950">
      <p className="font-semibold">{t("Guardian blocked this text", "গার্ডিয়ান এই লেখা আটকেছে")}</p>
      <ul className="mt-1 list-disc pl-5">{result.guardian.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      <p className="mt-2">{t(result.guardian.safeReplyEn, result.guardian.safeReplyBn)}</p>
    </div>
  ) : <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{result.error}</p>;
}
