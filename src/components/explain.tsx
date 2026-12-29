import { cn } from "@/lib/utils";

/* Hover: a marked word whose side detail opens on hover, focus or tap.
   On a phone the box sits at the bottom of the screen so it can't be clipped. */
export function Hover({ tip, children }: { tip: string; children: React.ReactNode }) {
  return (
    <span
      tabIndex={0}
      className="group/tip relative cursor-help rounded-sm bg-accent/10 underline decoration-accent/60 decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {children}
      <span
        role="tooltip"
        className="invisible fixed inset-x-4 bottom-4 z-50 rounded-xl border border-line-2 bg-surface px-4 py-3 font-[family-name:var(--font-inter)] text-[14px] font-normal leading-relaxed text-ink opacity-0 shadow-[var(--shadow)] transition-opacity group-hover/tip:visible group-hover/tip:opacity-100 group-focus/tip:visible group-focus/tip:opacity-100 sm:absolute sm:inset-x-auto sm:bottom-full sm:left-1/2 sm:mb-2 sm:w-72 sm:-translate-x-1/2"
      >
        {tip}
      </span>
    </span>
  );
}

const FILL: Record<string, string> = {
  a: "#60a5fa", b: "#c084fc", c: "var(--c-data)", d: "var(--c-dist)",
  idle: "var(--line-2)", bad: "var(--bad)",
};

export interface TimelineBlock {
  from: number;
  to: number;
  tone: keyof typeof FILL;
  label?: string;
}

/* Timeline: who had the core, and when. One lane per core or per program. */
export function Timeline({
  lanes, end, ticks, unit = "ms", caption,
}: {
  lanes: { label: string; blocks: TimelineBlock[] }[];
  end: number;
  ticks: number[];
  unit?: string;
  caption: string;
}) {
  const L = 116, W = 860, H = 38, GAP = 12, pw = W - L - 24;
  const x = (t: number) => L + (t / end) * pw;
  const h = lanes.length * (H + GAP);
  return (
    <figure className={cn("not-prose my-9 lg:-mx-6")}>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface px-3 pb-2 pt-5">
        <svg viewBox={`0 0 ${W} ${h + 30}`} className="w-full min-w-[560px]" role="img" aria-label={caption}
          style={{ fontFamily: "var(--font-inter), sans-serif" }}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={0} y2={h} stroke="var(--line)" strokeDasharray="3 4" />
              <text x={x(t)} y={h + 18} textAnchor="middle" fontSize="13" fill="var(--faint)">{t} {unit}</text>
            </g>
          ))}
          {lanes.map((lane, i) => (
            <g key={lane.label}>
              <text x={L - 12} y={i * (H + GAP) + H / 2 + 5} textAnchor="end" fontSize="14" fill="var(--muted)">{lane.label}</text>
              {lane.blocks.map((b) => (
                <g key={b.from}>
                  <rect x={x(b.from) + 1} y={i * (H + GAP)} width={Math.max(x(b.to) - x(b.from) - 2, 1.5)} height={H} rx={5}
                    fill={FILL[b.tone]} fillOpacity={b.tone === "idle" ? 0.25 : 0.32} stroke={FILL[b.tone]} strokeWidth={1.3} />
                  {b.label && (
                    <text x={(x(b.from) + x(b.to)) / 2} y={i * (H + GAP) + H / 2 + 5} textAnchor="middle" fontSize="13" fill="var(--ink)">{b.label}</text>
                  )}
                </g>
              ))}
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="mt-2.5 px-1 font-[family-name:var(--font-inter)] text-[14.5px] leading-relaxed text-muted">{caption}</figcaption>
    </figure>
  );
}
