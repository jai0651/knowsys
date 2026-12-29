"use client";

import { useState } from "react";
import { Fig, Wire, T } from "@/components/chips/diagrams";

/* 8 positions; only the first 4 belong to the picture. All numbers are made up. */
const MEM = [3, 0, 2, 5, 7, 6, 1, 4];

type Regs = { i: number; total: number };
const LEFTOVER: Regs = { i: 2, total: 23 };

const step = (r: Regs, clear: boolean, add: boolean): Regs =>
  clear ? { i: 0, total: 0 } : add ? { i: (r.i + 1) % 8, total: r.total + MEM[r.i] } : r;

function Memory({ i }: { i: number }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(8,minmax(0,1fr))", gap: 4, textAlign: "center", margin: "10px 0" }}>
      {MEM.map((v, k) => (
        <div key={k} style={{ border: `2px ${k < 4 ? "solid" : "dashed"} ${k === i ? "var(--accent)" : "var(--line)"}`, borderRadius: 8, padding: "4px 0" }}>
          <div className="dim" style={{ fontSize: 11 }}>{k}</div>
          <b style={{ opacity: k < 4 ? 1 : 0.5 }}>{v}</b>
        </div>
      ))}
    </div>
  );
}

export function YouAreTheBoss() {
  const [r, setR] = useState<Regs>(LEFTOVER);
  const [ticks, setTicks] = useState(0);
  const [cleared, setCleared] = useState(false);
  const [over, setOver] = useState(false);

  function tick(clear: boolean, add: boolean) {
    if (clear) { setCleared(true); setOver(false); }
    else if (add && cleared && r.i >= 4) setOver(true);
    setR(step(r, clear, add));
    setTicks(ticks + 1);
  }

  const note =
    !cleared ? (ticks && r.total !== LEFTOVER.total ? "The total still holds leftovers from the last picture, so this can't come out right." : "The total and the position hold leftovers from the last picture.")
    : over ? "You added a number that isn't part of the picture. Clear and try again."
    : r.i === 4 ? "That's all four. The total is 10, and the right move now is to stop adding."
    : "Keep going.";

  return (
    <div className="box">
      <div className="box-label">You are in charge: add up the first four numbers</div>
      <Memory i={r.i} />
      <p className="center-text">position <b>{r.i}</b> · total <b>{r.total}</b> · ticks used {ticks}</p>
      <div className="row center">
        <button className="btn" onClick={() => tick(true, false)}>Tick with clear</button>
        <button className="btn primary" onClick={() => tick(false, true)}>Tick with add</button>
        <button className="btn" onClick={() => tick(false, false)}>Tick with neither</button>
        <button className="btn" onClick={() => { setR(LEFTOVER); setTicks(0); setCleared(false); setOver(false); }}>Start over</button>
      </div>
      <p className="after center-text" aria-live="polite">{note}</p>
    </div>
  );
}

const NAMES = ["IDLE", "CLEAR", "ADD", "DONE"] as const;
const OUTS = ["all off", "clear = 1", "add = 1", "done = 1"];

export function StateDiagram({ on }: { on?: number }) {
  const x = [10, 180, 350, 520];
  const head = (px: number, py: number, dir: "r" | "d" | "u") => {
    const p = dir === "r" ? `${px},${py} ${px - 9},${py - 5} ${px - 9},${py + 5}` : dir === "d" ? `${px},${py} ${px - 5},${py - 9} ${px + 5},${py - 9}` : `${px},${py} ${px - 5},${py + 9} ${px + 5},${py + 9}`;
    return <polygon className="d-dot" points={p} />;
  };
  return (
    <Fig w={640} h={195} label={`Four states: IDLE goes to CLEAR on start, CLEAR goes to ADD, ADD goes to DONE on last, DONE goes back to CLEAR on start.${on === undefined ? "" : ` Current state: ${NAMES[on]}.`}`}
      caption="Each box is a state and shows which wire it turns on. Each arrow says what has to be true to follow it.">
      {NAMES.map((n, k) => (
        <g key={n}>
          <rect className="d-box" x={x[k]} y={60} width={110} height={60} rx={28} style={on === k ? { stroke: "var(--accent)", strokeWidth: 4 } : undefined} />
          <T x={x[k] + 55} y={87} anchor="middle" c="d-title">{n}</T>
          <T x={x[k] + 55} y={105} anchor="middle" c="d-note">{OUTS[k]}</T>
        </g>
      ))}
      {[0, 2, 3].map((k) => (
        <g key={k}>
          <Wire d={`M${x[k] + 35} 60 C${x[k] + 15} 20, ${x[k] + 95} 20, ${x[k] + 75} 60`} />
          {head(x[k] + 75, 60, "d")}
          <T x={x[k] + 55} y={20} anchor="middle" c="d-note">{k === 2 ? "not last" : "no start"}</T>
        </g>
      ))}
      {["start", "always", "last"].map((t, k) => (
        <g key={t}>
          <Wire d={`M${x[k] + 110} 90 H${x[k + 1] - 2}`} />
          {head(x[k + 1], 90, "r")}
          <T x={x[k] + 140} y={82} anchor="middle" c="d-note">{t}</T>
        </g>
      ))}
      <Wire d="M575 120 V165 H235 V124" />
      {head(235, 120, "u")}
      <T x={405} y={184} anchor="middle" c="d-note">start</T>
    </Fig>
  );
}

type Machine = Regs & { state: number; ticks: number };
const POWER_ON: Machine = { ...LEFTOVER, state: 0, ticks: 0 };

function advance(m: Machine, start: boolean, lastAt: number): Machine {
  const last = m.i === lastAt;
  const state = [start ? 1 : 0, 2, last ? 3 : 2, start ? 1 : 3][m.state];
  return { ...step(m, m.state === 1, m.state === 2), state, ticks: m.ticks + 1 };
}

export function FsmStepper() {
  const [lastAt, setLastAt] = useState(3);
  const [m, setM] = useState<Machine>(POWER_ON);
  const flag = (name: string, v: boolean) => <span className={v ? "carry on" : "carry"}>{name} {v ? 1 : 0}</span>;
  return (
    <div className="box">
      <div className="box-label">Run the controller</div>
      <label className="num">
        last is 1 when position = <select value={lastAt} onChange={(e) => { setLastAt(Number(e.target.value)); setM(POWER_ON); }}>
          <option value={3}>3</option>
          <option value={4}>4</option>
        </select>
      </label>
      <StateDiagram on={m.state} />
      <Memory i={m.i} />
      <p className="center-text">ticks {m.ticks} · position <b>{m.i}</b> · total <b>{m.total}</b></p>
      <div className="row center">{flag("clear", m.state === 1)} {flag("add", m.state === 2)} {flag("last", m.i === lastAt)} {flag("done", m.state === 3)}</div>
      <div className="row center" style={{ marginTop: 12 }}>
        <button className="btn" onClick={() => setM(advance(m, true, lastAt))}>Tick with start pressed</button>
        <button className="btn primary" onClick={() => setM(advance(m, false, lastAt))}>Tick</button>
        <button className="btn" onClick={() => setM(POWER_ON)}>Reset</button>
      </div>
    </div>
  );
}
