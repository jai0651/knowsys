import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { SameMachine, LoopStepper, FieldExplorer } from "./widgets";

export function ProcessorDiagram() {
  return (
    <Fig w={620} h={300} label="A memory holding instructions and numbers, connected to a processor that contains a program counter, 32 registers and arithmetic circuits" caption="The list of orders lives in memory, next to the numbers it works on.">
      <rect className="d-box" x={10} y={20} width={210} height={260} rx={10} />
      <T x={115} y={44} anchor="middle" c="d-title">memory</T>
      <Box x={30} y={60} w={170} h={90} title="instructions" sub="the list of orders" />
      <Box x={30} y={170} w={170} h={90} title="numbers" sub="pixels, weights, score" />
      <rect className="d-box" x={330} y={20} width={280} height={260} rx={10} />
      <T x={470} y={44} anchor="middle" c="d-title">processor</T>
      <Box x={350} y={60} w={240} h={50} title="program counter" sub="where the next order is" />
      <Box x={350} y={140} w={110} h={120} title="registers" sub="x0 to x31" />
      <Box x={490} y={140} w={100} h={120} title="arithmetic" sub="add, multiply" />
      <Wire hot d="M350 85 H200" />
      <T x={275} y={76} anchor="middle" c="d-note">“give me this one”</T>
      <Wire d="M200 130 H330" />
      <T x={265} y={122} anchor="middle" c="d-note">instruction</T>
      <Wire d="M200 215 H350" />
      <T x={265} y={207} anchor="middle" c="d-note">lw and sw</T>
      <Wire d="M460 180 H490" />
      <Wire d="M490 220 H460" />
    </Fig>
  );
}

export function ByteAddresses() {
  const nums = ["3", "0", "2", "5"];
  return (
    <Fig w={620} h={110} label="Four 32-bit numbers in memory. Each takes 4 bytes, so they start at addresses 0, 4, 8 and 12" caption="Each small cell is one byte. A 32-bit number fills four of them, so neighbours start 4 apart.">
      {nums.map((n, i) => {
        const x = 30 + i * 140;
        return (
          <g key={i}>
            {[0, 1, 2, 3].map((b) => (
              <g key={b}>
                <rect className="d-box" x={x + b * 33} y={50} width={33} height={30} />
                <T x={x + b * 33 + 16} y={98} anchor="middle" c="d-note">{String(i * 4 + b)}</T>
              </g>
            ))}
            <T x={x + 66} y={35} anchor="middle">{`pixel ${n}`}</T>
          </g>
        );
      })}
    </Fig>
  );
}

export function FieldsDiagram() {
  const fields: [string, string, number, string][] = [
    ["funct7", "0000000", 100, "with funct3: add"],
    ["rs2", "00111", 80, "x7"],
    ["rs1", "00110", 80, "x6"],
    ["funct3", "000", 70, ""],
    ["rd", "00101", 80, "x5"],
    ["opcode", "0110011", 100, "register maths"],
  ];
  let x = 20;
  return (
    <Fig w={550} h={120} label="The 32 bits of add x5, x6, x7 cut into six fields: funct7 0000000, rs2 00111, rs1 00110, funct3 000, rd 00101, opcode 0110011" caption="add x5, x6, x7 as 32 bits, cut into its fields.">
      {fields.map(([name, bits, w, means]) => {
        const at = x;
        x += w;
        const reg = name.startsWith("r");
        return (
          <g key={name}>
            <T x={at + w / 2} y={22} anchor="middle" c="d-note">{name}</T>
            <rect className="d-box" x={at} y={32} width={w} height={40} style={reg ? { stroke: "var(--accent)", strokeWidth: 2.5 } : undefined} />
            <T x={at + w / 2} y={57} anchor="middle">{bits}</T>
            <T x={at + w / 2} y={96} anchor="middle" c="d-note">{means}</T>
          </g>
        );
      })}
    </Fig>
  );
}
