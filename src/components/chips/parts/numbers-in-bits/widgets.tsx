"use client";

import { useState } from "react";

function Switches({ signed }: { signed: boolean }) {
  const [bits, setBits] = useState([0, 0, 0, 0, 0, 0, 0, 0]);
  const worth = [signed ? -128 : 128, 64, 32, 16, 8, 4, 2, 1];
  const value = bits.reduce((n, b, i) => n + b * worth[i], 0);
  const used = worth.filter((_, i) => bits[i]);
  return (
    <>
      <div className="row center" style={{ gap: 4, flexWrap: "nowrap", overflowX: "auto" }}>
        {bits.map((b, i) => (
          <span className="bit-wrap" key={i}>
            <span>{worth[i]}</span>
            <button className={b ? "bit on" : "bit"} style={{ width: 36 }} aria-label={`Switch worth ${worth[i]} is ${b}. Flip it.`}
              onClick={() => setBits(bits.map((v, j) => (j === i ? 1 - v : v)))}>{b}</button>
          </span>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">
        {used.length ? used.join(" + ").replace("+ -", "- ") : "nothing is on"} = <b>{value}</b>
      </p>
      <div className="row center">
        <button className="btn" onClick={() => setBits([0, 0, 0, 0, 0, 0, 0, 0])}>All off</button>
        <button className="btn" onClick={() => setBits([1, 1, 1, 1, 1, 1, 1, 1])}>All on</button>
      </div>
    </>
  );
}

export function SwitchBoard() {
  return (
    <div className="box">
      <div className="box-label">Try it: can you make 73?</div>
      <Switches signed={false} />
    </div>
  );
}

export function SignedSwitches() {
  return (
    <div className="box">
      <div className="box-label">Now the left switch counts as -128. Can you make -5?</div>
      <Switches signed />
    </div>
  );
}

export function AddInt8() {
  const [a, setA] = useState(100);
  const [b, setB] = useState(20);
  const real = a + b;
  const kept = ((((real + 128) % 256) + 256) % 256) - 128;
  return (
    <div className="box">
      <div className="box-label">Add two int8 numbers</div>
      {([["a", a, setA], ["b", b, setB]] as const).map(([name, val, set]) => (
        <label key={name} className="row">
          <span style={{ width: 70 }}>{name} = {val}</span>
          <input type="range" min={-128} max={127} value={val} onChange={(e) => set(Number(e.target.value))} style={{ flex: 1 }} />
        </label>
      ))}
      <p className="after center-text" aria-live="polite">
        True answer: {real}. The 8 bits hold <code>{(kept & 255).toString(2).padStart(8, "0")}</code>, which reads as <b>{kept}</b>.
      </p>
      <p className="center-text" style={{ color: kept === real ? "var(--accent)" : "var(--bad)" }}>
        {kept === real ? "It fits." : "Overflow: the answer went off one end and came back at the other."}
      </p>
    </div>
  );
}
