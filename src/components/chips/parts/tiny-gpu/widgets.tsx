"use client";

import { useState } from "react";

/* Made-up pixels and weights, one pair per thread. */
const PIX = [9, 4, 7, 2];
const WGT = [3, 5, 1, 6];
const SHEET: [string, (t: number) => string][] = [
  ["i = my thread number", (t) => `i = ${t}`],
  ["p = pixel number i", (t) => `p = ${PIX[t]}`],
  ["w = weight number i", (t) => `w = ${WGT[t]}`],
  ["x = p × w", (t) => `x = ${PIX[t] * WGT[t]}`],
];

export function OneSheet() {
  const [line, setLine] = useState(0);
  return (
    <div className="box">
      <div className="box-label">One sheet, four workers</div>
      <ol style={{ paddingLeft: 22, margin: "8px 0", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 14 }}>
        {SHEET.map(([text], n) => (
          <li key={text} style={{ color: n === line - 1 ? "var(--accent)" : undefined, fontWeight: n === line - 1 ? 700 : 400 }}>{text}</li>
        ))}
      </ol>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 6, textAlign: "center" }}>
        {[0, 1, 2, 3].map((t) => (
          <div className="col" key={t}>
            <span className="dim">worker {t}</span>
            {SHEET.map(([text, value], n) => (
              <span key={text} style={{ fontFamily: "ui-monospace, Menlo, monospace", visibility: n < line ? "visible" : "hidden" }}>{value(t)}</span>
            ))}
          </div>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">
        {line === 0 ? "Press the button to read line 1 aloud." : `All four just did line ${line}.`}
      </p>
      <div className="row center">
        <button className="btn primary" disabled={line === SHEET.length} onClick={() => setLine(line + 1)}>Next line</button>
        <button className="btn" onClick={() => setLine(0)}>Start over</button>
      </div>
    </div>
  );
}

/* Totals are what the lab's testbench prints for each width. */
const CYCLES: Record<number, number> = { 1: 4710, 2: 3143, 4: 2361, 8: 1973, 16: 1785 };

export function TripTimeline() {
  const [lanes, setLanes] = useState(4);
  const cells = [
    ...Array.from({ length: lanes }, (_, t) => ({ k: `p${t}`, text: `p${t}`, mem: true })),
    ...Array.from({ length: lanes }, (_, t) => ({ k: `w${t}`, text: `w${t}`, mem: true })),
    ...["×", "+", "i", "?"].map((s) => ({ k: s, text: s, mem: false })),
  ];
  return (
    <div className="box">
      <div className="box-label">One trip round the loop, one square per cycle</div>
      <div className="row">
        {[1, 2, 4, 8, 16].map((n) => (
          <button key={n} className={n === lanes ? "btn primary" : "btn"} aria-pressed={n === lanes} onClick={() => setLanes(n)}>
            {n} {n === 1 ? "lane" : "lanes"}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 3, margin: "14px 0" }}>
        {cells.map((c) => (
          <span key={c.k} style={{
            width: 28, height: 28, display: "grid", placeItems: "center", borderRadius: 5, fontSize: 11,
            border: "1px solid var(--line)",
            background: c.mem ? "var(--bg)" : "var(--accent)",
            color: c.mem ? "var(--text)" : "var(--on-accent)",
          }}>{c.text}</span>
        ))}
      </div>
      <p aria-live="polite">
        This trip takes <b>{2 * lanes + 4}</b> cycles and finishes <b>{lanes}</b> of the 784 multiply-adds.
        The whole program takes <b>{CYCLES[lanes]}</b> cycles.
      </p>
      <p className="dim">Plain squares: the memory serving one lane (p = pixel, w = weight). Green: all lanes at once (multiply, add to total, step i, check i).</p>
    </div>
  );
}
