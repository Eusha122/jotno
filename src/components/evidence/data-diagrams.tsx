/** Inline SVG diagrams for /data. The same facts are in the tables beside them. */
const INK = "#0F172A", LINE = "#64748B";
const B: Record<string, [x: number, y: number, cls: string]> = {
  tenants: [20, 20, "P1"], users: [20, 130, "P2"], memberships: [20, 240, "P2"], households: [230, 20, "P2"], members: [440, 20, "P3"], pregnancies: [650, 20, "P3"], vaccinations: [650, 110, "P3"], consents: [650, 200, "P2"],
  visits: [440, 290, "P3"], voice_notes: [230, 240, "P3"], vitals: [230, 330, "P3"], triage_cases: [650, 290, "P3"], referrals: [650, 390, "P3"], facilities: [440, 390, "P0"], visit_plans: [230, 130, "P2"],
  medicines: [20, 480, "P1"], stock_movements: [230, 480, "P1"], supervisor_reports: [440, 480, "P1"], sync_queue: [650, 480, "P2"], agent_runs: [20, 570, "P1"], audit_events: [230, 570, "P2"], automations: [440, 570, "P1"], automation_runs: [650, 570, "P1"], kb_documents: [20, 660, "P0"], kb_chunks: [230, 660, "P0"], feature_flags: [440, 660, "P1"], memory_facts: [650, 660, "P2"],
};
const E: [string, string, string][] = [
  ["tenants", "users", "1:n"], ["users", "memberships", "1:n"], ["tenants", "households", "1:n"], ["households", "members", "1:n"], ["members", "pregnancies", "1:n"], ["members", "vaccinations", "1:n"], ["members", "consents", "1:n"], ["members", "visits", "1:n"],
  ["visits", "voice_notes", "1:1"], ["visits", "vitals", "1:n"], ["visits", "triage_cases", "1:1"], ["triage_cases", "referrals", "1:1"], ["facilities", "referrals", "1:n"], ["households", "visit_plans", "1:n"], ["medicines", "stock_movements", "1:n"], ["automations", "automation_runs", "1:n"], ["kb_documents", "kb_chunks", "1:n"],
];
const W = 170, H = 46, FILL: Record<string, string> = { P0: "#FFFFFF", P1: "#F1F5F9", P2: "#FEF3C7", P3: "#FFE4E6" };
export function ErDiagram() {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card p-3" tabIndex={0} role="region" aria-label="Entity relationship diagram, scrolls sideways">
      <svg viewBox="0 0 840 725" className="w-full min-w-[52rem]" role="img" aria-labelledby="er-t er-d" fontSize="14">
        <title id="er-t">Entity relationship diagram</title><desc id="er-d">{E.map(([a, b, c]) => `${a} to ${b}, ${c}`).join("; ")}. Every table also belongs to a tenant.</desc>
        {E.map(([a, b, c]) => {
          const [ax, ay] = B[a], [bx, by] = B[b], side = Math.abs(bx - ax) > 20;
          const x1 = side ? (bx > ax ? ax + W : ax) : ax + W / 2, x2 = side ? (bx > ax ? bx : bx + W) : bx + W / 2, y1 = side ? ay + H / 2 : by > ay ? ay + H : ay, y2 = side ? by + H / 2 : by > ay ? by : by + H, mx = (x1 + x2) / 2;
          return <g key={a + b}><path d={side ? `M${x1} ${y1}H${mx}V${y2}H${x2}` : `M${x1} ${y1}V${y2}`} fill="none" stroke={LINE} strokeWidth="1.5" /><text x={side ? x2 + (bx > ax ? -4 : 4) : x2 + 6} y={side ? y2 - 5 : y2 - 8} textAnchor={side && bx > ax ? "end" : "start"} fontSize="11" fill={LINE}>{c}</text></g>;
        })}
        {Object.entries(B).map(([n, [x, y, c]]) => <g key={n}><rect x={x} y={y} width={W} height={H} rx="6" fill={FILL[c]} stroke={LINE} /><text x={x + 10} y={y + 28} fill={INK} fontWeight="600">{n}</text><text x={x + W - 8} y={y + 16} textAnchor="end" fontSize="11" fill={INK}>{c}</text></g>)}
      </svg>
    </div>
  );
}

const STEPS: [string, string, string][] = [
  ["Voice note", "Bangla speech or text", "On the phone"], ["Tokenise", "Names and phones removed", "mask.ts"], ["Scribe", "Fields and vitals", "Zod checked"], ["Worker confirms", "Fields under 0.75", "A person"],
  ["Visit", "Saved, queued offline", "visits"], ["Triage", "Rules set the minimum", "triage_cases"], ["Referral", "Draft slip", "A person approves"], ["Feedback", "Hospital reply", "referrals"],
];
export function Lineage() {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card p-3" tabIndex={0} role="region" aria-label="Lineage diagram, scrolls sideways">
      <svg viewBox="0 0 860 300" className="w-full min-w-[48rem]" role="img" aria-labelledby="li-t li-d" fontSize="14">
        <title id="li-t">Lineage from voice note to referral</title><desc id="li-d">{STEPS.map((s) => s.join(", ")).join(". Then ")}. Every step also writes an audit event.</desc>
        <defs><marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill={LINE} /></marker></defs>
        {STEPS.map(([a, b, c], i) => {
          const row = i < 4 ? 0 : 1, x = 10 + (row ? 7 - i : i) * 215, y = 10 + row * 115, person = c.startsWith("A person");
          const path = i === 3 ? `M${x + 92} ${y + 74}V${y + 113}` : row ? `M${x} ${y + 37}H${x - 29}` : `M${x + 185} ${y + 37}H${x + 213}`;
          return <g key={a}><rect x={x} y={y} width="185" height="74" rx="6" fill={person ? "#FEF3C7" : "#FFFFFF"} stroke={LINE} /><text x={x + 12} y={y + 24} fontWeight="600" fill={INK}>{a}</text><text x={x + 12} y={y + 44} fontSize="12" fill={INK}>{b}</text><text x={x + 12} y={y + 62} fontSize="12" fill="#475569">{c}</text>{i < 7 && <path d={path} stroke={LINE} strokeWidth="1.5" fill="none" markerEnd="url(#arr)" />}</g>;
        })}
        <rect x="10" y="245" width="830" height="42" rx="6" fill="#F1F5F9" stroke={LINE} strokeDasharray="5 4" /><text x="425" y="271" textAnchor="middle" fill={INK}>Each step writes to agent_runs and to the hash-chained audit log</text>
      </svg>
    </div>
  );
}
