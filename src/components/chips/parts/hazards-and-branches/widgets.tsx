"use client";

import { useState } from "react";

const ROWS = [["addi x1, x0, 5", 1], ["addi x2, x1, 3", 2]] as const;
const STAGES = ["Fetch", "Decode", "Execute", "Memory", "Write back"];
const NOTES = [
  "Nothing has happened yet. Press the button.",
  "The first addi is fetched.",
  "The first addi is decoded. The second is fetched.",
  "The second addi reads x1 now, in Decode. x1 still holds 0.",
  "The second addi adds 0 + 3 in Execute.",
  "The first addi writes 5 into x1. Too late for the second one.",
  "The second addi writes 3 into x2.",
];

export function WrongAnswer() {
  const [c, setC] = useState(0);
  return (
    <div className="box">
      <div className="box-label">Watch it go wrong</div>
      <div className="table-scroll">
        <table>
          <thead><tr><th>instruction</th>{[1, 2, 3, 4, 5, 6].map((n) => <th key={n}>{n}</th>)}</tr></thead>
          <tbody>
            {ROWS.map(([text, start]) => (
              <tr key={text}>
                <td><code>{text}</code></td>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <td key={n} style={n === c ? { color: "var(--accent)", fontWeight: 700 } : undefined}>
                    {n <= c ? STAGES[n - start]?.[0] ?? "" : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="center-text">x1 = <b>{c >= 5 ? 5 : 0}</b> &nbsp; x2 = <b>{c >= 6 ? 3 : 0}</b></p>
      <p className="after center-text" aria-live="polite">{NOTES[c]}</p>
      <div className="row center">
        <button className="btn primary" disabled={c === 6} onClick={() => setC(c + 1)}>Next cycle</button>
        <button className="btn" onClick={() => setC(0)}>Reset</button>
      </div>
    </div>
  );
}

export function PredictorToy() {
  const [bits, setBits] = useState(1);
  const [n, setN] = useState(0);
  // a loop that goes round 4 times, entered 3 times
  const history = Array.from({ length: 12 }, (_, i) => i % 4 !== 3);
  let count = bits === 1 ? 0 : 1;
  let wrong = 0;
  const done: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const right = (bits === 1 ? count === 1 : count >= 2) === history[i];
    done.push(right);
    if (!right) wrong++;
    if (bits === 1) count = history[i] ? 1 : 0;
    else count = history[i] ? Math.min(3, count + 1) : Math.max(0, count - 1);
  }
  const guess = (bits === 1 ? count === 1 : count >= 2) ? "taken" : "not taken";

  return (
    <div className="box">
      <div className="box-label">Guess the branch: a 4-round loop, run 3 times</div>
      <div className="row center">
        {[1, 2].map((b) => (
          <button key={b} className={bits === b ? "btn primary" : "btn"} aria-pressed={bits === b} onClick={() => { setBits(b); setN(0); }}>{b}-bit predictor</button>
        ))}
      </div>
      <div className="row center" style={{ gap: 4, margin: "14px 0" }}>
        {history.map((taken, i) => (
          <span key={i} style={{
            width: 34, textAlign: "center", borderRadius: 7, padding: "4px 0", marginRight: i % 4 === 3 ? 10 : 0,
            border: `2px solid ${i >= n ? "var(--line)" : done[i] ? "var(--accent)" : "var(--bad)"}`,
          }}>
            {taken ? "T" : "N"}<br />{i >= n ? "·" : done[i] ? "✓" : "✗"}
          </span>
        ))}
      </div>
      <p className="center-text" aria-live="polite">
        {bits === 1 ? `Remembers: ${count ? "taken" : "not taken"}.` : `Count: ${count}.`}{" "}
        {n < 12 ? `Next guess: ${guess}.` : "Finished."} Wrong so far: <b>{wrong}</b> of {n}.
      </p>
      <div className="row center">
        <button className="btn primary" disabled={n === 12} onClick={() => setN(n + 1)}>Run the branch</button>
        <button className="btn" onClick={() => setN(0)}>Reset</button>
      </div>
      <p className="dim center-text">T: the branch was taken. N: it wasn&apos;t.</p>
    </div>
  );
}
