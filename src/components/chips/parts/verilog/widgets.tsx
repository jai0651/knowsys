"use client";

import { useState } from "react";

const code = { font: "14px/1.7 ui-monospace,Menlo,monospace", border: "1px solid var(--line)", borderRadius: 10, padding: "10px 14px", background: "var(--bg)", color: "var(--text)" } as const;

export function SwapLines() {
  const [swapped, setSwapped] = useState(false);
  const [a, setA] = useState(2);
  const b = 3;
  const lines = ["y = s + 1", "s = a + b"];
  if (swapped) lines.reverse();
  // Python starts with s = 0 and runs the two lines once, top to bottom.
  let s = 0, y = 0;
  for (const line of lines) {
    if (line.startsWith("s")) s = a + b;
    else y = s + 1;
  }
  return (
    <div className="box">
      <div className="box-label">Try it: swap the two lines</div>
      <div className="row center">
        <button className="btn primary" onClick={() => setSwapped(!swapped)}>Swap the lines</button>
        <button className="btn" onClick={() => setA((a % 5) + 1)}>a = {a} (change)</button>
        <span className="dim">b = {b}</span>
      </div>
      <div className="row center" style={{ alignItems: "stretch", marginTop: 12 }}>
        <div>
          <div className="dim">Python (s starts at 0)</div>
          <pre style={code}>{lines.join("\n")}</pre>
          <p className="center-text">y is <b>{y}</b></p>
        </div>
        <div>
          <div className="dim">Verilog</div>
          <pre style={code}>{lines.map((l) => `assign ${l};`).join("\n")}</pre>
          <p className="center-text">y is <b>{a + b + 1}</b></p>
        </div>
      </div>
    </div>
  );
}

const VALUES = [0, 5, 3, 7, 0];

export function EqualsStepper() {
  const [blocking, setBlocking] = useState(false);
  const [tick, setTick] = useState(1);
  let held = 0, total = 0;
  let before = { held, total };
  for (let i = 1; i < tick; i++) {
    before = { held, total };
    const v = VALUES[i];
    if (blocking) {
      held = v;
      total = total + held;
    } else {
      [held, total] = [v, total + held];
    }
  }
  const eq = blocking ? "= " : "<=";
  return (
    <div className="box">
      <div className="box-label">Step through the clock ticks</div>
      <div className="row center">
        <button className={blocking ? "btn" : "btn primary"} aria-pressed={!blocking} onClick={() => setBlocking(false)}>use &lt;=</button>
        <button className={blocking ? "btn primary" : "btn"} aria-pressed={blocking} onClick={() => setBlocking(true)}>use =</button>
      </div>
      <pre style={{ ...code, margin: "12px 0" }}>{`held  ${eq} value;\ntotal ${eq} total + held;`}</pre>
      <p className="center-text" aria-live="polite">
        Tick {tick}. value = <b>{VALUES[tick - 1]}</b>, held = <b>{held}</b>, total = <b>{total}</b>
      </p>
      <p className="dim center-text">
        {tick === 1
          ? "Reset is on, so everything is 0."
          : blocking
            ? `held changed first, to ${held}. Then total added that new ${held} to ${before.total}.`
            : `total added the old held (${before.held}) to the old total (${before.total}). held took ${held}.`}
      </p>
      <div className="row center">
        <button className="btn" disabled={tick === 1} onClick={() => setTick(tick - 1)}>Back</button>
        <button className="btn primary" disabled={tick === VALUES.length} onClick={() => setTick(tick + 1)}>Next tick</button>
        <button className="btn" onClick={() => setTick(1)}>Reset</button>
      </div>
    </div>
  );
}
