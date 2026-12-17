import { Arrow, Box, Diagram, Zone } from "./diagram";

export function ContextDiagram() {
  const id = "ctx";
  return (
    <Diagram id={id} w={940} h={430} title="System context" desc="Health workers, supervisors, admins and auditors use Jotno. Jotno can call Gemini and Supabase when keys exist. The hospital desk and DHIS2 export are simulated in this demo. Emergency calls go through the phone, not through Jotno.">
      <Box x={20} y={30} w={190} title="Health worker" lines={["Rahima, phone, often offline"]} />
      <Box x={20} y={130} w={190} title="Supervisor" lines={["Approvals, team, alerts"]} />
      <Box x={20} y={230} w={190} title="Platform admin" lines={["Agents, users, flags"]} />
      <Box x={20} y={330} w={190} title="Auditor" lines={["Read-only evidence"]} />
      <Box x={370} y={140} w={200} h={140} tone="core" title="Jotno" lines={["Visits, triage, care,", "referrals, stock, reports", "9 agents with rules", "Hash-chained audit log"]} />
      <Box x={730} y={30} w={190} title="Gemini API" lines={["Optional language model"]} />
      <Box x={730} y={130} w={190} title="Supabase Postgres" lines={["Optional database"]} />
      <Box x={730} y={230} w={190} tone="muted" title="Hospital desk (UHC)" lines={["Simulated in the demo"]} />
      <Box x={730} y={330} w={190} tone="muted" title="DHIS2-style report" lines={["CSV file, no live link"]} />
      <Box x={370} y={350} w={200} tone="safe" title="999 and 16263" lines={["Phone call, not an API"]} />
      <Arrow id={id} pts={[[210, 58], [290, 58], [290, 170], [368, 170]]} label="Voice or text" at={[290, 100]} />
      <Arrow id={id} pts={[[210, 158], [270, 158], [270, 195], [368, 195]]} />
      <Arrow id={id} pts={[[210, 258], [270, 258], [270, 225], [368, 225]]} />
      <Arrow id={id} pts={[[210, 358], [300, 358], [300, 250], [368, 250]]} label="Reads only" at={[300, 310]} />
      <Arrow id={id} pts={[[570, 170], [650, 170], [650, 58], [728, 58]]} label="Text with tokens" at={[650, 100]} />
      <Arrow id={id} pts={[[570, 195], [670, 195], [670, 158], [728, 158]]} />
      <Arrow id={id} pts={[[570, 225], [670, 225], [670, 258], [728, 258]]} both />
      <Arrow id={id} pts={[[570, 250], [640, 250], [640, 358], [728, 358]]} label="Weekly counts" at={[640, 310]} />
      <Arrow id={id} pts={[[470, 280], [470, 348]]} label="Shown on every Red" />
    </Diagram>
  );
}

export function ContainerDiagram() {
  const id = "con";
  return (
    <Diagram id={id} w={940} h={470} title="Containers" desc="The phone browser holds the pages, demo state, outbox and rules. Vercel functions hold pages, route handlers and the agent pipeline. A repository interface chooses Supabase or seeded memory.">
      <Zone x={15} y={15} w={270} h={435} label="Phone browser" />
      <Box x={35} y={50} w={230} title="React pages" lines={["Bangla and English, 360 px up"]} />
      <Box x={35} y={150} w={230} title="Saved state and outbox" lines={["Zustand in localStorage"]} />
      <Box x={35} y={250} w={230} h={72} tone="core" title="Rules on the device" lines={["Triage, Scribe, Guardian and", "the other agents' fallbacks"]} />
      <Box x={35} y={370} w={230} title="Web Speech API" lines={["bn-BD voice, text as backup"]} />
      <Zone x={335} y={15} w={330} h={435} label="Vercel, Singapore (sin1)" />
      <Box x={355} y={50} w={290} title="Server-rendered pages" lines={["Evidence pages are full HTML"]} />
      <Box x={355} y={130} w={290} title="Route handlers" lines={["/api/agents, /api/judge, /api/health"]} />
      <Box x={355} y={215} w={290} h={128} tone="core" title="Agent pipeline" lines={["Guardian in, replace names with tokens", "Model (8 s limit) or rules", "Restore names, Guardian out", "Save the run and an audit event"]} />
      <Box x={355} y={380} w={290} title="Repository interface" lines={["Picks a store at start-up"]} />
      <Box x={725} y={240} w={200} title="Gemini API" lines={["Only when a key is set"]} />
      <Box x={725} y={330} w={200} title="Supabase Postgres" lines={["RLS and pgvector, if set up"]} />
      <Box x={725} y={400} w={200} h={50} tone="muted" title="Seeded memory" lines={["One copy per server"]} />
      <Arrow id={id} pts={[[265, 78], [353, 78]]} label="HTTPS" at={[310, 78]} />
      <Arrow id={id} pts={[[265, 178], [310, 178], [310, 158], [353, 158]]} />
      <Arrow id={id} pts={[[150, 206], [150, 248]]} label="No signal" />
      <Arrow id={id} pts={[[150, 370], [150, 324]]} />
      <Arrow id={id} pts={[[500, 186], [500, 213]]} />
      <Arrow id={id} pts={[[500, 343], [500, 378]]} />
      <Arrow id={id} pts={[[645, 268], [723, 268]]} />
      <Arrow id={id} pts={[[645, 400], [690, 400], [690, 358], [723, 358]]} />
      <Arrow id={id} pts={[[645, 425], [723, 425]]} dashed />
    </Diagram>
  );
}

export function MeshDiagram() {
  const id = "mesh", row = (i: number) => 30 + i * 74;
  return (
    <Diagram id={id} w={940} h={480} title="Agent mesh" desc="Guardian checks everything that enters and leaves. Copilot routes requests. Scribe hands to Triage, Triage to Referral. Care Schedule feeds Planner. Reporter signals Stock. A person approves drafts.">
      <Zone x={195} y={12} w={560} h={380} label="Guardian checks every input and every output" />
      <Box x={15} y={170} w={150} h={64} title="Health worker" lines={["Speaks, types, decides"]} />
      <Box x={225} y={165} w={150} h={74} tone="core" title="Copilot" lines={["Routes requests,", "offers next steps"]} />
      <Box x={425} y={row(0) + 14} w={140} title="Scribe" lines={["Note to fields"]} />
      <Box x={425} y={row(1) + 24} w={140} title="Triage" lines={["Red, yellow, green"]} />
      <Box x={425} y={row(2) + 34} w={140} title="Referral" lines={["Facility, slip, boat"]} />
      <Box x={425} y={row(3) + 44} w={140} title="Reporter" lines={["Report, clusters"]} />
      <Box x={600} y={row(0) + 14} w={140} title="Care Schedule" lines={["Due and overdue"]} />
      <Box x={600} y={row(1) + 24} w={140} title="Planner" lines={["Order of visits"]} />
      <Box x={600} y={row(3) + 44} w={140} title="Stock" lines={["Days left, reorder"]} />
      <Box x={785} y={155} w={140} h={92} title="Person decides" lines={["Approve, edit", "or reject every", "L1 draft"]} />
      <Box x={225} y={412} w={500} h={52} tone="muted" title="Agent run record and hash-chained audit event" lines={["Input hash, reasons, confidence, cost, fallback, decision"]} />
      <Arrow id={id} pts={[[165, 202], [223, 202]]} both />
      <Arrow id={id} pts={[[375, 180], [400, 180], [400, 72], [423, 72]]} />
      <Arrow id={id} pts={[[495, 100], [495, 126]]} />
      <Arrow id={id} pts={[[495, 184], [495, 210]]} />
      <Arrow id={id} pts={[[375, 225], [400, 225], [400, 322], [423, 322]]} />
      <Arrow id={id} pts={[[670, 100], [670, 126]]} />
      <Arrow id={id} pts={[[565, 322], [598, 322]]} />
      <Arrow id={id} pts={[[565, 240], [765, 240], [765, 215], [783, 215]]} label="Draft slip" at={[660, 240]} />
      <Arrow id={id} pts={[[475, 392], [475, 410]]} />
    </Diagram>
  );
}

const LIFE: [string, string][] = [["Rahima", "health worker"], ["Phone", "app and rules"], ["Scribe", "agent"], ["Triage", "agent"], ["Referral", "agent"], ["UHC desk", "simulated"], ["Supervisor", "Shirin"]];
const MSG: [number, number, string, boolean?][] = [
  [0, 1, "Bangla voice note"], [1, 2, "Note, offline"], [2, 3, "168/112, headache, vision"], [3, 1, "Red 96 with reasons"],
  [3, 4, "Danger signs"], [4, 1, "Draft slip, boat 45 min"], [0, 1, "Approve"], [1, 5, "Sent when signal returns"], [1, 6, "Red alert"], [5, 1, "Accepted, then feedback", true],
];
export function SequenceDiagram() {
  const id = "seq", x = (i: number) => 75 + i * 132, y = (i: number) => 104 + i * 38;
  return (
    <Diagram id={id} w={940} h={510} title="Sequence for Salma's referral" desc={`In order: ${MSG.map(([a, b, t]) => `${LIFE[a][0]} to ${LIFE[b][0]}, ${t}`).join("; ")}.`}>
      {LIFE.map(([n, r], i) => <g key={n}><line x1={x(i)} x2={x(i)} y1={66} y2={496} stroke="#B9C8C3" strokeDasharray="4 4" /><Box x={x(i) - 58} y={14} w={116} h={52} title={n} lines={[r]} tone={i === 1 ? "core" : i === 5 ? "muted" : "plain"} /></g>)}
      {MSG.map(([a, b, t, d], i) => <Arrow key={t} id={id} pts={[[x(a), y(i)], [x(b), y(i)]]} label={`${i + 1}. ${t}`} at={[Math.abs(a - b) === 1 ? (a < b ? Math.max(x(a) + 66, 95) : (x(a) + x(b)) / 2) : (x(a) + x(b)) / 2, y(i) - 13]} dashed={d} />)}
    </Diagram>
  );
}

export function DeploymentDiagram() {
  const id = "dep";
  return (
    <Diagram id={id} w={940} h={370} title="Deployment topology" desc="Code goes from the public GitHub repository to Vercel by command line. Static files are served from the edge, functions run in Singapore. Supabase in Singapore is ready to connect. Gemini is a global service.">
      <Box x={20} y={40} w={180} h={64} title="GitHub" lines={["Public code and SQL"]} />
      <Box x={20} y={150} w={180} h={64} title="Build checks" lines={["Types, build, smoke test"]} />
      <Zone x={260} y={15} w={330} h={335} label="Vercel" />
      <Box x={285} y={50} w={280} title="Edge network" lines={["Static files, TLS, headers"]} />
      <Box x={285} y={145} w={280} h={72} tone="core" title="Functions in sin1" lines={["Pages, agents, checks", "No state that must survive"]} />
      <Box x={285} y={265} w={280} title="Cron, 15:00 UTC" lines={["Daily brief at 21:00 in Dhaka"]} />
      <Box x={690} y={40} w={230} title="Phones" lines={["Keep working with no signal"]} />
      <Box x={690} y={150} w={230} h={64} title="Supabase ap-southeast-1" lines={["Optional. Same city as sin1"]} />
      <Box x={690} y={265} w={230} title="Gemini API" lines={["Optional. Location not pinned"]} />
      <Arrow id={id} pts={[[110, 104], [110, 148]]} />
      <Arrow id={id} pts={[[200, 182], [283, 182]]} label="Deploy" at={[232, 168]} />
      <Arrow id={id} pts={[[688, 74], [567, 74]]} both />
      <Arrow id={id} pts={[[425, 106], [425, 143]]} />
      <Arrow id={id} pts={[[425, 265], [425, 219]]} />
      <Arrow id={id} pts={[[565, 182], [688, 182]]} dashed label="If set up" />
      <Arrow id={id} pts={[[565, 205], [630, 205], [630, 293], [688, 293]]} dashed label="Tokens only" at={[630, 250]} />
    </Diagram>
  );
}
