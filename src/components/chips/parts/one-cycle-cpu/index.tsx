import { Box, Dot, Fig, T, Wire } from "@/components/chips/diagrams";

export { RunProgram, DatapathExplorer } from "./widgets";

export function FetchDiagram() {
  return (
    <Fig w={520} h={200} label="The program counter feeds an address into instruction memory, which outputs the instruction. An adder adds 4 to the program counter and sends the result back into it." caption="Fetch. Follow the loop on top: every tick, the program counter takes its old value plus 4.">
      <Box x={70} y={110} w={80} h={60} title="PC" sub="register" />
      <Wire d="M150 140 H260" />
      <Dot x={190} y={140} />
      <T x={225} y={132} anchor="middle" c="d-note">address</T>
      <Box x={260} y={100} w={130} h={80} title="instruction" sub="memory" />
      <Wire d="M390 140 H450" />
      <T x={420} y={132} anchor="middle" c="d-note">32 bits</T>
      <Wire hot d="M190 140 V45 H260" />
      <Box x={260} y={25} w={80} h={40} title="+ 4" />
      <Wire hot d="M340 45 H370 V12 H30 V140 H70" />
    </Fig>
  );
}

export function FieldsDiagram() {
  const f: [string, string, number, string][] = [
    ["0000000", "funct7", 7, "31-25"],
    ["00111", "rs2 = x7", 5, "24-20"],
    ["00110", "rs1 = x6", 5, "19-15"],
    ["000", "funct3", 3, "14-12"],
    ["00101", "rd = x5", 5, "11-7"],
    ["0110011", "opcode", 7, "6-0"],
  ];
  const w = [130, 100, 100, 80, 100, 130];
  return (
    <Fig w={660} h={115} label="The 32 bits of add x5, x6, x7 cut into six fields: 0000000, then 00111 for x7, 00110 for x6, 000, 00101 for x5, and the opcode 0110011." caption="add x5, x6, x7 as 32 bits. Each group of positions always sits in the same place, so it can be its own bundle of wires.">
      {f.map(([bits, name, , pos], i) => {
        const x = 10 + w.slice(0, i).reduce((a, b) => a + b, 0);
        return (
          <g key={pos}>
            <T x={x + w[i] / 2} y={18} anchor="middle" c="d-note">{`bits ${pos}`}</T>
            <rect className="d-box" x={x + 2} y={28} width={w[i] - 4} height={44} rx={6} />
            <T x={x + w[i] / 2} y={55} anchor="middle">{bits}</T>
            <T x={x + w[i] / 2} y={95} anchor="middle" c="d-title">{name}</T>
          </g>
        );
      })}
    </Fig>
  );
}

export function RegAluDiagram() {
  return (
    <Fig w={560} h={230} label="Fields rs1 and rs2 pick two registers. Their values go into the ALU. The ALU output loops back to the register file, to be stored in register rd." caption="The path for add, sub, and, or. The green wire carries the answer back to the register named by rd.">
      {[["rs1", 55], ["rs2", 95], ["rd", 135]].map(([n, y]) => (
        <g key={n}>
          <T x={20} y={Number(y) + 5}>{n}</T>
          <Wire d={`M55 ${y} H130`} />
        </g>
      ))}
      <Box x={130} y={35} w={130} h={130} title="register file" sub="32 registers" />
      <Wire d="M260 65 H360" />
      <Wire d="M260 135 H360" />
      <Box x={360} y={45} w={100} h={110} title="ALU" sub="+ − AND OR" />
      <T x={410} y={20} anchor="middle" c="d-note">which operation?</T>
      <Wire d="M410 28 V45" />
      <Wire hot d="M460 100 H520 V205 H195 V165" />
      <T x={355} y={197} anchor="middle" c="d-note">result, written into rd at the tick</T>
    </Fig>
  );
}

export function TimeBars() {
  const rows: [string, [string, number][]][] = [
    ["lw", [["fetch", 200], ["read", 100], ["ALU", 150], ["data mem", 200], ["save", 50]]],
    ["sw", [["fetch", 200], ["read", 100], ["ALU", 150], ["data mem", 200]]],
    ["add", [["fetch", 200], ["read", 100], ["ALU", 150], ["", 50]]],
    ["beq", [["fetch", 200], ["read", 100], ["ALU", 150]]],
  ];
  const sx = (ps: number) => 50 + ps * 0.8;
  return (
    <Fig w={640} h={210} label="Time used inside one 700 picosecond clock period: lw uses 700, sw 650, add 500, beq 450. The rest of each period is waiting." caption="One clock period for each instruction, with made-up delays. Dashed space is time spent waiting for the tick. The last short piece of add is saving the result.">
      {rows.map(([name, parts], r) => {
        const y = 15 + r * 42;
        let at = 0;
        return (
          <g key={name}>
            <T x={10} y={y + 20} c="d-title">{name}</T>
            <rect x={sx(0)} y={y} width={560} height={30} fill="none" stroke="var(--line)" strokeDasharray="5 4" />
            {parts.map(([p, d], i) => {
              const x = sx(at);
              at += d;
              return (
                <g key={i}>
                  <rect className="d-box" x={x} y={y} width={d * 0.8} height={30} />
                  <T x={x + d * 0.4} y={y + 20} anchor="middle" c="d-note">{p}</T>
                </g>
              );
            })}
          </g>
        );
      })}
      <T x={sx(0)} y={200} c="d-note">0 ps</T>
      <T x={sx(700)} y={200} anchor="end" c="d-note">tick at 700 ps</T>
    </Fig>
  );
}
