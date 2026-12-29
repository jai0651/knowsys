"use client";

import { useState } from "react";

const STATIONS = ["soap", "scrub", "rinse", "wax", "dry"];
const CARS = 4;

export function CarWash() {
  const [overlap, setOverlap] = useState(false);
  const [step, setStep] = useState(0);
  const gap = overlap ? 1 : 5; // steps between one car entering and the next
  const last = (CARS - 1) * gap + 5;
  const done = Array.from({ length: CARS }, (_, i) => i).filter((i) => step >= i * gap + 5).length;
  const carAt = (s: number) => {
    for (let i = 0; i < CARS; i++) if (step - i * gap === s) return i + 1;
    return 0;
  };
  return (
    <div className="box">
      <div className="box-label">Try it: wash four cars</div>
      <div className="row center">
        {[false, true].map((v) => (
          <button key={String(v)} className={overlap === v ? "btn good" : "btn"} aria-pressed={overlap === v} onClick={() => { setOverlap(v); setStep(0); }}>
            {v ? "A new car every 2 minutes" : "One car at a time"}
          </button>
        ))}
      </div>
      <div className="columns">
        {STATIONS.map((name, s) => (
          <div className="col" key={name}>
            <span>{name}</span>
            <span className={carAt(s) ? "carry on" : "carry"}>{carAt(s) ? `car ${carAt(s)}` : "idle"}</span>
          </div>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">
        Minute {step * 2}. Cars finished: <b>{done}</b> of {CARS}.
      </p>
      <div className="row center">
        <button className="btn primary" disabled={step >= last} onClick={() => setStep(step + 1)}>Next 2 minutes</button>
        <button className="btn" onClick={() => setStep(0)}>Reset</button>
      </div>
    </div>
  );
}

const NAMES = ["fetch", "decode", "execute", "memory", "write back"];
const START = [200, 100, 150, 200, 50];

export function StageBalancer() {
  const [d, setD] = useState(START);
  const [reg, setReg] = useState(30);
  const long = d.reduce((a, b) => a + b, 0);
  const cycle = Math.max(...d) + reg;
  const slider = (label: string, value: number, min: number, max: number, set: (n: number) => void) => (
    <label key={label} style={{ display: "grid", gridTemplateColumns: "110px 1fr 60px", gap: 8, alignItems: "center" }}>
      <span>{label}</span>
      <input type="range" min={min} max={max} step={10} value={value} onChange={(e) => set(Number(e.target.value))} style={{ accentColor: "var(--accent)", width: "100%" }} />
      <span>{value} ps</span>
    </label>
  );
  return (
    <div className="box">
      <div className="box-label">Try it: change the stage times</div>
      {NAMES.map((n, i) => slider(n, d[i], 50, 500, (v) => setD(d.map((x, j) => (j === i ? v : x)))))}
      {slider("register cost", reg, 0, 100, setReg)}
      <table style={{ marginTop: 12, marginBottom: 8 }}>
        <thead><tr><th></th><th>one long cycle</th><th>pipelined</th></tr></thead>
        <tbody>
          <tr><td>clock period</td><td>{long} ps</td><td>{cycle} ps</td></tr>
          <tr><td>latency (one instruction)</td><td>{long} ps</td><td>{5 * cycle} ps</td></tr>
          <tr><td>one instruction finishes every</td><td>{long} ps</td><td>{cycle} ps</td></tr>
        </tbody>
      </table>
      <p className="after center-text" aria-live="polite">Throughput is <b>{(long / cycle).toFixed(2)}</b> times higher with the pipeline.</p>
      <div className="row center"><button className="btn" onClick={() => { setD(START); setReg(30); }}>Reset</button></div>
    </div>
  );
}
