"use client";

import { useState } from "react";
import { WEIGHTS, PICTURES, BY_BITS, PRUNED } from "./data";

const ROWS = WEIGHTS.map((r) => r.map((w) => w / 10000));
const SIZES = ROWS.flat().map(Math.abs).sort((a, b) => a - b);
const largest = (r: number[]) => r.reduce((m, w) => Math.max(m, Math.abs(w)), 0);

/* The digit whose weights give picture d the highest score. */
function named(rows: number[][], d: number) {
  const scores = rows.map((r) => r.reduce((s, w, i) => s + w * PICTURES[d][i], 0));
  return scores.indexOf(Math.max(...scores));
}

function Grid({ values, label, ink }: { values: number[]; label: string; ink?: boolean }) {
  const top = ink ? 255 : largest(values) || 1;
  return (
    <figure style={{ margin: 0, textAlign: "center" }}>
      <svg viewBox="0 0 28 28" style={{ width: 150, height: 150, background: "var(--bg)" }} role="img" aria-label={label}>
        {values.map((v, i) => v !== 0 && (
          <rect key={i} x={i % 28} y={Math.floor(i / 28)} width={0.96} height={0.96}
            style={{ fill: ink ? "var(--text)" : v > 0 ? "var(--accent)" : "var(--bad)", opacity: Math.abs(v) / top }} />
        ))}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function Pick({ d, set }: { d: number; set: (n: number) => void }) {
  return (
    <label className="num">
      digit <select value={d} onChange={(e) => set(Number(e.target.value))}>
        {ROWS.map((_, i) => <option key={i} value={i}>{i}</option>)}
      </select>
    </label>
  );
}

export function RoughWeights() {
  const [bits, setBits] = useState(8);
  const [d, setD] = useState(3);
  const top = 2 ** (bits - 1) - 1;
  const rough = ROWS.map((r) => {
    const step = largest(r) / top;
    return r.map((w) => Math.round(w / step) * step);
  });
  const got = named(rough, d);
  return (
    <div className="box">
      <div className="box-label">Try it: how rough can the weights get?</div>
      <div className="row center">
        <label className="num">bits per weight: <b>{bits}</b>{" "}
          <input type="range" min={2} max={8} value={bits} onChange={(e) => setBits(Number(e.target.value))} />
        </label>
        <Pick d={d} set={setD} />
      </div>
      <div className="row center" style={{ gap: 20, marginTop: 12 }}>
        <Grid values={PICTURES[d]} ink label={`a test picture of ${d}`} />
        <Grid values={rough[d]} label={`weights for ${d}`} />
      </div>
      <p className="after center-text" aria-live="polite">
        Each weight is one of <b>{2 * top + 1}</b> values. This picture is read as <b>{got}</b>{got === d ? "." : ", which is wrong."}<br />
        Out of 1,000 test pictures, <b>{BY_BITS[bits]}</b> are read correctly. The 7,840 weights take {(980 * bits).toLocaleString("en-US")} bytes.
      </p>
      <p className="dim center-text">Green weights add to the score, red ones take away. Stronger colour means a bigger weight.</p>
    </div>
  );
}

export function PruneToy() {
  const [k, setK] = useState(0);
  const [d, setD] = useState(3);
  const [percent, before, after] = PRUNED[k];
  const cut = percent ? SIZES[Math.floor((percent / 100) * SIZES.length)] : 0;
  const rows = ROWS.map((r) => r.map((w) => (Math.abs(w) >= cut ? w : 0)));
  const kept = rows.flat().filter((w) => w !== 0).length;
  const n = (v: number) => v.toLocaleString("en-US");
  return (
    <div className="box">
      <div className="box-label">Try it: cut the smallest weights</div>
      <div className="row center">
        <span>set to zero:</span>
        {PRUNED.map(([p], i) => (
          <button key={p} className={i === k ? "btn primary" : "btn"} onClick={() => setK(i)}>{p}%</button>
        ))}
        <Pick d={d} set={setD} />
      </div>
      <div className="row center" style={{ marginTop: 12 }}>
        <Grid values={rows[d]} label={`weights for ${d}, just after cutting`} />
      </div>
      <p className="after center-text" aria-live="polite">
        {n(kept)} of 7,840 weights are left.<br />
        Read correctly, out of 1,000: <b>{before}</b> just after cutting, <b>{after}</b> {percent ? "after more training." : "with nothing cut."}
      </p>
    </div>
  );
}
