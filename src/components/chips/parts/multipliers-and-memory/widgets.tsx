"use client";

import { useState } from "react";

export function RepeatAdd() {
  const [n, setN] = useState(0);
  return (
    <div className="box">
      <div className="box-label">Try it: 13 × 11 with only an adder</div>
      <div className="row center">
        <button className="btn primary" disabled={n === 11} onClick={() => setN(n + 1)}>Add 13</button>
        <button className="btn" onClick={() => setN(0)}>Reset</button>
      </div>
      <p className="after center-text" aria-live="polite">
        Additions so far: <b>{n}</b> of 11. Total: <b>{n * 13}</b>. {n === 11 ? "That is 13 × 11." : ""}
      </p>
    </div>
  );
}

const bin = (n: number, w: number) => n.toString(2).padStart(w, "0");

export function ShiftAdd() {
  const [a, setA] = useState(13);
  const [b, setB] = useState(11);
  const [step, setStep] = useState(0);
  const rows = [0, 1, 2, 3].map((i) => ((b >> i) & 1 ? a << i : 0));
  const total = rows.slice(0, step).reduce((s, v) => s + v, 0);
  const pick = (set: (n: number) => void, v: number) => { set(v); setStep(0); };

  return (
    <div className="box">
      <div className="box-label">Build the product row by row</div>
      <div className="row">
        {([["a", a, setA], ["b", b, setB]] as const).map(([name, val, set]) => (
          <label key={name} className="num">
            {name} = <select value={val} onChange={(e) => pick(set, Number(e.target.value))}>
              {Array.from({ length: 16 }, (_, n) => <option key={n} value={n}>{n} ({bin(n, 4)})</option>)}
            </select>
          </label>
        ))}
      </div>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>bit of b</th><th>is it on?</th><th>row</th><th>row as a number</th></tr></thead>
          <tbody>
            {rows.map((v, i) => (
              <tr key={i} style={{ opacity: i < step ? 1 : 0.3 }}>
                <td>worth {2 ** i}</td>
                <td>{i < step ? ((b >> i) & 1 ? "yes: copy a, shifted " + i : "no: all 0s") : "?"}</td>
                <td><code>{i < step ? bin(v, 8) : "????????"}</code></td>
                <td>{i < step ? v : "?"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="after center-text" aria-live="polite">
        Total: <b>{total}</b> <code>{bin(total, 8)}</code> {step === 4 ? `That is ${a} × ${b}.` : ""}
      </p>
      <div className="row center">
        <button className="btn primary" disabled={step === 4} onClick={() => setStep(step + 1)}>Next row</button>
        <button className="btn" onClick={() => setStep(0)}>Reset</button>
      </div>
    </div>
  );
}

export function SramToy() {
  const [cells, setCells] = useState([12, 7, 200, 3, 0, 91, 255, 45]);
  const [addr, setAddr] = useState(2);
  const [value, setValue] = useState(99);

  return (
    <div className="box">
      <div className="box-label">Try it: a memory with 8 slots</div>
      <p>Click an address to read that slot.</p>
      <div style={{ display: "grid", gap: 4, maxWidth: 320, margin: "0 auto" }}>
        {cells.map((v, i) => (
          <button key={i} className={i === addr ? "btn good" : "btn"} aria-pressed={i === addr} onClick={() => setAddr(i)}
            style={{ display: "flex", justifyContent: "space-between", fontFamily: "ui-monospace,Menlo,monospace" }}>
            <span>address {bin(i, 3)}</span><span>{bin(v, 8)} = {v}</span>
          </button>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">Output wires: <b>{cells[addr]}</b></p>
      <div className="row center">
        <label className="num">new number <select value={value} onChange={(e) => setValue(Number(e.target.value))}>
          {[0, 1, 42, 99, 128, 255].map((n) => <option key={n} value={n}>{n}</option>)}
        </select></label>
        <button className="btn primary" onClick={() => setCells(cells.map((v, i) => (i === addr ? value : v)))}>Write it at {bin(addr, 3)}</button>
      </div>
    </div>
  );
}
