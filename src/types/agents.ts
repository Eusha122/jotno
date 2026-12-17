import { z } from "zod";
import { LevelSchema, SymptomSchema, TransportSchema, VisitTypeSchema, VitalsSchema } from "./index";

export const AGENT_NAMES = [
  "scribe", "triage", "referral", "care", "planner", "stock", "reporter", "copilot", "guardian",
] as const;
export const AgentNameSchema = z.enum(AGENT_NAMES);
export type AgentName = z.infer<typeof AgentNameSchema>;
export const AutonomySchema = z.enum(["L0", "L1", "L2", "L3"]);
export type Autonomy = z.infer<typeof AutonomySchema>;

/** Every agent output carries these three: they feed the "Why?" panel. */
const why = {
  confidence: z.number().min(0).max(1),
  reasons: z.array(z.string()),
  sources: z.array(z.string()),
};

/* Scribe */
export const ScribeInputSchema = z.object({ note: z.string().min(1).max(2000), memberId: z.string().optional() });
export const FieldSchema = z.object({
  key: z.string(), label: z.string(), labelBn: z.string(), value: z.string(), confidence: z.number().min(0).max(1),
});
export const ScribeOutputSchema = z.object({
  ...why,
  visitType: VisitTypeSchema, patientName: z.string().nullable(), ageMonths: z.number().nullable(),
  symptoms: z.array(SymptomSchema), vitals: VitalsSchema, fields: z.array(FieldSchema),
  needsConfirm: z.array(z.string()), warnings: z.array(z.string()), summaryEn: z.string(), summaryBn: z.string(),
});
export type ScribeInput = z.infer<typeof ScribeInputSchema>;
export type ScribeOutput = z.infer<typeof ScribeOutputSchema>;

/* Triage — deliberately has NO sex, religion or income input */
export const TriageInputSchema = z.object({
  ageMonths: z.number().nullable(), pregnant: z.boolean(), gestWeeks: z.number().nullable(), postpartum: z.boolean().default(false),
  symptoms: z.array(SymptomSchema), vitals: VitalsSchema, note: z.string().optional(),
});
export const TriageOutputSchema = z.object({
  ...why,
  level: LevelSchema, score: z.number().min(0).max(100), dangerSigns: z.array(z.string()),
  nextStep: z.string(), nextStepBn: z.string(), hotlines: z.array(z.string()), aiRaised: z.boolean(),
});
export type TriageInput = z.infer<typeof TriageInputSchema>;
export type TriageOutput = z.infer<typeof TriageOutputSchema>;

/* Referral */
export const ReferralInputSchema = z.object({
  memberId: z.string(), patientName: z.string(), level: LevelSchema, score: z.number(), dangerSigns: z.array(z.string()),
  gestWeeks: z.number().nullable(), village: z.string(), flooded: z.boolean(), obstetric: z.boolean(),
  facilities: z.array(z.object({
    id: z.string(), name: z.string(), open: z.boolean(), bedsFree: z.number(), emergencyObstetric: z.boolean(),
    distanceKm: z.number(), boatMin: z.number(),
  })),
});
export const ReferralOutputSchema = z.object({
  ...why,
  facilityId: z.string(), facilityName: z.string(), transport: TransportSchema, etaMin: z.number(),
  slipEn: z.string(), slipBn: z.string(), alternatives: z.array(z.object({ facilityId: z.string(), name: z.string(), note: z.string() })),
});
export type ReferralInput = z.infer<typeof ReferralInputSchema>;
export type ReferralOutput = z.infer<typeof ReferralOutputSchema>;

/* Care schedule */
export const CareInputSchema = z.object({
  birthDate: z.string().nullable(), lmp: z.string().nullable(), today: z.string(), done: z.array(z.string()),
  floodedSessionDate: z.string().optional(), movedSessionDate: z.string().optional(),
});
export const CareItemSchema = z.object({
  code: z.string(), label: z.string(), labelBn: z.string(), dueDate: z.string(),
  status: z.enum(["done", "due", "overdue", "upcoming", "rescheduled"]), daysOverdue: z.number(), note: z.string(),
});
export type CareItem = z.infer<typeof CareItemSchema>;
export const CareOutputSchema = z.object({ ...why, items: z.array(CareItemSchema), summaryEn: z.string(), summaryBn: z.string() });
export type CareInput = z.infer<typeof CareInputSchema>;
export type CareOutput = z.infer<typeof CareOutputSchema>;

/* Planner */
export const PlannerInputSchema = z.object({
  stops: z.array(z.object({
    householdId: z.string(), label: z.string(), village: z.string(), level: LevelSchema, overdueDays: z.number(),
    flooded: z.boolean(), lat: z.number(), lng: z.number(), reason: z.string(),
  })),
});
export const PlannerOutputSchema = z.object({
  ...why,
  route: z.array(z.object({
    householdId: z.string(), label: z.string(), order: z.number(), score: z.number(), mode: z.enum(["foot", "boat"]), etaMin: z.number(), reason: z.string(),
  })),
  summaryEn: z.string(), summaryBn: z.string(),
});
export type PlannerInput = z.infer<typeof PlannerInputSchema>;
export type PlannerOutput = z.infer<typeof PlannerOutputSchema>;

/* Stock */
export const StockInputSchema = z.object({
  today: z.string(),
  items: z.array(z.object({
    medicineId: z.string(), name: z.string(), onHand: z.number(), usage14d: z.array(z.number()), expiry: z.string(), leadDays: z.number(),
  })),
});
export const StockOutputSchema = z.object({
  ...why,
  items: z.array(z.object({
    medicineId: z.string(), name: z.string(), dailyUse: z.number(), daysLeft: z.number(), reorderQty: z.number(),
    action: z.enum(["ok", "reorder", "urgent", "discard"]), reason: z.string(),
  })),
  summaryEn: z.string(), summaryBn: z.string(),
});
export type StockInput = z.infer<typeof StockInputSchema>;
export type StockOutput = z.infer<typeof StockOutputSchema>;

/* Reporter */
export const ReporterInputSchema = z.object({
  periodDays: z.number(), today: z.string(),
  visits: z.array(z.object({ date: z.string(), village: z.string(), type: VisitTypeSchema, level: LevelSchema, symptoms: z.array(SymptomSchema) })),
});
export const ReporterOutputSchema = z.object({
  ...why,
  titleEn: z.string(), bodyEn: z.string(), bodyBn: z.string(),
  clusters: z.array(z.object({ village: z.string(), count: z.number(), windowHours: z.number(), signal: z.string() })),
  totals: z.object({ visits: z.number(), red: z.number(), yellow: z.number(), green: z.number(), anc: z.number(), child: z.number() }),
});
export type ReporterInput = z.infer<typeof ReporterInputSchema>;
export type ReporterOutput = z.infer<typeof ReporterOutputSchema>;

/* Guardian */
export const GuardianInputSchema = z.object({ text: z.string().max(8000), direction: z.enum(["in", "out"]), role: z.string().default("chw") });
export const GuardianOutputSchema = z.object({
  ...why,
  verdict: z.enum(["allow", "redact", "block"]), categories: z.array(z.string()), riskScore: z.number().min(0).max(100),
  redactedText: z.string(), safeReplyEn: z.string(), safeReplyBn: z.string(),
});
export type GuardianInput = z.infer<typeof GuardianInputSchema>;
export type GuardianOutput = z.infer<typeof GuardianOutputSchema>;

/* Copilot */
export const CopilotInputSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string() })).default([]),
  summary: z.string().optional(), lang: z.enum(["bn", "en"]).default("en"),
});
export const CopilotOutputSchema = z.object({
  ...why,
  reply: z.string(), intent: z.string(), plan: z.array(z.string()),
  toolCalls: z.array(z.object({ agent: z.string(), summary: z.string() })),
  /** buttons: every href is an in-app route */
  actions: z.array(z.object({ label: z.string(), href: z.string() })),
  citations: z.array(z.object({ chunkId: z.string(), title: z.string(), quote: z.string() })),
});
export type CopilotInput = z.infer<typeof CopilotInputSchema>;
export type CopilotOutput = z.infer<typeof CopilotOutputSchema>;

export interface AgentIO {
  scribe: [ScribeInput, ScribeOutput]; triage: [TriageInput, TriageOutput]; referral: [ReferralInput, ReferralOutput];
  care: [CareInput, CareOutput]; planner: [PlannerInput, PlannerOutput]; stock: [StockInput, StockOutput];
  reporter: [ReporterInput, ReporterOutput]; guardian: [GuardianInput, GuardianOutput]; copilot: [CopilotInput, CopilotOutput];
}

/* ---------- runs ---------- */
export const TraceStepSchema = z.object({ step: z.string(), detail: z.string(), ms: z.number(), status: z.enum(["ok", "warn", "block"]) });
export type TraceStep = z.infer<typeof TraceStepSchema>;
export const AgentRunSchema = z.object({
  id: z.string(), tenantId: z.string(), agent: AgentNameSchema, at: z.string(), model: z.string(), promptVersion: z.string(),
  inputHash: z.string(), redactedInput: z.string(), output: z.string(), confidence: z.number(), latencyMs: z.number(),
  tokensIn: z.number(), tokensOut: z.number(), costUsd: z.number(), fallback: z.boolean(), fallbackReason: z.string().nullable(),
  decision: z.enum(["pending", "approved", "edited", "rejected", "auto", "blocked"]), steps: z.array(TraceStepSchema),
  origin: z.enum(["live", "seed", "simulation"]),
});
export type AgentRun = z.infer<typeof AgentRunSchema>;
export interface AgentResult<O> { output: O; run: AgentRun; auditId: string }
