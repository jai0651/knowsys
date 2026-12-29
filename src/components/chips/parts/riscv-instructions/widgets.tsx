"use client";

import { useState } from "react";

const LISTS = [
  { name: "List A", orders: [["put 6 in box 1", 0, 6], ["put 7 in box 2", 1, 7], ["box 3 = box 1 + box 2", 2, 13]] },
  { name: "List B", orders: [["put 6 in box 1", 0, 6], ["put 7 in box 2", 1, 7], ["box 3 = box 1 × box 2", 2, 42]] },
  { name: "List C", orders: [["put 6 in box 1", 0, 6], ["box 2 = box 1 + box 1", 1, 12], ["box 3 = box 2 + box 2", 2, 24]] },
] as const;

export function SameMachine() {
  const [list, setList] = useState(0);
  const [done, setDone] = useState(0);
  const orders = LISTS[list].orders;
  const boxes: (number | null)[] = [null, null, null];
  orders.slice(0, done).forEach(([, box, value]) => { boxes[box] = value; });

  return (
    <div className="box">
      <div className="box-label">Try it: one machine, three lists of orders</div>
      <div className="row center">
        {LISTS.map((l, i) => (
          <button key={l.name} className={i === list ? "btn good" : "btn"} aria-pressed={i === list} onClick={() => { setList(i); setDone(0); }}>{l.name}</button>
        ))}
      </div>
      <ol>
        {orders.map(([text], i) => (
          <li key={i} style={{ fontWeight: i === done ? 700 : 400, color: i < done ? "var(--dim)" : undefined }}>{text}{i === done ? "  ← next" : ""}</li>
        ))}
      </ol>
      <div className="row center" aria-live="polite">
        {boxes.map((v, i) => (
          <span key={i} className="bit-wrap">
            <span>box {i + 1}</span>
            <span className={v === null ? "bit out" : "bit on out"}>{v ?? ""}</span>
          </span>
        ))}
      </div>
      <div className="row center" style={{ marginTop: 12 }}>
        <button className="btn primary" disabled={done === orders.length} onClick={() => setDone(done + 1)}>Obey the next order</button>
        <button className="btn" onClick={() => setDone(0)}>Reset</button>
      </div>
    </div>
  );
}

const CODE = [
  "      addi x12, x0, 0",
  "      addi x13, x0, 4",
  "loop: beq  x13, x0, done",
  "      lw   x5, 0(x10)",
  "      lw   x6, 0(x11)",
  "      mul  x7, x5, x6",
  "      add  x12, x12, x7",
  "      addi x10, x10, 4",
  "      addi x11, x11, 4",
  "      addi x13, x13, -1",
  "      beq  x0, x0, loop",
  "done: sw   x12, 0(x14)",
];
const PIXELS = [3, 0, 2, 5];
const WEIGHTS = [2, 4, 1, 3];

type Machine = { line: number; r: Record<number, number>; score: number | null; count: number; said: string };
const start = (): Machine => ({ line: 0, r: { 5: 0, 6: 0, 7: 0, 10: 0, 11: 100, 12: 0, 13: 0, 14: 200 }, score: null, count: 0, said: "Nothing has run yet." });

function step(m: Machine): Machine {
  const r = { ...m.r };
  let next = m.line + 1;
  let score = m.score;
  let said = "";
  switch (m.line) {
    case 0: r[12] = 0; said = "The total starts at 0."; break;
    case 1: r[13] = 4; said = "There are 4 pairs to do."; break;
    case 2:
      if (r[13] === 0) { next = 11; said = "x13 is 0, so we jump to done."; }
      else said = `x13 is ${r[13]}, not 0, so we carry on to the next line.`;
      break;
    case 3: r[5] = PIXELS[r[10] / 4]; said = `Fetched pixel ${r[5]} from address ${r[10]}.`; break;
    case 4: r[6] = WEIGHTS[(r[11] - 100) / 4]; said = `Fetched weight ${r[6]} from address ${r[11]}.`; break;
    case 5: r[7] = r[5] * r[6]; said = `${r[5]} × ${r[6]} = ${r[7]}.`; break;
    case 6: r[12] += r[7]; said = `The total is now ${r[12]}.`; break;
    case 7: r[10] += 4; said = `The pixel address moves on to ${r[10]}.`; break;
    case 8: r[11] += 4; said = `The weight address moves on to ${r[11]}.`; break;
    case 9: r[13] -= 1; said = `${r[13]} pairs left.`; break;
    case 10: next = 2; said = "x0 equals x0, so we always jump back to loop."; break;
    default: score = r[12]; said = `Stored ${r[12]} at address ${r[14]}. The program is finished.`;
  }
  return { line: next, r, score, count: m.count + 1, said };
}

export function LoopStepper() {
  const [m, setM] = useState(start);
  const finished = m.line >= CODE.length;
  const pass = () => {
    let x = step(m);
    while (x.line < CODE.length && x.line !== 2) x = step(x);
    setM(x);
  };
  const names: [number, string][] = [[10, "pixel address"], [11, "weight address"], [13, "pairs left"], [5, "pixel"], [6, "weight"], [7, "product"], [12, "total"]];

  return (
    <div className="box">
      <div className="box-label">Run the loop on a tiny picture of 4 dots</div>
      <p className="dim">Pixels at addresses 0, 4, 8, 12: {PIXELS.join(", ")}. Weights at addresses 100, 104, 108, 112: {WEIGHTS.join(", ")}. All made up.</p>
      <pre style={{ fontSize: 14, lineHeight: 1.6 }}>
        {CODE.map((c, i) => (
          <div key={i} style={i === m.line ? { background: "var(--accent)", color: "var(--on-accent)" } : undefined}>{c}</div>
        ))}
      </pre>
      <table>
        <tbody>
          {names.map(([n, what]) => <tr key={n}><td><code>x{n}</code></td><td>{what}</td><td><b>{m.r[n]}</b></td></tr>)}
          <tr><td>memory 200</td><td>score</td><td><b>{m.score ?? "empty"}</b></td></tr>
        </tbody>
      </table>
      <p className="after center-text" aria-live="polite">Instructions run: <b>{m.count}</b>. {m.said}</p>
      <div className="row center">
        <button className="btn primary" disabled={finished} onClick={() => setM(step(m))}>Run one instruction</button>
        <button className="btn" disabled={finished} onClick={pass}>Run to the top of the loop</button>
        <button className="btn" onClick={() => setM(start())}>Reset</button>
      </div>
    </div>
  );
}

const bin = (n: number, w: number) => (n & ((1 << w) - 1)).toString(2).padStart(w, "0");
type Op = "add" | "mul" | "addi" | "lw";

export function FieldExplorer() {
  const [op, setOp] = useState<Op>("add");
  const [rd, setRd] = useState(5);
  const [rs1, setRs1] = useState(6);
  const [rs2, setRs2] = useState(7);
  const [imm, setImm] = useState(4);
  const three = op === "add" || op === "mul";
  const opcode = three ? "0110011" : op === "addi" ? "0010011" : "0000011";
  const funct3 = op === "lw" ? "010" : "000";
  const parts: [string, string, boolean?][] = [
    ...(three
      ? ([["funct7", op === "mul" ? "0000001" : "0000000"], ["rs2", bin(rs2, 5), true], ["rs1", bin(rs1, 5), true]] as [string, string, boolean?][])
      : ([["immediate", bin(imm, 12), true], ["rs1", bin(rs1, 5), true]] as [string, string, boolean?][])),
    ["funct3", funct3], ["rd", bin(rd, 5), true], ["opcode", opcode],
  ];
  const value = parseInt(parts.map((p) => p[1]).join(""), 2);
  const text = three ? `${op} x${rd}, x${rs1}, x${rs2}` : op === "addi" ? `addi x${rd}, x${rs1}, ${imm}` : `lw x${rd}, ${imm}(x${rs1})`;
  const regs = (label: string, v: number, set: (n: number) => void) => (
    <label className="num">
      {label} = <select value={v} onChange={(e) => set(Number(e.target.value))}>
        {Array.from({ length: 32 }, (_, n) => <option key={n} value={n}>x{n}</option>)}
      </select>
    </label>
  );

  return (
    <div className="box">
      <div className="box-label">Try it: build an instruction and see its number</div>
      <div className="row">
        <label className="num">
          operation = <select value={op} onChange={(e) => setOp(e.target.value as Op)}>
            {["add", "mul", "addi", "lw"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        {regs("rd", rd, setRd)}
        {regs("rs1", rs1, setRs1)}
        {three ? regs("rs2", rs2, setRs2) : (
          <label className="num">
            immediate = <select value={imm} onChange={(e) => setImm(Number(e.target.value))}>
              {[-2048, -4, -1, 0, 1, 4, 100, 784, 2047].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
      </div>
      <p className="center-text"><code>{text}</code></p>
      <div className="row center" style={{ gap: 4 }} aria-live="polite">
        {parts.map(([name, bits, changes]) => (
          <span key={name} className="bit-wrap">
            <span>{name}</span>
            <code style={changes ? { borderColor: "var(--accent)" } : undefined}>{bits}</code>
          </span>
        ))}
      </div>
      <p className="after center-text">As one ordinary number: <b>{value.toLocaleString("en-US")}</b></p>
    </div>
  );
}
