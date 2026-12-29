"use client";

import { useState } from "react";

export function LaneFeeder() {
  const [units, setUnits] = useState(1);
  const [own, setOwn] = useState(false);
  const busy = own ? units : 1;

  return (
    <div className="box">
      <div className="box-label">Try it: buy more multiply-add units</div>
      <div className="row">
        <span className="dim">Units:</span>
        {[1, 2, 5, 10].map((n) => (
          <button key={n} className={n === units ? "btn primary" : "btn"} aria-pressed={n === units} onClick={() => setUnits(n)}>{n}</button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <span className="dim">Weights:</span>
        <button className={own ? "btn" : "btn primary"} aria-pressed={!own} onClick={() => setOwn(false)}>one shared memory</button>
        <button className={own ? "btn primary" : "btn"} aria-pressed={own} onClick={() => setOwn(true)}>a memory for each unit</button>
      </div>
      <p className="dim center-text" style={{ marginTop: 14 }}>One tick of the clock. A lit unit has numbers to work on.</p>
      <div className="row center">
        {Array.from({ length: units }, (_, i) => (
          <span key={i} className={i < busy ? "bit on out" : "bit out"}>{i < busy ? "×+" : ""}</span>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">
        {busy} of {units} busy. One picture takes <b>{(7840 / busy).toLocaleString("en-US")}</b> ticks.
      </p>
    </div>
  );
}

/* One lane, three made-up pixels. The pixel memory answers one tick late. */
const PIXELS = [3, 1, 2];
const WEIGHTS = [2, 5, 4];

export function LateStepper() {
  const [late, setLate] = useState(false);
  const [n, setN] = useState(0);
  // Address asked for on each tick. After the last one it goes back to 0 and waits.
  const asked = [0, 1, 2, 0];
  // What comes out is what was asked for on the tick before. Before tick 1 the address sat at 0.
  const shown = [0, 0, 1, 2];
  const adds = late ? [false, true, true, true] : [true, true, true, false];
  let total = 0;
  const rows = asked.map((a, t) => {
    const k = shown[t];
    if (adds[t]) total += PIXELS[k] * WEIGHTS[k];
    return { a, k, add: adds[t], total };
  });

  return (
    <div className="box">
      <div className="box-label">Step through: when should the lane add?</div>
      <p>Pixels 3, 1, 2. Weights 2, 5, 4. The right total is 6 + 5 + 8 = 19.</p>
      <div className="row">
        <button className={late ? "btn" : "btn primary"} aria-pressed={!late} onClick={() => { setLate(false); setN(0); }}>add as soon as we ask</button>
        <button className={late ? "btn primary" : "btn"} aria-pressed={late} onClick={() => { setLate(true); setN(0); }}>add one tick later</button>
      </div>
      <div className="table-scroll" style={{ marginTop: 12 }}>
        <table>
          <thead><tr><th>tick</th><th>address asked</th><th>memory is showing</th><th>add?</th><th>total after</th></tr></thead>
          <tbody>
            {rows.slice(0, n).map((r, t) => (
              <tr key={t}>
                <td>{t + 1}</td>
                <td>{r.a}</td>
                <td>{PIXELS[r.k]} and {WEIGHTS[r.k]}</td>
                <td>{r.add ? "yes" : "no"}</td>
                <td>{r.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="after center-text" aria-live="polite">
        {n < 4 ? `${n} of 4 ticks shown.` : total === 19 ? "19. Every pair counted once." : `${total}, which is wrong. The first pair counted twice and the last one never did.`}
      </p>
      <div className="row center">
        <button className="btn primary" disabled={n === 4} onClick={() => setN(n + 1)}>Next tick</button>
        <button className="btn" onClick={() => setN(0)}>Reset</button>
      </div>
    </div>
  );
}
