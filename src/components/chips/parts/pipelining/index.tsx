import { Box, Fig, T, Wire } from "@/components/chips/diagrams";

export { CarWash, StageBalancer } from "./widgets";

export function LongCycle() {
  const parts: [string, number, number][] = [["fetch", 0, 200], ["read regs", 200, 100], ["ALU", 300, 150], ["data memory", 450, 200], ["write", 650, 50]];
  const x = (ps: number) => 120 + ps * 0.7;
  return (
    <Fig w={640} h={245} label="One 700 picosecond cycle. Fetch is busy from 0 to 200, register read from 200 to 300, ALU from 300 to 450, data memory from 450 to 650, register write from 650 to 700." caption="One load instruction in one long cycle. Each row is a part of the CPU. The green bar is the only time that part is doing new work.">
      {parts.map(([name, start, len], i) => (
        <g key={name}>
          <T x={10} y={33 + i * 36}>{name}</T>
          <Wire d={`M${x(0)} ${28 + i * 36} H${x(700)}`} />
          <rect x={x(start)} y={16 + i * 36} width={len * 0.7} height={24} rx={5} fill="var(--accent)" />
          <text x={x(start) + len * 0.35} y={33 + i * 36} textAnchor="middle" fontSize={12} fill="var(--on-accent)">{len}</text>
        </g>
      ))}
      <T x={x(0)} y={215} anchor="middle" c="d-note">0</T>
      <T x={x(700)} y={215} anchor="middle" c="d-note">700 ps</T>
      <T x={x(350)} y={235} anchor="middle" c="d-note">time →</T>
    </Fig>
  );
}

export function FiveStages() {
  const stages = [["1. fetch", "200 ps"], ["2. decode", "100 ps"], ["3. execute", "150 ps"], ["4. memory", "200 ps"], ["5. write back", "50 ps"]];
  return (
    <Fig w={700} h={190} label="Five stages in a row with a pipeline register between each pair. The destination register number is passed from stage 2 through the pipeline registers to stage 5." caption="The tall green bars are pipeline registers. The green line is the number of the register to write, travelling along with its own instruction.">
      {stages.map(([name, time], i) => (
        <Box key={name} x={6 + i * 142} y={30} w={120} h={70} title={name} sub={time} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Wire d={`M${126 + i * 142} 65 H${132 + i * 142}`} />
          <rect x={132 + i * 142} y={20} width={10} height={130} rx={3} fill="var(--accent)" />
          <Wire d={`M${142 + i * 142} 65 H${148 + i * 142}`} />
        </g>
      ))}
      <Wire hot d="M208 100 V130 H634 V100" />
      <T x={492} y={122} anchor="middle" c="d-note">answer goes in x5</T>
      <T x={350} y={178} anchor="middle" c="d-note">all four pipeline registers share one clock</T>
    </Fig>
  );
}

export function PipeChart() {
  const code = ["lw   x5, 0(x10)", "lw   x6, 0(x11)", "addi x10, x10, 4", "addi x11, x11, 4", "addi x13, x13, -1"];
  const names = ["fetch", "decode", "exec", "mem", "write"];
  return (
    <Fig w={660} h={225} label="Five instructions, each starting one cycle after the one above. Each goes through fetch, decode, execute, memory and write back. All five finish within nine cycles. In cycle 5 every stage is busy." caption="Read a row to follow one instruction. Read a column to see what the whole CPU does in one cycle. Column 5 is full.">
      <rect x={140 + 4 * 57} y={24} width={55} height={188} rx={8} fill="none" stroke="var(--accent)" strokeWidth={2} />
      {Array.from({ length: 9 }, (_, c) => <T key={c} x={167 + c * 57} y={16} anchor="middle" c="d-note">{`cycle ${c + 1}`}</T>)}
      {code.map((line, r) => (
        <g key={line}>
          <text x={8} y={50 + r * 36} fontSize={13} fontFamily="ui-monospace,Menlo,monospace" fill="var(--text)" style={{ whiteSpace: "pre" }}>{line}</text>
          {names.map((n, s) => (
            <g key={n}>
              <rect className="d-box" x={142 + (r + s) * 57} y={31 + r * 36} width={51} height={28} rx={5} />
              <T x={167.5 + (r + s) * 57} y={50 + r * 36} anchor="middle" c="d-note">{n}</T>
            </g>
          ))}
        </g>
      ))}
    </Fig>
  );
}
