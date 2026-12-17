import type { ReactNode } from "react";

type Tone = "plain" | "core" | "safe" | "muted";
const FILL: Record<Tone, string> = { plain: "var(--card)", core: "var(--primary)", safe: "#FFE4E6", muted: "var(--muted)" };
const EDGE: Record<Tone, string> = { plain: "#8FA39D", core: "var(--primary)", safe: "var(--chart-3)", muted: "#B9C8C3" };
const INK: Record<Tone, string> = { plain: "var(--foreground)", core: "#FFFFFF", safe: "#881337", muted: "var(--foreground)" };

/** A fixed-size drawing that scrolls sideways on small screens, so text never shrinks below 12 px. */
export function Diagram({ id, title, desc, w, h, children }: { id: string; title: string; desc: string; w: number; h: number; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card p-3" tabIndex={0} role="group" aria-label={`${title}. Scroll sideways on a small screen.`}>
      <svg role="img" aria-labelledby={`${id}-t ${id}-d`} width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="mx-auto block max-w-none" fontFamily="var(--font-sans)">
        <title id={`${id}-t`}>{title}</title>
        <desc id={`${id}-d`}>{desc}</desc>
        <defs>
          <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#4B5B66" /></marker>
        </defs>
        {children}
      </svg>
    </div>
  );
}

/** Dashed frame that groups boxes. */
export function Zone({ x, y, w, h, label }: { x: number; y: number; w: number; h: number; label: string }) {
  return <g><rect x={x} y={y} width={w} height={h} rx={12} fill="none" stroke="#8FA39D" strokeDasharray="5 5" /><text x={x + 14} y={y + 22} fontSize={13} fontWeight={600} fill="var(--muted-foreground)">{label}</text></g>;
}

export function Box({ x, y, w, h = 56, title, lines = [], tone = "plain" }: { x: number; y: number; w: number; h?: number; title: string; lines?: string[]; tone?: Tone }) {
  const top = y + h / 2 - (lines.length * 16) / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={FILL[tone]} stroke={EDGE[tone]} />
      <text textAnchor="middle" fill={INK[tone]}>
        <tspan x={x + w / 2} y={top + 5} fontSize={14} fontWeight={600}>{title}</tspan>
        {lines.map((l, i) => <tspan key={l} x={x + w / 2} y={top + 22 + i * 16} fontSize={12}>{l}</tspan>)}
      </text>
    </g>
  );
}

/** Straight or bent line through the given points. The label sits on a small card-coloured plate. */
export function Arrow({ id, pts, label, at, dashed, both }: { id: string; pts: [number, number][]; label?: string; at?: [number, number]; dashed?: boolean; both?: boolean }) {
  const a = pts[0], b = pts[pts.length - 1], [lx, ly] = at ?? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return (
    <g>
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#4B5B66" strokeWidth={1.5} strokeDasharray={dashed ? "5 4" : undefined} markerEnd={`url(#${id}-arrow)`} markerStart={both ? `url(#${id}-arrow)` : undefined} />
      {label && <><rect x={lx - label.length * 3.3 - 4} y={ly - 10} width={label.length * 6.6 + 8} height={18} fill="var(--card)" /><text x={lx} y={ly + 4} textAnchor="middle" fontSize={12} fill="var(--foreground)">{label}</text></>}
    </g>
  );
}
