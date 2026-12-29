"use client";

import { useState } from "react";
import { Box, Fig, T } from "@/components/chips/diagrams";

/* ---- A five-instruction program, one instruction per press ---- */
type M = { x: number[]; mem: number };
const PROGRAM: { text: string; hex: string; run: (m: M) => M; did: string }[] = [
  { text: "addi x1, x0, 5", hex: "00500093", run: ({ x, mem }) => ({ x: [5, x[1], x[2], x[3]], mem }), did: "x1 got 0 + 5." },
  { text: "addi x2, x0, 8", hex: "00800113", run: ({ x, mem }) => ({ x: [x[0], 8, x[2], x[3]], mem }), did: "x2 got 0 + 8." },
  { text: "add x3, x1, x2", hex: "002081b3", run: ({ x, mem }) => ({ x: [x[0], x[1], x[0] + x[1], x[3]], mem }), did: "x3 got x1 + x2." },
  { text: "sw x3, 0(x0)", hex: "00302023", run: ({ x }) => ({ x, mem: x[2] }), did: "x3 was copied out to memory at address 0." },
  { text: "lw x4, 0(x0)", hex: "00002203", run: ({ x, mem }) => ({ x: [x[0], x[1], x[2], mem], mem }), did: "Memory at address 0 was copied into x4." },
];

export function RunProgram() {
  const [n, setN] = useState(0);
  let m: M = { x: [0, 0, 0, 0], mem: 0 };
  for (let i = 0; i < n; i++) m = PROGRAM[i].run(m);
  return (
    <div className="box">
      <div className="box-label">Watch the job: five numbers being obeyed</div>
      <div style={{ overflowX: "auto", margin: "10px 0" }}>
        {PROGRAM.map((p, i) => (
          <div key={p.hex} style={{ display: "flex", gap: 12, padding: "3px 8px", borderRadius: 6, border: `2px solid ${i === n ? "var(--accent)" : "transparent"}`, fontFamily: "ui-monospace,Menlo,monospace", fontSize: 14, whiteSpace: "nowrap" }}>
            <span className="dim" style={{ width: 22 }}>{i * 4}</span>
            <b>{p.hex}</b>
            <span className="dim">{p.text}</span>
          </div>
        ))}
      </div>
      <p className="center-text">
        x1 = <b>{m.x[0]}</b> · x2 = <b>{m.x[1]}</b> · x3 = <b>{m.x[2]}</b> · x4 = <b>{m.x[3]}</b> · memory[0] = <b>{m.mem}</b>
      </p>
      <p className="dim center-text" aria-live="polite">{n === 0 ? "Everything starts at 0 here. The box marks the next instruction." : PROGRAM[n - 1].did}</p>
      <div className="row center">
        <button className="btn primary" disabled={n === PROGRAM.length} onClick={() => setN(n + 1)}>Obey next instruction</button>
        <button className="btn" onClick={() => setN(0)}>Reset</button>
      </div>
    </div>
  );
}

/* ---- The whole datapath, with the path of one instruction lit ---- */
const WIRES: Record<string, string> = {
  pcOut: "M105 200 H130",
  pc4in: "M118 200 V60 H140",
  pc4out: "M200 60 H215 V22 H8 V185 H20",
  brPc: "M118 110 H450",
  brImm: "M430 240 V135 H450",
  brOut: "M520 118 H535 V8 H2 V215 H20",
  next: "M34 200 H45",
  rs1: "M230 200 H250 V175 H290",
  rs2: "M250 200 V215 H290",
  rd: "M250 215 V230 H290",
  immIn: "M250 230 V320 H290",
  read1: "M400 175 H490",
  read2: "M400 215 H450",
  store: "M420 215 V270 H610",
  imm: "M400 320 H430 V240 H450",
  b: "M470 225 H490",
  addr: "M570 200 H610",
  skip: "M590 200 V150 H715 V195 H730",
  load: "M700 235 H730",
  back: "M750 215 H765 V360 H270 V245 H290",
  zero: "M545 165 V140 H560",
};
const BASE = ["pcOut", "pc4in", "pc4out", "next", "rs1"];
const KINDS = [
  { name: "add", ex: "add x12, x12, x5", on: ["rs2", "rd", "read1", "read2", "b", "skip", "back"], parts: ["ALU"], sig: ["1", "0", "add", "0", "0", "0"], ps: 500, note: "Two registers go in, and the answer loops back to a register." },
  { name: "addi", ex: "addi x10, x10, 4", on: ["rd", "immIn", "read1", "imm", "b", "skip", "back"], parts: ["ALU", "imm"], sig: ["1", "1", "add", "0", "0", "0"], ps: 500, note: "The ALU's second input now comes out of the instruction itself." },
  { name: "lw", ex: "lw x5, 0(x10)", on: ["rd", "immIn", "read1", "imm", "b", "addr", "load", "back"], parts: ["ALU", "imm", "dmem"], sig: ["1", "1", "add", "0", "1", "0"], ps: 700, note: "The ALU works out an address, and the value found there goes to a register." },
  { name: "sw", ex: "sw x12, 0(x14)", on: ["rs2", "immIn", "read1", "read2", "store", "imm", "b", "addr"], parts: ["ALU", "imm", "dmem"], sig: ["0", "1", "add", "1", "any", "0"], ps: 650, note: "A register's value goes to memory. Nothing comes back to the registers." },
  { name: "beq", ex: "beq x13, x0, done (equal)", on: ["rs2", "immIn", "read1", "read2", "b", "zero", "brPc", "brImm", "brOut"], parts: ["ALU", "imm", "br"], sig: ["0", "0", "sub", "0", "any", "1"], ps: 450, note: "The ALU subtracts. The result is zero, so the PC takes the branch adder's answer." },
];
const SIGNALS = ["reg_write", "use_imm", "alu_op", "mem_write", "from_mem", "branch"];

export function DatapathExplorer() {
  const [k, setK] = useState(0);
  const kind = KINDS[k];
  const hot = new Set([...BASE, ...kind.on]);
  if (kind.name === "beq") { hot.delete("pc4out"); hot.delete("pc4in"); }
  const used = (p: string) => (kind.parts.includes(p) ? 1 : 0.35);
  return (
    <div className="box">
      <div className="box-label">The whole CPU: pick an instruction</div>
      <div className="row center">
        {KINDS.map((o, i) => (
          <button key={o.name} className={i === k ? "btn primary" : "btn"} aria-pressed={i === k} onClick={() => setK(i)}>{o.name}</button>
        ))}
      </div>
      <Fig w={770} h={370} label={`The single-cycle datapath with the path used by ${kind.ex} highlighted. ${kind.note}`} caption={`${kind.ex}. ${kind.note}`}>
        {Object.entries(WIRES).sort(([a], [b]) => Number(hot.has(a)) - Number(hot.has(b))).map(([id, d]) => (
          <path key={id} d={d} className={hot.has(id) ? "d-wire hot" : "d-wire"} opacity={hot.has(id) ? 1 : 0.3} />
        ))}
        <path className="d-box" d="M20 170 L34 180 V220 L20 230 Z" />
        <Box x={45} y={170} w={60} h={60} title="PC" />
        <Box x={130} y={160} w={100} h={80} title="instr." sub="memory" />
        <g opacity={kind.name === "beq" ? 0.35 : 1}><Box x={140} y={40} w={60} h={40} title="+ 4" /></g>
        <g opacity={used("br")}><Box x={450} y={93} w={70} h={50} title="add" sub="branch" /></g>
        <Box x={290} y={155} w={110} h={105} title="registers" />
        <g opacity={used("imm")}><Box x={290} y={300} w={110} h={40} title="immediate" /></g>
        <path className="d-box" d="M450 200 L470 212 V238 L450 250 Z" />
        <g opacity={used("ALU")}><Box x={490} y={165} w={80} h={90} title="ALU" /></g>
        <g opacity={used("dmem")}><Box x={610} y={170} w={90} h={115} title="data" sub="memory" /></g>
        <path className="d-box" d="M730 180 L750 192 V238 L730 250 Z" />
        <T x={565} y={144} c="d-note">zero?</T>
        <T x={505} y={354} c="d-note">result, back to the registers</T>
      </Fig>
      <div className="row center" style={{ fontFamily: "ui-monospace,Menlo,monospace", fontSize: 13 }}>
        {SIGNALS.map((s, i) => (
          <span key={s} style={{ border: "1px solid var(--line)", borderRadius: 6, padding: "2px 8px" }}>{s} <b>{kind.sig[i]}</b></span>
        ))}
      </div>
      <p className="dim center-text">Time this instruction needs, with made-up delays: {kind.ps} ps.</p>
    </div>
  );
}
