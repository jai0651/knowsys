/* Hand-drawn SVG diagrams. Colours come from CSS so both themes work. */

export function Fig({ w, h, label, caption, children }: { w: number; h: number; label: string; caption: string; children: React.ReactNode }) {
  return (
    <figure>
      <div className="fig-scroll">
        <svg viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w, minWidth: Math.min(w, 460) }} role="img" aria-label={label}>{children}</svg>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export const Box = ({ x, y, w, h, title, sub }: { x: number; y: number; w: number; h: number; title: string; sub?: string }) => (
  <g>
    <rect className="d-box" x={x} y={y} width={w} height={h} rx={10} />
    <text className="d-title" x={x + w / 2} y={y + h / 2 + (sub ? -3 : 5)} textAnchor="middle">{title}</text>
    {sub && <text className="d-note" x={x + w / 2} y={y + h / 2 + 15} textAnchor="middle">{sub}</text>}
  </g>
);
export const Wire = ({ d, hot }: { d: string; hot?: boolean }) => <path className={hot ? "d-wire hot" : "d-wire"} d={d} />;
export const Dot = ({ x, y }: { x: number; y: number }) => <circle className="d-dot" cx={x} cy={y} r={3.5} />;
export const T = ({ x, y, children, anchor = "start", c = "d-text" }: { x: number; y: number; children: React.ReactNode; anchor?: "start" | "middle" | "end"; c?: string }) => (
  <text className={c} x={x} y={y} textAnchor={anchor}>{children}</text>
);

export function ColumnSum() {
  const cols = [130, 180, 230, 280];
  const row = (y: number, v: string, cls = "d-big") => v.split("").map((ch, i) => <T key={i} x={cols[i]} y={y} anchor="middle" c={cls}>{ch.trim()}</T>);
  return (
    <Fig w={380} h={190} label="0101 plus 0011 equals 1000, with a carry into each of the three left columns" caption="5 + 3 = 8. Each green 1 was carried over from the column on its right.">
      {row(30, "111 ", "d-carry")}
      {row(70, "0101")}
      {row(108, "0011")}
      <T x={90} y={108} c="d-big">+</T>
      <Wire d="M80 124 H305" />
      {row(158, "1000")}
      <T x={320} y={70} c="d-note">= 5</T>
      <T x={320} y={108} c="d-note">= 3</T>
      <T x={320} y={158} c="d-note">= 8</T>
    </Fig>
  );
}

export function HalfAdderDiagram() {
  return (
    <Fig w={520} h={200} label="Inputs a and b both go into an XOR gate, which gives the sum, and an AND gate, which gives the carry" caption="Half adder. Follow a and b: each one splits and reaches both gates.">
      <T x={20} y={55}>a</T>
      <T x={20} y={160}>b</T>
      <Wire d="M36 50 H220" />
      <Wire d="M36 155 H220" />
      <Wire d="M100 50 V125 H220" />
      <Wire d="M140 155 V80 H220" />
      <Dot x={100} y={50} />
      <Dot x={140} y={155} />
      <Box x={220} y={35} w={120} h={60} title="XOR" sub="different?" />
      <Box x={220} y={110} w={120} h={60} title="AND" sub="both 1?" />
      <Wire d="M340 65 H430" />
      <Wire d="M340 140 H430" />
      <T x={442} y={70}>sum</T>
      <T x={442} y={145}>carry</T>
    </Fig>
  );
}

export function FullAdderDiagram() {
  return (
    <Fig w={640} h={230} label="A full adder: a first half adder adds a and b, a second adds the carry in, and an OR gate combines the two carries" caption="Full adder. The green path is the one a carry takes: from carry in, through the second half adder, through the OR, to carry out.">
      <T x={10} y={45}>a</T>
      <T x={10} y={85}>b</T>
      <Wire d="M24 40 H110" />
      <Wire d="M24 80 H110" />
      <Box x={110} y={25} w={130} h={70} title="half adder 1" sub="a + b" />
      <Box x={340} y={25} w={130} h={70} title="half adder 2" sub="+ carry in" />
      <Wire d="M240 45 H340" />
      <T x={290} y={37} anchor="middle" c="d-note">sum</T>
      <T x={10} y={145}>carry in</T>
      <Wire hot d="M82 140 H300 V75 H340" />
      <Wire d="M470 45 H560" />
      <T x={570} y={50}>sum</T>
      <Box x={430} y={160} w={80} h={50} title="OR" />
      <Wire d="M240 75 H265 V195 H430" />
      <T x={272} y={188} c="d-note">carry 1</T>
      <Wire hot d="M470 75 H525 V135 H405 V175 H430" />
      <T x={532} y={118} c="d-note">carry 2</T>
      <Wire hot d="M510 185 H552" />
      <T x={560} y={190}>carry out</T>
    </Fig>
  );
}

export function ChainDiagram() {
  const names = ["8", "4", "2", "1"];
  return (
    <Fig w={660} h={200} label="Four full adders in a row, each passing its carry out to the carry in of the one on its left" caption="Four full adders. Read it from right to left, the same way you add on paper.">
      {names.map((n, i) => {
        const x = 75 + i * 140;
        return (
          <g key={n}>
            <T x={x + 25} y={20} anchor="middle" c="d-note">a</T>
            <T x={x + 75} y={20} anchor="middle" c="d-note">b</T>
            <Wire d={`M${x + 25} 28 V70`} />
            <Wire d={`M${x + 75} 28 V70`} />
            <Box x={x} y={70} w={100} h={60} title="full adder" sub={`column ${n}`} />
            <Wire d={`M${x + 50} 130 V165`} />
            <T x={x + 50} y={185} anchor="middle">sum</T>
            <Wire hot d={`M${x} 100 H${x - 40}`} />
          </g>
        );
      })}
      <T x={4} y={92} c="d-note">5th bit</T>
      <Wire hot d="M635 100 H595" />
      <T x={640} y={105}>0</T>
    </Fig>
  );
}
