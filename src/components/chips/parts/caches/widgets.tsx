"use client";

import { useState } from "react";

type Order = "rows" | "columns";

/* The n-th place visited in a side x side grid that is stored row by row. */
const visit = (n: number, side: number, order: Order) => (order === "rows" ? n : (n % side) * side + Math.floor(n / side));

function OrderButtons({ order, pick }: { order: Order; pick: (o: Order) => void }) {
  return (
    <div className="row center">
      {(["rows", "columns"] as const).map((o) => (
        <button key={o} className={o === order ? "btn good" : "btn"} aria-pressed={o === order} onClick={() => pick(o)}>by {o}</button>
      ))}
    </div>
  );
}

const cell = (now: boolean, lit: boolean): React.CSSProperties => ({
  display: "grid", placeItems: "center", aspectRatio: "1", borderRadius: 4,
  font: "11px ui-monospace,Menlo,monospace",
  border: `1px solid ${lit || now ? "var(--accent)" : "var(--line)"}`,
  background: now ? "var(--accent)" : "var(--bg)",
  color: now ? "var(--on-accent)" : "var(--text)",
});

export function TwoWalks() {
  const [order, setOrder] = useState<Order>("rows");
  const [n, setN] = useState(0);
  const at = n ? visit(n - 1, 4, order) : -1;
  const before = n > 1 ? visit(n - 2, 4, order) : -1;
  const jump = at - before;

  return (
    <div className="box">
      <div className="box-label">Try it: two ways to walk one grid</div>
      <OrderButtons order={order} pick={(o) => { setOrder(o); setN(0); }} />
      <p className="dim">The grid as you picture it. Each box shows its position in memory.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 4, maxWidth: 180, margin: "0 auto" }}>
        {Array.from({ length: 16 }, (_, i) => <span key={i} style={cell(i === at, false)}>{i}</span>)}
      </div>
      <p className="dim">The same numbers as memory holds them, in one long line.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(16,minmax(0,1fr))", gap: 2 }}>
        {Array.from({ length: 16 }, (_, i) => <span key={i} style={cell(i === at, false)}>{i}</span>)}
      </div>
      <p className="after center-text" aria-live="polite">
        {n === 0 ? "Nothing read yet." : n === 1 ? "Read position 0." : `Read position ${at}. That is ${jump > 0 ? `${jump} forward` : `${-jump} back`} from the last one.`}
      </p>
      <div className="row center">
        <button className="btn primary" disabled={n === 16} onClick={() => setN(n + 1)}>Read next</button>
        <button className="btn" onClick={() => setN(0)}>Reset</button>
      </div>
    </div>
  );
}

/* A cache of 4 slots, each holding a line of 4 numbers, in front of an 8 x 8 grid. */
function simulate(reads: number, order: Order) {
  const slots: (number | null)[] = [null, null, null, null];
  let misses = 0;
  let last = "";
  for (let n = 0; n < reads; n++) {
    const at = visit(n, 8, order);
    const line = Math.floor(at / 4);
    const slot = line % 4;
    if (slots[slot] === line) {
      last = `Number ${at} is in line ${line}, already in slot ${slot}. Hit.`;
    } else {
      const old = slots[slot];
      misses++;
      slots[slot] = line;
      last = `Number ${at} is in line ${line}. Miss. It goes into slot ${slot}${old === null ? "" : ` and pushes out line ${old}`}.`;
    }
  }
  return { slots, misses, last };
}

export function CacheToy() {
  const [order, setOrder] = useState<Order>("rows");
  const [n, setN] = useState(0);
  const { slots, misses, last } = simulate(n, order);
  const at = n ? visit(n - 1, 8, order) : -1;

  return (
    <div className="box">
      <div className="box-label">Try it: a tiny cache, 4 slots of 4 numbers</div>
      <OrderButtons order={order} pick={(o) => { setOrder(o); setN(0); }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 3, maxWidth: 300, margin: "12px auto" }}>
        {Array.from({ length: 64 }, (_, i) => <span key={i} style={cell(i === at, slots.includes(Math.floor(i / 4)))}>{i}</span>)}
      </div>
      <p className="dim center-text">A green border means that number is in the cache right now.</p>
      <div style={{ maxWidth: 300, margin: "0 auto" }}>
        {slots.map((line, i) => (
          <div key={i} className="dim">slot {i}: {line === null ? "empty" : <span style={{ color: "var(--text)" }}>line {line} (numbers {line * 4} to {line * 4 + 3})</span>}</div>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">{n ? last : "Nothing read yet."}</p>
      <p className="center-text">Reads: <b>{n}</b> of 64. Hits: <b>{n - misses}</b>. Misses: <b>{misses}</b>.</p>
      <div className="row center">
        <button className="btn primary" disabled={n === 64} onClick={() => setN(n + 1)}>Read next</button>
        <button className="btn" disabled={n === 64} onClick={() => setN(64)}>Finish the walk</button>
        <button className="btn" onClick={() => setN(0)}>Reset</button>
      </div>
    </div>
  );
}
