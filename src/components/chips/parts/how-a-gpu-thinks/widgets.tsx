"use client";

import { useState } from "react";

const WAIT = 10;

export function PotTimeline() {
  const [n, setN] = useState(1);
  const total = Math.max(n + WAIT + 1, 2 * n);
  const firstServe = Math.max(n, WAIT + 1);
  const busy = Math.round((200 * n) / total);
  return (
    <div className="box">
      <div className="box-label">One cook, many pots</div>
      <label className="num">
        pots <input type="range" min={1} max={14} value={n} onChange={(e) => setN(Number(e.target.value))} /> <b>{n}</b>
      </label>
      <div className="fig-scroll">
        <div style={{ minWidth: 420, margin: "10px 0" }}>
          {Array.from({ length: n }, (_, p) => (
            <div key={p} style={{ display: "grid", gridTemplateColumns: `repeat(${total},minmax(0,1fr))`, gap: 2, marginBottom: 3 }}>
              {Array.from({ length: total }, (_, t) => {
                const hands = t === p || t === firstServe + p;
                const stove = t > p && t < firstServe + p;
                return <span key={t} style={{ height: 14, borderRadius: 3, background: hands ? "var(--accent)" : stove ? "var(--line)" : "transparent" }} />;
              })}
            </div>
          ))}
        </div>
      </div>
      <p aria-live="polite">
        Total time: <b>{total} minutes</b>. The cook&apos;s hands are busy for <b>{2 * n}</b> of them, or <b>{busy}%</b>.
      </p>
      <p className="dim">Each row is a pot and each square is a minute. Green is the cook working on it. Grey is the pot sitting there.</p>
    </div>
  );
}

const THEN = ["multiply", "add 10", "store"];
const ELSE = ["set to 0", "store"];

export function WarpBranch() {
  const [bright, setBright] = useState([true, true, true, true, true, true, true, true]);
  const yes = bright.filter(Boolean).length;
  const steps: { name: string; on: boolean[] }[] = [{ name: "is it bright?", on: bright.map(() => true) }];
  if (yes > 0) THEN.forEach((s) => steps.push({ name: `yes: ${s}`, on: bright }));
  if (yes < 8) ELSE.forEach((s) => steps.push({ name: `no: ${s}`, on: bright.map((b) => !b) }));
  const used = steps.reduce((sum, s) => sum + s.on.filter(Boolean).length, 0);
  const grid = { display: "grid", gridTemplateColumns: "110px repeat(8,minmax(0,1fr))", gap: 4, alignItems: "center", marginBottom: 4 } as const;
  return (
    <div className="box">
      <div className="box-label">Split a warp (8 threads here, to fit the screen)</div>
      <p>Click a thread to make its pixel bright or dark.</p>
      <div style={grid}>
        <span className="dim">pixel</span>
        {bright.map((b, i) => (
          <button key={i} className={b ? "btn good" : "btn"} style={{ padding: "6px 0" }} aria-label={`Thread ${i} has a ${b ? "bright" : "dark"} pixel. Change it.`} onClick={() => setBright(bright.map((x, j) => (j === i ? !x : x)))}>
            {b ? "B" : "d"}
          </button>
        ))}
      </div>
      {steps.map((s, k) => (
        <div key={k} style={grid}>
          <span className="dim">{s.name}</span>
          {s.on.map((o, i) => (
            <span key={i} style={{ height: 18, borderRadius: 4, border: "1px solid var(--line)", background: o ? "var(--accent)" : "transparent" }} />
          ))}
        </div>
      ))}
      <p aria-live="polite">
        Instructions sent: <b>{steps.length}</b>. Lane slots doing work: <b>{used}</b> of {steps.length * 8}.
      </p>
    </div>
  );
}
