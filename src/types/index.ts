import { z } from "zod";

/* ---------- enums ---------- */
export const RoleSchema = z.enum(["chw", "supervisor", "platform_admin", "auditor"]);
export type Role = z.infer<typeof RoleSchema>;
export const LevelSchema = z.enum(["red", "yellow", "green"]);
export type Level = z.infer<typeof LevelSchema>;
export const VisitTypeSchema = z.enum(["anc", "pnc", "child", "general"]);
export type VisitType = z.infer<typeof VisitTypeSchema>;
export const TransportSchema = z.enum(["boat", "van", "ambulance", "foot"]);
export type Transport = z.infer<typeof TransportSchema>;

export const SYMPTOMS = [
  "severe_headache", "blurred_vision", "convulsion", "vaginal_bleeding", "severe_abdominal_pain",
  "reduced_fetal_movement", "swelling", "fever", "cough", "chest_indrawing", "breathing_difficulty",
  "diarrhoea", "sunken_eyes", "blood_in_stool", "unable_to_drink", "poor_appetite", "vomits_everything",
  "lethargic", "missed_vaccine", "foul_discharge",
] as const;
export const SymptomSchema = z.enum(SYMPTOMS);
export type Symptom = z.infer<typeof SymptomSchema>;

/** null = not recorded. Every vital is optional. */
export const VitalsSchema = z.object({
  systolic: z.number().min(40).max(300).nullish(),
  diastolic: z.number().min(20).max(200).nullish(),
  tempC: z.number().min(30).max(45).nullish(),
  respRate: z.number().min(5).max(150).nullish(),
  muacMm: z.number().min(60).max(400).nullish(),
  weightKg: z.number().min(0.5).max(200).nullish(),
  durationDays: z.number().min(0).max(365).nullish(),
});
export type Vitals = z.infer<typeof VitalsSchema>;

/* ---------- entities (every row carries tenantId) ---------- */
export const TenantSchema = z.object({
  id: z.string(), name: z.string(), country: z.string(), plan: z.string(), region: z.string(),
  chws: z.number(), households: z.number(), health: z.number(), status: z.enum(["active", "pilot", "paused"]),
});
export type Tenant = z.infer<typeof TenantSchema>;

export const UserSchema = z.object({
  id: z.string(), tenantId: z.string(), name: z.string(), nameBn: z.string(), role: RoleSchema,
  area: z.string(), phone: z.string(), active: z.boolean(),
});
export type User = z.infer<typeof UserSchema>;

export const HouseholdSchema = z.object({
  id: z.string(), tenantId: z.string(), code: z.string(), village: z.string(), villageBn: z.string(),
  headName: z.string(), headNameBn: z.string(), phone: z.string(), chwId: z.string(),
  access: z.enum(["foot", "boat"]), flooded: z.boolean(), lat: z.number(), lng: z.number(),
});
export type Household = z.infer<typeof HouseholdSchema>;

export const MemberSchema = z.object({
  id: z.string(), tenantId: z.string(), householdId: z.string(), name: z.string(), nameBn: z.string(),
  sex: z.enum(["F", "M"]), birthDate: z.string().nullable(), ageMonths: z.number(),
  confidential: z.boolean(), twinOf: z.string().nullable(), muacMm: z.number().nullable(),
});
export type Member = z.infer<typeof MemberSchema>;

export const PregnancySchema = z.object({
  id: z.string(), tenantId: z.string(), memberId: z.string(), lmp: z.string(), edd: z.string(),
  gestWeeks: z.number(), gravida: z.number(), ancDone: z.array(z.string()), risk: LevelSchema,
});
export type Pregnancy = z.infer<typeof PregnancySchema>;

export const VisitSchema = z.object({
  id: z.string(), tenantId: z.string(), householdId: z.string(), memberId: z.string(), chwId: z.string(),
  date: z.string(), type: VisitTypeSchema, note: z.string(), symptoms: z.array(SymptomSchema),
  vitals: VitalsSchema, level: LevelSchema, score: z.number(), status: z.enum(["draft", "confirmed", "synced"]),
  version: z.number(), source: z.enum(["voice", "text", "seed"]), durationSec: z.number(),
});
export type Visit = z.infer<typeof VisitSchema>;

export const VaccinationSchema = z.object({
  id: z.string(), tenantId: z.string(), memberId: z.string(), code: z.string(), label: z.string(),
  dueDate: z.string(), givenDate: z.string().nullable(),
});
export type Vaccination = z.infer<typeof VaccinationSchema>;

export const FacilitySchema = z.object({
  id: z.string(), tenantId: z.string(), name: z.string(), nameBn: z.string(), kind: z.enum(["UHC", "DH", "CC", "UHFWC"]),
  open: z.boolean(), bedsFree: z.number(), emergencyObstetric: z.boolean(), distanceKm: z.number(), boatMin: z.number(),
  phone: z.string(),
});
export type Facility = z.infer<typeof FacilitySchema>;

export const ReferralStatusSchema = z.enum(["draft", "sent", "accepted", "arrived", "closed", "refused"]);
export type ReferralStatus = z.infer<typeof ReferralStatusSchema>;
export const ReferralSchema = z.object({
  id: z.string(), tenantId: z.string(), memberId: z.string(), facilityId: z.string(), status: ReferralStatusSchema,
  level: LevelSchema, score: z.number(), reason: z.string(), transport: TransportSchema, createdAt: z.string(),
  updatedAt: z.string(), feedback: z.string().nullable(), refusedReason: z.string().nullable(),
  history: z.array(z.object({ status: ReferralStatusSchema, at: z.string(), by: z.string() })),
});
export type Referral = z.infer<typeof ReferralSchema>;

export const MedicineSchema = z.object({
  id: z.string(), tenantId: z.string(), name: z.string(), nameBn: z.string(), unit: z.string(), onHand: z.number(),
  /** units used per day for the last 14 days, oldest first */
  usage14d: z.array(z.number()), expiry: z.string(), leadDays: z.number(), batch: z.string(),
});
export type Medicine = z.infer<typeof MedicineSchema>;

export const StockMovementSchema = z.object({
  id: z.string(), tenantId: z.string(), medicineId: z.string(), kind: z.enum(["issue", "receive", "request", "discard"]),
  qty: z.number(), at: z.string(), by: z.string(), note: z.string(),
});
export type StockMovement = z.infer<typeof StockMovementSchema>;

export const PlanItemSchema = z.object({
  id: z.string(), tenantId: z.string(), chwId: z.string(), householdId: z.string(), memberId: z.string(), order: z.number(),
  reason: z.string(), reasonBn: z.string(), level: LevelSchema, status: z.enum(["todo", "done", "moved"]),
});
export type PlanItem = z.infer<typeof PlanItemSchema>;

export const SyncItemSchema = z.object({
  id: z.string(), tenantId: z.string(), entity: z.string(), entityId: z.string(), op: z.enum(["create", "update"]),
  queuedAt: z.string(), status: z.enum(["pending", "synced", "conflict"]), summary: z.string(),
  /** present on conflicts: the two versions to choose between, field by field */
  mine: z.record(z.string(), z.string()).optional(), theirs: z.record(z.string(), z.string()).optional(),
});
export type SyncItem = z.infer<typeof SyncItemSchema>;

export const AuditEventSchema = z.object({
  seq: z.number(), id: z.string(), tenantId: z.string(), at: z.string(), actor: z.string(), role: z.string(),
  action: z.string(), entity: z.string(), detail: z.string(), severity: z.enum(["info", "warn", "critical"]),
  prevHash: z.string(), hash: z.string(),
});
export type AuditEvent = z.infer<typeof AuditEventSchema>;

export const KbChunkSchema = z.object({
  id: z.string(), docId: z.string(), docTitle: z.string(), source: z.string(), heading: z.string(),
  text: z.string(), textBn: z.string(), tags: z.array(z.string()),
});
export type KbChunk = z.infer<typeof KbChunkSchema>;

export const MemoryFactSchema = z.object({
  id: z.string(), tenantId: z.string(), scope: z.enum(["entity", "org", "episodic"]), subject: z.string(), fact: z.string(),
  source: z.string(), confidence: z.number(), at: z.string(),
});
export type MemoryFact = z.infer<typeof MemoryFactSchema>;

/* ---------- automations ---------- */
export const EVENT_TYPES = [
  "triage.red", "dose.overdue", "stock.low", "referral.no_arrival", "visits.diarrhoea_cluster", "visit.saved", "referral.sent",
] as const;
export const EventTypeSchema = z.enum(EVENT_TYPES);
export type EventType = z.infer<typeof EventTypeSchema>;
export const DomainEventSchema = z.object({
  id: z.string(), type: EventTypeSchema, tenantId: z.string(), at: z.string(),
  payload: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
});
export type DomainEvent = z.infer<typeof DomainEventSchema>;
export const ConditionSchema = z.object({
  field: z.string(), op: z.enum([">=", "<=", "=", "!="]), value: z.union([z.string(), z.number(), z.boolean()]),
});
export const ActionKindSchema = z.enum(["alert_supervisor", "draft_referral", "add_to_route", "request_stock", "cluster_alert", "log"]);
export const AutomationSchema = z.object({
  id: z.string(), tenantId: z.string(), name: z.string(), nameBn: z.string(), enabled: z.boolean(),
  trigger: EventTypeSchema, conditions: z.array(ConditionSchema), actions: z.array(ActionKindSchema), runs: z.number(),
});
export type Automation = z.infer<typeof AutomationSchema>;
export const AutomationRunSchema = z.object({
  id: z.string(), tenantId: z.string(), automationId: z.string(), eventId: z.string(), at: z.string(),
  result: z.enum(["executed", "skipped", "duplicate"]), detail: z.string(),
});
export type AutomationRun = z.infer<typeof AutomationRunSchema>;

/* ---------- API envelope ---------- */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };
