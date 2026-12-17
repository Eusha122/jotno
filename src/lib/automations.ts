import type { Automation, AutomationRun, DomainEvent } from "@/types";

/** Pure rules engine: trigger, conditions, actions. Idempotent: one executed run per (rule, event id). */
export function evaluate(event: DomainEvent, rules: Automation[], history: AutomationRun[]): { run: AutomationRun; rule: Automation }[] {
  return rules.filter((r) => r.enabled && r.trigger === event.type && r.tenantId === event.tenantId).map((rule, i) => {
    const dup = history.some((h) => h.automationId === rule.id && h.eventId === event.id && h.result === "executed");
    const miss = rule.conditions.find((c) => {
      const v = event.payload[c.field];
      return !(c.op === ">=" ? Number(v) >= Number(c.value) : c.op === "<=" ? Number(v) <= Number(c.value) : c.op === "=" ? v === c.value : v !== c.value);
    });
    const result = dup ? "duplicate" as const : miss ? "skipped" as const : "executed" as const;
    const detail = dup ? "Same event already handled (idempotent)" : miss ? `Condition not met: ${miss.field} ${miss.op} ${miss.value}` : rule.actions.join(" + ").replaceAll("_", " ");
    return { rule, run: { id: `ar-${event.id}-${rule.id}-${i}-${history.length}`, tenantId: event.tenantId, automationId: rule.id, eventId: event.id, at: event.at, result, detail } };
  });
}
