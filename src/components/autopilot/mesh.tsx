import type { AgentName } from "@/types/agents";
import { SCENARIO, type ScenarioEvent } from "./scenario";

const RING: AgentName[] = ["guardian", "scribe", "triage", "referral", "care", "planner", "stock", "reporter"];
const CX = 200, CY = 170;
const POS = { copilot: [CX, CY] } as unknown as Record<AgentName, [number, number]>;
RING.forEach((a, i) => { const r = (i / RING.length) * Math.PI * 2 - Math.PI / 2; POS[a] = [Math.round(CX + Math.cos(r) * 152), Math.round(CY + Math.sin(r) * 142)]; });
const EN: Record<AgentName, string> = { scribe: "Scribe", triage: "Triage", referral: "Referral", care: "Care", planner: "Planner", stock: "Stock", reporter: "Reporter", copilot: "Copilot", guardian: "Guardian" };
const BN: Record<AgentName, string> = { scribe: "নোট", triage: "ট্রায়াজ", referral: "রেফারেল", care: "সেবা", planner: "পথ", stock: "মজুদ", reporter: "রিপোর্ট", copilot: "সহকারী", guardian: "গার্ডিয়ান" };
export const agentLabel = (a: AgentName, bn: boolean) => (bn ? BN : EN)[a];
/** Each pair that hands work over at least once in the scenario. */
const EDGES = [...new Set(SCENARIO.filter((e) => e.to).map((e) => [e.from, e.to!].sort().join("|")))].map((k) => k.split("|") as [AgentName, AgentName]);

/** Nine agents; the current hand-off is animated, an attack is red with a cross. */
export function Mesh({ event, bn }: { event: ScenarioEvent | null; bn: boolean }) {
  const red = event?.kind === "attack", on = event ? [event.from, event.to] : [], color = red ? "var(--color-triage-red)" : "var(--primary)";
  const a = event ? POS[event.from] : null, z = event?.to ? POS[event.to] : null;
  return (
    <svg viewBox="0 0 400 340" className="h-auto w-full" role="img" aria-label={event ? `${agentLabel(event.from, bn)}${event.to ? ` → ${agentLabel(event.to, bn)}` : ""}` : "Agent mesh, 9 agents"}>
      {EDGES.map(([x, y]) => <line key={x + y} x1={POS[x][0]} y1={POS[x][1]} x2={POS[y][0]} y2={POS[y][1]} stroke="var(--border)" strokeWidth={1.5} />)}
      {event && a && z && <line key={event.n} className="mesh-flow" x1={a[0]} y1={a[1]} x2={z[0]} y2={z[1]} stroke={color} strokeWidth={4} strokeLinecap="round" />}
      {(Object.keys(POS) as AgentName[]).map((n) => {
        const [x, y] = POS[n], active = on.includes(n);
        return (
          <g key={n}>
            <rect x={x - 43} y={y - 18} width={86} height={36} rx={10} fill={active ? color : "var(--card)"} stroke={active ? color : "var(--input)"} strokeWidth={1.5} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={600} fill={active ? "#fff" : "var(--foreground)"}>{agentLabel(n, bn)}</text>
          </g>
        );
      })}
      {red && a && z && <g transform={`translate(${(a[0] + z[0]) / 2} ${(a[1] + z[1]) / 2})`}><circle r={13} fill="var(--color-triage-red)" /><path d="M-5-5 5 5M5-5-5 5" stroke="#fff" strokeWidth={3} strokeLinecap="round" /></g>}
    </svg>
  );
}
