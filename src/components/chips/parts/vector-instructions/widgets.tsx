"use client";

import { useState } from "react";

const A = [3, 1, 4, 1, 5, 9, 2, 6];
const B = [2, 7, 1, 8, 2, 8, 1, 8];

function Row({ lanes, name }: { lanes: number; name: string }) {
  const [given, setGiven] = useState(0);
  const done = Math.min(8, given * lanes);
  return (
    <div style={{ marginTop: 14 }}>
      <p><b>{name}</b></p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(8,minmax(0,1fr))", gap: 4, textAlign: "center", fontFamily: "ui-monospace,Menlo,monospace" }}>
        {A.map((a, i) => (
          <div key={i} style={{ border: `1px solid var(${i < done ? "--accent" : "--line"})`, borderRadius: 8, padding: "4px 0" }}>
            <div>{a}</div>
            <div>+{B[i]}</div>
            <div style={{ borderTop: "1px solid var(--line)", color: "var(--accent)", fontWeight: 700 }}>{i < done ? a + B[i] : "?"}</div>
          </div>
        ))}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn primary" disabled={done === 8} onClick={() => setGiven(given + 1)}>Say &quot;add&quot;</button>
        <button className="btn" disabled={given === 0} onClick={() => setGiven(0)}>Reset</button>
        <span className="dim" aria-live="polite">said {given} time(s), {done} of 8 pairs done</span>
      </div>
    </div>
  );
}

export function VecRace() {
  return (
    <div className="box">
      <div className="box-label">Try both: eight additions</div>
      <Row lanes={1} name="One pair per instruction" />
      <Row lanes={4} name="Four pairs per instruction" />
    </div>
  );
}

export function LaneCounter() {
  const [lanes, setLanes] = useState(4);
  const [n, setN] = useState(784);
  const trips = Math.floor(n / lanes);
  const left = n % lanes;
  const vec = lanes === 1 ? n * 8 : trips * 8;
  return (
    <div className="box">
      <div className="box-label">Count the loop</div>
      <div className="row">
        <label className="num">
          pixels <select value={n} onChange={(e) => setN(Number(e.target.value))}>
            {[784, 786, 799, 10].map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
        <label className="num">
          lanes <select value={lanes} onChange={(e) => setLanes(Number(e.target.value))}>
            {[1, 4, 8, 16].map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
      </div>
      <p aria-live="polite">
        Trips round the main loop: <b>{trips}</b>. Instructions in those trips: <b>{vec.toLocaleString("en-US")}</b>.
        Pixels left over: <b>{left}</b>{left > 0 ? `, which cost ${left * 8} more instructions one at a time.` : "."}
      </p>
      <p className="dim">Counts 8 instructions per trip. The few needed to set up the loop and add the lanes together at the end are left out.</p>
    </div>
  );
}
