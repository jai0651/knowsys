"use client";

import { useState } from "react";

const PIXELS = [3, 5, 2, 4];

export function BeTheMemory() {
  const fresh = { i: 0, b: 0, saved: 0 };
  const [s, set] = useState(fresh);
  const a = PIXELS[s.i];
  const last = s.i === PIXELS.length - 1;
  const right = PIXELS.slice(0, s.i + 1).reduce((n, v) => n + v, 0);
  return (
    <div className="box">
      <div className="box-label">Try it: add 3, 5, 2 and 4 with an adder that takes two numbers</div>
      <p className="center-text">pixel <b>{a}</b> + input b <b>{s.b}</b> = output <b>{a + s.b}</b></p>
      <p className="center-text dim">Your scrap of paper says {s.saved}.</p>
      <div className="row center">
        <button className="btn" onClick={() => set({ ...s, saved: a + s.b })}>Write down the output</button>
        <button className="btn primary" disabled={last} onClick={() => set({ ...s, i: s.i + 1, b: s.saved })}>Bring in next pixel</button>
        <button className="btn" onClick={() => set(fresh)}>Reset</button>
      </div>
      {last && <p className="after center-text" aria-live="polite">Last pixel. The total should be {right}, and the output says {a + s.b}.</p>}
    </div>
  );
}

type Sample = { d: number; c: number; latch: number; mid: number; ff: number };

export function LatchVsFlop() {
  const start: Sample = { d: 0, c: 0, latch: 0, mid: 0, ff: 0 };
  const [h, setH] = useState<Sample[]>([start]);
  const now = h[h.length - 1];
  function change(d: number, c: number) {
    const latch = c ? d : now.latch;
    const mid = c ? now.mid : d;
    const ff = c ? mid : now.ff;
    setH([...h, { d, c, latch, mid, ff }].slice(-16));
  }
  const trace = (key: keyof Sample, y: number) =>
    h.map((s, i) => `${i ? "V" + (y - s[key] * 22) + " " : "M70 " + (y - s[key] * 22) + " "}H${70 + (i + 1) * 30}`).join(" ");
  return (
    <div className="box">
      <div className="box-label">Try it: change D and the clock, and compare the two bottom lines</div>
      <div className="fig-scroll">
        <svg viewBox="0 0 560 190" style={{ width: "100%", minWidth: 420 }} role="img" aria-label={`D is ${now.d}, clock is ${now.c}, latch output is ${now.latch}, flip-flop output is ${now.ff}`}>
          {([["clock", "c", 35], ["D", "d", 80], ["latch", "latch", 125], ["flip-flop", "ff", 170]] as const).map(([name, key, y]) => (
            <g key={name}>
              <text className="d-text" x={0} y={y - 6}>{name}</text>
              <path className={key === "latch" || key === "ff" ? "d-wire hot" : "d-wire"} d={trace(key, y)} />
            </g>
          ))}
        </svg>
      </div>
      <div className="row center">
        <button className="btn" onClick={() => change(1 - now.d, now.c)}>D is {now.d}. Flip it</button>
        <button className="btn primary" onClick={() => change(now.d, 1 - now.c)}>Clock is {now.c}. Flip it</button>
        <button className="btn" onClick={() => setH([start])}>Reset</button>
      </div>
    </div>
  );
}

/* The 4-bit ripple-carry adder of chapter 4, one gate delay per step. */
type State = { p: number[]; g: number[]; s: number[]; t: number[]; c: number[] };
const bits = (n: number) => [0, 1, 2, 3].map((i) => (n >> i) & 1);
function step(x: State, a: number, b: number): State {
  const A = bits(a), B = bits(b);
  const cin = (i: number) => (i ? x.c[i - 1] : 0);
  return {
    p: A.map((v, i) => v ^ B[i]),
    g: A.map((v, i) => v & B[i]),
    s: x.p.map((v, i) => v ^ cin(i)),
    t: x.p.map((v, i) => v & cin(i)),
    c: x.g.map((v, i) => v | x.t[i]),
  };
}

const ADD = [7, 1, 5, 2];

export function ClockSpeed() {
  const [period, setPeriod] = useState(8);
  const [ticks, setTicks] = useState(0);
  let state: State = { p: bits(0), g: bits(0), s: bits(0), t: bits(0), c: bits(0) };
  let total = 0, right = 0;
  const rows = ADD.slice(0, ticks).map((v) => {
    for (let k = 0; k < period; k++) state = step(state, v, total);
    total = state.s.reduce((n, bit, i) => n + (bit << i), 0);
    right += v;
    return { v, total, right };
  });
  return (
    <div className="box">
      <div className="box-label">Try it: run the clock too fast</div>
      <label className="num">
        time between ticks = <select value={period} onChange={(e) => { setPeriod(Number(e.target.value)); setTicks(0); }}>
          {[2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n} gate steps</option>)}
        </select>
      </label>
      <div className="table-scroll">
        <table>
          <thead><tr><th>tick</th><th>added</th><th>register takes</th><th>should be</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td><td>{r.v}</td>
                <td style={r.total === r.right ? undefined : { color: "var(--bad)", fontWeight: 700 }}>{r.total}{r.total === r.right ? "" : " (wrong)"}</td>
                <td>{r.right}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row center">
        <button className="btn primary" disabled={ticks === ADD.length} onClick={() => setTicks(ticks + 1)}>Tick</button>
        <button className="btn" onClick={() => setTicks(0)}>Reset</button>
      </div>
    </div>
  );
}
