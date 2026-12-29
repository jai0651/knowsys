"use client";

import { useState } from "react";

/* Made-up numbers. W[r][c] is the weight for pixel r and digit c. */
const W = [[2, 0, 1, 1], [0, 1, 2, 0], [1, 3, 0, 1], [1, 0, 1, 2]];
const PICS = [[1, 2, 0, 1], [0, 1, 3, 1]];
const NAMES = ["A", "B"];
const FOUR = [0, 1, 2, 3];
const score = (p: number, c: number) => FOUR.reduce((n, r) => n + PICS[p][r] * W[r][c], 0);

export function FetchCounter() {
  const [n, setN] = useState(0); // multiplications done, one digit at a time
  const reads = FOUR.map((r) => Math.floor(n / 4) + (r < n % 4 ? 1 : 0));
  return (
    <div className="box">
      <div className="box-label">Try it: one multiplier, fetching every time</div>
      <table>
        <thead>
          <tr><th>pixel</th>{FOUR.map((c) => <th key={c}>digit {c}</th>)}<th>times read</th></tr>
        </thead>
        <tbody>
          {FOUR.map((r) => (
            <tr key={r}>
              <td><b>{PICS[0][r]}</b></td>
              {FOUR.map((c) => {
                const done = c * 4 + r < n;
                return <td key={c} style={{ color: done ? "var(--accent)" : "var(--dim)", fontWeight: done ? 700 : 400 }}>{PICS[0][r]} × {W[r][c]}</td>;
              })}
              <td><b>{reads[r]}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="after center-text" aria-live="polite">
        Multiplications done: <b>{n}</b> of 16. Pixel reads from memory: <b>{n}</b>.
      </p>
      <div className="row center">
        <button className="btn primary" disabled={n >= 16} onClick={() => setN(n + 1)}>Next multiply</button>
        <button className="btn" disabled={n >= 16} onClick={() => setN(16)}>Do them all</button>
        <button className="btn" onClick={() => setN(0)}>Reset</button>
      </div>
    </div>
  );
}

type Px = { v: number; tag: string } | null;

/* Run the 4 x 4 array for `ticks` clock ticks. */
function run(ticks: number, late: boolean) {
  let x: Px[][] = FOUR.map(() => [null, null, null, null]);
  let s = FOUR.map(() => [0, 0, 0, 0]);
  const out: (number | null)[][] = PICS.map(() => [null, null, null, null]);
  const entering = (k: number, r: number): Px => {
    const p = late ? k - r : k;
    return PICS[p] ? { v: PICS[p][r], tag: NAMES[p] } : null;
  };
  for (let k = 0; k < ticks; k++) {
    const nx = x.map((row, r) => row.map((_, c) => (c === 0 ? entering(k, r) : x[r][c - 1])));
    s = s.map((row, r) => row.map((_, c) => (r === 0 ? 0 : s[r - 1][c]) + (nx[r][c]?.v ?? 0) * W[r][c]));
    x = nx;
    FOUR.forEach((c) => { const p = k - 3 - c; if (PICS[p]) out[p][c] = s[3][c]; });
  }
  return { x, s, out, next: FOUR.map((r) => entering(ticks, r)) };
}

const LAST = 8;

export function ArrayStepper() {
  const [late, setLate] = useState(true);
  const [t, setT] = useState(0);
  const { x, s, out, next } = run(t, late);
  const cellStyle = (on: boolean) => ({ border: `1px solid ${on ? "var(--accent)" : "var(--line)"}`, borderRadius: 8, padding: "4px 2px", textAlign: "center" as const });

  return (
    <div className="box">
      <div className="box-label">Step through the array</div>
      <div className="row center">
        {[true, false].map((v) => (
          <button key={String(v)} className={late === v ? "btn good" : "btn"} aria-pressed={late === v} onClick={() => { setLate(v); setT(0); }}>
            {v ? "Each row starts one tick later" : "All rows start together"}
          </button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "52px repeat(4, minmax(0, 1fr))", gap: 5, margin: "14px 0", fontSize: 12 }}>
        <span className="dim" style={{ fontSize: 12 }}>next in</span>
        {FOUR.map((c) => <b key={c} style={{ textAlign: "center" }}>digit {c}</b>)}
        {FOUR.map((r) => [
          <span key={`in${r}`} style={{ alignSelf: "center" }} className={next[r] ? "carry on" : "carry"}>
            {next[r] ? `${next[r]!.tag}: ${next[r]!.v}` : "–"} →
          </span>,
          ...FOUR.map((c) => (
            <div key={`${r}-${c}`} style={cellStyle(!!x[r][c])}>
              <div className="dim" style={{ fontSize: 11 }}>weight {W[r][c]}</div>
              <div>{x[r][c] ? `${x[r][c]!.tag}: ${x[r][c]!.v}` : "–"}</div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{s[r][c]}</div>
            </div>
          )),
        ])}
      </div>
      <table>
        <thead>
          <tr><th>scores</th>{FOUR.map((c) => <th key={c}>digit {c}</th>)}</tr>
        </thead>
        <tbody>
          {PICS.map((_, p) => (
            <tr key={p}>
              <td>picture {NAMES[p]}</td>
              {FOUR.map((c) => {
                const got = out[p][c];
                const ok = got === score(p, c);
                return (
                  <td key={c} style={{ color: got === null ? "var(--dim)" : ok ? "var(--accent)" : "var(--bad)", fontWeight: 700 }}>
                    {got === null ? "…" : ok ? got : `${got} (want ${score(p, c)})`}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="after center-text" aria-live="polite">Ticks done: <b>{t}</b> of {LAST}.</p>
      <div className="row center">
        <button className="btn" disabled={t === 0} onClick={() => setT(t - 1)}>Back</button>
        <button className="btn primary" disabled={t >= LAST} onClick={() => setT(t + 1)}>Next tick</button>
        <button className="btn" onClick={() => setT(0)}>Reset</button>
      </div>
    </div>
  );
}
