"use client";

import { useState } from "react";
import { Plot, px, py } from "./plot";

const fmt = (n: number) => (n >= 10 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toFixed(2));

export function TwoWaits() {
  const [perByte, setPerByte] = useState(0.5);
  const [fast, setFast] = useState(false);
  const move = 100; // ms: 1 GB at 10 GB/s
  const math = (perByte / (fast ? 80 : 40)) * 1000; // ms: perByte billion FLOP
  const total = Math.max(move, math);
  const bar = (label: string, ms: number) => (
    <div style={{ margin: "10px 0" }}>
      <div className="dim">{label}: {Number(ms.toFixed(1))} ms</div>
      <div style={{ height: 14, borderRadius: 4, width: `${(ms / 400) * 100}%`, background: ms === total ? "var(--accent)" : "var(--line)" }} />
    </div>
  );
  return (
    <div className="box">
      <div className="box-label">Try it: which part are you waiting for?</div>
      <div className="row">
        <button className={perByte === 0.5 ? "btn primary" : "btn"} aria-pressed={perByte === 0.5} onClick={() => setPerByte(0.5)}>Program A</button>
        <button className={perByte === 16 ? "btn primary" : "btn"} aria-pressed={perByte === 16} onClick={() => setPerByte(16)}>Program B</button>
        <label><input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} /> arithmetic twice as fast</label>
      </div>
      {bar("bringing 1 GB from memory", move)}
      {bar(`doing ${perByte} billion operations`, math)}
      <p className="after" aria-live="polite">The program takes about <b>{Number(total.toFixed(1))} ms</b>.</p>
      <p className="dim">Both programs read 1 GB. A does half an operation on each byte and B does 16. The machine is made up.</p>
    </div>
  );
}

export function RooflineExplorer() {
  const [e, setE] = useState(-1); // intensity = 2^e
  const [bw, setBw] = useState(10);
  const [peak, setPeak] = useState(40);
  const i = 2 ** e;
  const rate = Math.min(peak, bw * i);
  const slider = (label: string, value: number, min: number, max: number, step: number, set: (n: number) => void) => (
    <label style={{ display: "block" }}>
      {label}
      <input type="range" style={{ width: "100%" }} min={min} max={max} step={step} value={value} onChange={(ev) => set(Number(ev.target.value))} />
    </label>
  );
  return (
    <div className="box">
      <div className="box-label">Move the program, then move the roofs</div>
      <div className="fig-scroll">
        <svg viewBox="0 0 640 315" style={{ width: "100%", minWidth: 460 }} role="img" aria-label={`Roofline plot. At ${i} FLOP per byte the limit is ${fmt(rate)} GFLOP per second.`}>
          <Plot peak={peak} bw={bw} />
          <circle cx={px(i)} cy={py(rate)} r={7} style={{ fill: "var(--accent)" }} />
        </svg>
      </div>
      {slider(`Program: ${e < 0 ? `1/${2 ** -e}` : i} FLOP per byte`, e, -6, 8, 1, setE)}
      {slider(`Machine: bandwidth ${bw} GB/s`, bw, 5, 80, 5, setBw)}
      {slider(`Machine: peak arithmetic ${peak} GFLOP/s`, peak, 10, 160, 10, setPeak)}
      <p className="after center-text" aria-live="polite">
        Limit: <b>{fmt(rate)} GFLOP/s</b>. {bw * i < peak ? "Memory is the limit." : bw * i > peak ? "Arithmetic is the limit." : "This is the ridge point."}
      </p>
    </div>
  );
}
