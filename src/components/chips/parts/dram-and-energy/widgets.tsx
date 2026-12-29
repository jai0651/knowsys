"use client";

import { useState } from "react";

/* The leak rate is made up so that it can be watched. */
export function LeakyCell() {
  const [charge, setCharge] = useState(100);
  const [time, setTime] = useState(0);
  const [note, setNote] = useState("You stored a 1. The bucket is full.");

  const wait = () => {
    const c = Math.max(0, charge - 20);
    setCharge(c);
    setTime(time + 16);
    setNote(c >= 50 ? "It leaked a bit. It would still read as 1." : "Less than half full. A read now says 0.");
  };
  const refresh = () => {
    const one = charge >= 50;
    setCharge(one ? 100 : 0);
    setNote(one ? "Read a 1 and wrote it back. Full again." : "Read a 0 and wrote back a 0. Your 1 is gone.");
  };

  return (
    <div className="box">
      <div className="box-label">Try it: keep a 1 alive</div>
      <div className="row center">
        <svg width="90" height="120" viewBox="0 0 90 120" role="img" aria-label={`A bucket ${charge} percent full`}>
          <rect x="15" y={110 - charge} width="60" height={charge} style={{ fill: "var(--accent)" }} />
          <path d="M14 8 V111 H76 V8" style={{ fill: "none", stroke: "var(--dim)", strokeWidth: 2 }} />
          <path d="M8 60 H82" style={{ stroke: "var(--text)", strokeDasharray: "4 4" }} />
        </svg>
        <div>
          <p>Time: <b>{time} ms</b><br />Charge: <b>{charge}%</b><br />Reads as: <b>{charge >= 50 ? 1 : 0}</b></p>
        </div>
      </div>
      <p className="after center-text" aria-live="polite">{note}</p>
      <div className="row center">
        <button className="btn primary" onClick={wait}>Wait 16 ms</button>
        <button className="btn" onClick={refresh}>Read and write back</button>
        <button className="btn" onClick={() => { setCharge(100); setTime(0); setNote("You stored a 1. The bucket is full."); }}>Start over</button>
      </div>
      <p className="dim center-text">The leak speed here is made up. The dashed line is halfway.</p>
    </div>
  );
}

const STEP = 13.75;
type Mem = { open: number | null; total: number; reads: number; last: string; col: number };
const fresh: Mem = { open: null, total: 0, reads: 0, last: "No row is open.", col: -1 };

function read(m: Mem, row: number, col: number): Mem {
  const steps = m.open === row ? 1 : m.open === null ? 2 : 3;
  const what = ["", "pick", "open, pick", "close, open, pick"][steps];
  return { open: row, col, total: m.total + steps * STEP, reads: m.reads + 1, last: `Row ${row}, column ${col}: ${what}, ${steps * STEP} ns.` };
}

export function RowToy() {
  const [m, setM] = useState(fresh);
  const run = (rowOf: (i: number) => number) =>
    setM(Array.from({ length: 8 }, (_, i) => i).reduce((s, i) => read(s, rowOf(i), i), fresh));

  return (
    <div className="box">
      <div className="box-label">Try it: click any cell to read it</div>
      <div style={{ display: "grid", gridTemplateColumns: "auto repeat(8, minmax(0, 1fr))", gap: 4, alignItems: "center" }}>
        {[0, 1, 2, 3].map((r) => [
          <span key={`l${r}`} className="dim">row {r}</span>,
          ...Array.from({ length: 8 }, (_, c) => (
            <button key={`${r}-${c}`} aria-label={`Read row ${r}, column ${c}`} className={m.open === r ? "btn good" : "btn"}
              style={{ padding: "6px 0", background: m.open === r && m.col === c ? "var(--accent)" : undefined, color: m.open === r && m.col === c ? "var(--on-accent)" : undefined }}
              onClick={() => setM(read(m, r, c))}>{c}</button>
          )),
        ])}
      </div>
      <p className="after center-text" aria-live="polite">
        In the row buffer: <b>{m.open === null ? "nothing" : `row ${m.open}`}</b>. {m.last}<br />
        Reads: <b>{m.reads}</b>. Total: <b>{m.total} ns</b>.
      </p>
      <div className="row center">
        <button className="btn primary" onClick={() => run(() => 0)}>8 reads, one row</button>
        <button className="btn primary" onClick={() => run((i) => i % 4)}>8 reads, jumping rows</button>
        <button className="btn" onClick={() => setM(fresh)}>Reset</button>
      </div>
    </div>
  );
}

/* Picojoules, from Horowitz, ISSCC 2014, 45 nm. Memory figures are per 64 bits. */
const KINDS = [
  { name: "32-bit float", bits: 32, math: 3.7 + 0.9 },
  { name: "8-bit integer", bits: 8, math: 0.2 + 0.1 },
];
const PLACES = [
  { name: "DRAM (low estimate)", per64: 1300 },
  { name: "1 MB cache on the chip", per64: 100 },
];
const nj = (pj: number) => (pj / 1000).toLocaleString("en-US", { maximumFractionDigits: pj < 10000 ? 1 : 0 });

export function EnergyBill() {
  const [k, setK] = useState(0);
  const [p, setP] = useState(0);
  const math = 7840 * KINDS[k].math;
  const fetch = 7840 * (PLACES[p].per64 * KINDS[k].bits) / 64;

  return (
    <div className="box">
      <div className="box-label">Energy bill for one picture: 7,840 weights</div>
      <div className="row">
        {KINDS.map((x, i) => <button key={x.name} className={i === k ? "btn good" : "btn"} aria-pressed={i === k} onClick={() => setK(i)}>{x.name}</button>)}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        {PLACES.map((x, i) => <button key={x.name} className={i === p ? "btn good" : "btn"} aria-pressed={i === p} onClick={() => setP(i)}>{x.name}</button>)}
      </div>
      <div aria-live="polite">
        {([["fetching weights", fetch], ["arithmetic", math]] as const).map(([name, v]) => (
          <div key={name} style={{ marginTop: 12 }}>
            {name}: <b>{nj(v)} nJ</b>
            <div style={{ height: 14, borderRadius: 4, background: "var(--accent)", width: `${(v / Math.max(fetch, math)) * 100}%`, minWidth: 2 }} />
          </div>
        ))}
        <p className="after center-text">Fetching costs <b>{Math.round(fetch / math)}</b> times the arithmetic.</p>
      </div>
      <p className="dim">Simplified: only weight fetches and the multiply-adds are counted, and every bit fetched gets used. An 8-bit weight is multiplied as 8 bits and added into a 32-bit total.</p>
    </div>
  );
}
