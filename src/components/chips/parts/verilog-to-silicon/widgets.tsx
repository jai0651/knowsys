"use client";

import { useState } from "react";

const STAGES = [
  { name: "1. Your text", note: "What you wrote. It says what the circuit should do and nothing about where anything goes.",
    body: "assign sum  = a ^ b ^ cin;\nassign cout = (a & b) | ((a ^ b) & cin);" },
  { name: "2. Gates", note: "A list of real parts and which wire joins which.",
    body: "NAND 1   reads a, b     drives p\nXOR 1    reads a, b     drives q\nNAND 2   reads cin, q   drives r\nXOR 2    reads cin, q   drives sum\nNAND 3   reads p, r     drives cout" },
  { name: "3. Places", note: "Every gate gets a spot. These positions are made up.",
    body: "row 1:  [NAND 1][XOR 1][NAND 2][XOR 2][NAND 3]" },
  { name: "4. Shapes", note: "A drawing for each layer of the chip. This little map is only a sketch of the idea.",
    body: "layer for transistors:  ▮▮ ▮▮▮▮ ▮▮ ▮▮▮▮ ▮▮\nlayer for wires 1:      ━━━━   ━━━━━━   ━━━\nlayer for wires 2:        ┃  ┃     ┃   ┃" },
];

export function StagesToy() {
  const [i, setI] = useState(0);
  return (
    <div className="box">
      <div className="box-label">Follow one full adder to the factory</div>
      <div className="row">
        {STAGES.map((s, k) => (
          <button key={s.name} className={k === i ? "btn primary" : "btn"} aria-pressed={k === i} onClick={() => setI(k)}>{s.name}</button>
        ))}
      </div>
      <pre aria-live="polite"><code>{STAGES[i].body}</code></pre>
      <p>{STAGES[i].note}</p>
    </div>
  );
}

const CELL = ["NAND 1", "XOR 1", "NAND 2", "XOR 2", "NAND 3"];
/* Each wire lists what it touches: a cell index, or "in" (left edge) or "out" (right edge). */
const NETS: [string, (number | "in" | "out")[]][] = [
  ["a", ["in", 0, 1]],
  ["b", ["in", 0, 1]],
  ["cin", ["in", 2, 3]],
  ["q", [1, 2, 3]],
  ["p", [0, 4]],
  ["r", [2, 4]],
  ["sum", [3, "out"]],
  ["cout", [4, "out"]],
];
const START = [4, 3, 0, 1, 2];

export function PlaceToy() {
  const [order, setOrder] = useState(START);
  const [first, setFirst] = useState<number | null>(null);
  const slot = (p: number | "in" | "out") => (p === "in" ? 0 : p === "out" ? 6 : order.indexOf(p) + 1);
  const spans = NETS.map(([name, pins]) => {
    const xs = pins.map(slot);
    return { name, xs, lo: Math.min(...xs), hi: Math.max(...xs) };
  });
  const total = spans.reduce((n, s) => n + s.hi - s.lo, 0);
  const px = (s: number) => 30 + s * 90;

  function click(k: number) {
    if (first === null) return setFirst(k);
    const next = [...order];
    [next[first], next[k]] = [next[k], next[first]];
    setOrder(next);
    setFirst(null);
  }

  return (
    <div className="box">
      <div className="box-label">Try it: click two gates to swap them</div>
      <div className="row center">
        {order.map((c, k) => (
          <button key={c} className={first === k ? "btn primary" : "btn"} aria-pressed={first === k} onClick={() => click(k)}>{CELL[c]}</button>
        ))}
      </div>
      <div className="fig-scroll">
        <svg viewBox="0 0 625 215" style={{ maxWidth: 600, minWidth: 460, display: "block", margin: "12px auto" }} role="img" aria-label={`Wires for the gates in this order. Total wire length ${total}.`}>
          {order.map((c, k) => (
            <g key={c}>
              <rect className="d-box" x={px(k + 1) - 36} y={4} width={72} height={30} rx={6} />
              <text className="d-note" x={px(k + 1)} y={24} textAnchor="middle">{CELL[c]}</text>
            </g>
          ))}
          {spans.map((s, row) => {
            const y = 54 + row * 21;
            return (
              <g key={s.name}>
                <path className="d-wire hot" d={`M${px(s.lo)} ${y} H${px(s.hi)}`} />
                {s.xs.map((x) => <circle key={x} className="d-dot" cx={px(x)} cy={y} r={4} />)}
                <text className="d-note" x={px(s.hi) + 8} y={y + 4}>{s.name}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="after center-text" aria-live="polite">
        Total wire length: <b>{total}</b> gate widths. {total === 19 ? "That's the shortest there is." : "Can you make it shorter?"}
      </p>
      <div className="row center">
        <button className="btn" onClick={() => { setOrder(START); setFirst(null); }}>Start over</button>
      </div>
    </div>
  );
}

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7];
const PRESETS: [string, number[]][] = [
  ["sum", [0, 1, 1, 0, 1, 0, 0, 1]],
  ["carry out", [0, 0, 0, 1, 0, 1, 1, 1]],
  ["all three are 1", [0, 0, 0, 0, 0, 0, 0, 1]],
];

export function LutToy() {
  const [table, setTable] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [ins, setIns] = useState([0, 0, 0]);
  const row = ins[0] * 4 + ins[1] * 2 + ins[2];
  return (
    <div className="box">
      <div className="box-label">Try it: fill the table, then pick the inputs</div>
      <div className="row center">
        {PRESETS.map(([name, t]) => <button key={name} className="btn" onClick={() => setTable(t)}>Load {name}</button>)}
      </div>
      <div className="row center" style={{ margin: "14px 0" }}>
        {(["a", "b", "cin"] as const).map((name, i) => (
          <button key={name} className={ins[i] ? "btn primary" : "btn"} aria-label={`${name} is ${ins[i]}. Flip it.`}
            onClick={() => setIns(ins.map((v, k) => (k === i ? 1 - v : v)))}>{name} = {ins[i]}</button>
        ))}
      </div>
      <div style={{ display: "grid", gap: 4, justifyContent: "center" }}>
        {ROWS.map((r) => (
          <div key={r} className="row center">
            <span className="dim" style={{ fontFamily: "ui-monospace, Menlo, monospace" }}>{r.toString(2).padStart(3, "0").split("").join(" ")}</span>
            <button className={table[r] ? "btn primary" : "btn"} aria-label={`Stored bit for inputs ${r.toString(2).padStart(3, "0")} is ${table[r]}. Flip it.`}
              onClick={() => setTable(table.map((v, k) => (k === r ? 1 - v : v)))}>{table[r]}</button>
            <span style={{ width: 18, color: "var(--accent)" }}>{r === row ? "◀" : ""}</span>
          </div>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">Output: <b>{table[row]}</b></p>
    </div>
  );
}
