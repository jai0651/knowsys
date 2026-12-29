"use client";

import { useState } from "react";

/* A soft-edged 7, computed so the numbers aren't all 0 or 1. */
const PIC = Array.from({ length: 784 }, (_, i) => {
  const x = i % 28, y = Math.floor(i / 28);
  const toBar = Math.hypot(Math.max(7 - x, 0, x - 20), y - 6);
  const t = Math.min(1, Math.max(0, (y - 6) / 17));
  const toStem = Math.hypot(x - (20 - 9 * t), y - (6 + 17 * t));
  return Math.min(1, Math.max(0, 2.2 - Math.min(toBar, toStem)));
});

export function PixelPeek() {
  const [at, setAt] = useState({ x: 16, y: 11 });
  const move = (x: number, y: number) => setAt({ x: Math.min(23, Math.max(0, x)), y: Math.min(23, Math.max(0, y)) });
  return (
    <div className="box">
      <div className="box-label">Look closer: click anywhere on the picture</div>
      <div className="digit">
        <svg viewBox="0 0 28 28" role="img" aria-label="A handwritten 7 made of 28 by 28 dots, with a small square window on it" style={{ cursor: "pointer" }}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            move(Math.floor(((e.clientX - r.left) / r.width) * 28) - 2, Math.floor(((e.clientY - r.top) / r.height) * 28) - 2);
          }}>
          {PIC.map((v, i) => (
            <g key={i}>
              <rect x={i % 28} y={Math.floor(i / 28)} width={0.92} height={0.92} className="dot-blank" />
              <rect x={i % 28} y={Math.floor(i / 28)} width={0.92} height={0.92} className="dot-ink" opacity={v} />
            </g>
          ))}
          <rect x={at.x} y={at.y} width={5} height={5} fill="none" stroke="var(--accent)" strokeWidth={0.4} />
        </svg>
        <div>
          <div className="dim">What the chip gets for that square</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 46px)", gap: 3, font: "14px ui-monospace,Menlo,monospace", textAlign: "center", marginTop: 6 }} aria-live="polite">
            {Array.from({ length: 25 }, (_, k) => (
              <span key={k} style={{ border: "1px solid var(--line)", borderRadius: 6, padding: "6px 0" }}>
                {PIC[(at.y + Math.floor(k / 5)) * 28 + at.x + (k % 5)].toFixed(2)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="row center">
        <button className="btn" onClick={() => move(at.x - 2, at.y)} aria-label="Move left">←</button>
        <button className="btn" onClick={() => move(at.x, at.y - 2)} aria-label="Move up">↑</button>
        <button className="btn" onClick={() => move(at.x, at.y + 2)} aria-label="Move down">↓</button>
        <button className="btn" onClick={() => move(at.x + 2, at.y)} aria-label="Move right">→</button>
      </div>
    </div>
  );
}

const SEVEN = [1, 1, 1, 0, 1, 0, 1, 0, 0];

export function WeightToy() {
  const [ink, setInk] = useState<number[]>(SEVEN);
  const [signed, setSigned] = useState(false);
  const w = SEVEN.map((s) => (s ? 1 : signed ? -1 : 0));
  const score = ink.reduce((n, v, i) => n + v * w[i], 0);
  return (
    <div className="box">
      <div className="box-label">Try it: how much does your drawing look like a 7?</div>
      <div className="row center">
        <button className={signed ? "btn" : "btn primary"} aria-pressed={!signed} onClick={() => setSigned(false)}>Weights of 1 and 0</button>
        <button className={signed ? "btn primary" : "btn"} aria-pressed={signed} onClick={() => setSigned(true)}>Weights of 1 and −1</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 64px)", gap: 6, justifyContent: "center", margin: "12px 0" }}>
        {ink.map((v, i) => (
          <button key={i} className={v ? "bit on" : "bit"} style={{ width: 64, height: 64, fontSize: 14 }}
            aria-label={`Dot ${i} is ${v ? "inked" : "blank"}, weight ${w[i]}. Flip it.`}
            onClick={() => setInk(ink.map((x, j) => (j === i ? 1 - x : x)))}>
            {v} × {w[i] < 0 ? "−1" : w[i]}
          </button>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">Score: <b>{score}</b></p>
      <div className="row center">
        <button className="btn" onClick={() => setInk(SEVEN)}>Draw a 7</button>
        <button className="btn" onClick={() => setInk([0, 1, 0, 0, 1, 0, 0, 1, 0])}>Draw a 1</button>
        <button className="btn" onClick={() => setInk(Array(9).fill(1))}>Ink everything</button>
      </div>
    </div>
  );
}

const STEPS = [
  { say: "Before we start. The pixel and the weight are in memory. The running total is already in a register.", regs: ["", "", "", "2.10"], trips: 0, from: "" },
  { say: "Instruction 1: copy the number at address 7,940 (the pixel) into a register.", regs: ["0.73", "", "", "2.10"], trips: 1, from: "pixel" },
  { say: "Instruction 2: copy the number at address 5,588 (the weight) into another register.", regs: ["0.73", "0.50", "", "2.10"], trips: 2, from: "weight" },
  { say: "Instruction 3: the arithmetic unit multiplies 0.73 by 0.50 and puts 0.365 in a register.", regs: ["0.73", "0.50", "0.365", "2.10"], trips: 2, from: "mul" },
  { say: "Instruction 4: the arithmetic unit adds 0.365 to the total. 2.10 becomes 2.465.", regs: ["0.73", "0.50", "0.365", "2.465"], trips: 2, from: "add" },
];

export function FollowOne() {
  const [s, setS] = useState(0);
  const { say, regs, trips, from } = STEPS[s];
  const lit = (on: boolean) => (on ? "d-wire hot" : "d-wire");
  const names = ["pixel", "weight", "product", "total"];
  return (
    <div className="box">
      <div className="box-label">Follow one multiply-add</div>
      <div className="fig-scroll">
        <svg viewBox="0 0 560 250" style={{ width: "100%", minWidth: 440 }} role="img" aria-label={say}>
          <text className="d-title" x={75} y={18} textAnchor="middle">memory</text>
          <text className="d-title" x={285} y={18} textAnchor="middle">registers</text>
          <text className="d-title" x={480} y={18} textAnchor="middle">arithmetic unit</text>
          {([[35, "7,940", "0.73"], [100, "5,588", "0.50"]] as const).map(([y, addr, v]) => (
            <g key={addr}>
              <rect className="d-box" x={20} y={y} width={110} height={44} rx={8} />
              <text className="d-text" x={75} y={y + 28} textAnchor="middle">{v}</text>
              <text className="d-note" x={75} y={y - 6} textAnchor="middle">address {addr}</text>
            </g>
          ))}
          <path className={lit(from === "pixel")} d="M130 57 H230" />
          <path className={lit(from === "weight")} d="M130 122 H180 V107 H230" />
          {names.map((n, i) => (
            <g key={n}>
              <rect className="d-box" x={230} y={35 + i * 50} width={110} height={44} rx={8} />
              <text className="d-note" x={238} y={61 + i * 50}>{n}</text>
              <text className="d-text" x={332} y={62 + i * 50} textAnchor="end">{regs[i]}</text>
            </g>
          ))}
          <rect className="d-box" x={430} y={45} width={100} height={60} rx={10} />
          <text className="d-title" x={480} y={80} textAnchor="middle">multiply</text>
          <rect className="d-box" x={430} y={155} width={100} height={60} rx={10} />
          <text className="d-title" x={480} y={190} textAnchor="middle">add</text>
          <path className={lit(from === "mul")} d="M340 57 H430 M340 100 H430 M430 92 H385 V157 H340" />
          <path className={lit(from === "add")} d="M340 164 H430 M340 207 H430 M480 215 V240 H285 V229" />
        </svg>
      </div>
      <p className="after" aria-live="polite">{say}</p>
      <p className="dim">Trips to memory so far: <b>{trips}</b></p>
      <div className="row center">
        <button className="btn" disabled={s === 0} onClick={() => setS(s - 1)}>Back</button>
        <button className="btn primary" disabled={s === STEPS.length - 1} onClick={() => setS(s + 1)}>Next step</button>
        <button className="btn" onClick={() => setS(0)}>Reset</button>
      </div>
    </div>
  );
}
