import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { OneSheet, TripTimeline } from "./widgets";

export function CopiesVsShared() {
  return (
    <Fig w={620} h={270} label="Left: four processors, each with its own instruction fetch. Right: one instruction fetch feeding four lanes." caption="Left, four whole processors. Right, one part reads the program and four lanes obey it.">
      <T x={140} y={18} anchor="middle" c="d-note">four processors</T>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Box x={10} y={32 + i * 58} w={120} h={46} title="fetch" sub="same line" />
          <Wire d={`M130 ${55 + i * 58} H160`} />
          <Box x={160} y={32 + i * 58} w={110} h={46} title="math" sub={`registers ${i}`} />
        </g>
      ))}
      <Wire d="M300 20 V260" />
      <T x={465} y={18} anchor="middle" c="d-note">our GPU</T>
      <Box x={330} y={116} w={110} h={52} title="front end" sub="fetch once" />
      <Wire hot d="M440 142 H465" />
      <Wire hot d="M465 55 V229" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Wire hot d={`M465 ${55 + i * 58} H490`} />
          <Box x={490} y={32 + i * 58} w={110} h={46} title={`lane ${i}`} sub="regs + math" />
        </g>
      ))}
    </Fig>
  );
}

export function GpuBlock() {
  return (
    <Fig w={640} h={310} label="The tiny GPU: instruction memory feeds the front end, which sends one instruction to four lanes. A turn counter picks which lane's address reaches the single data memory." caption="The whole machine. The green path is the instruction, sent to every lane. Only one lane at a time gets through to the data memory.">
      <Box x={20} y={20} w={150} h={50} title="program" sub="instruction memory" />
      <Wire d="M170 45 H230" />
      <Box x={230} y={20} w={160} h={50} title="front end" sub="pc and turn" />
      <Wire hot d="M310 70 V95" />
      <Wire hot d="M95 95 H545" />
      {[0, 1, 2, 3].map((i) => {
        const x = 30 + i * 150;
        return (
          <g key={i}>
            <Wire hot d={`M${x + 65} 95 V120`} />
            <Box x={x} y={120} w={130} h={56} title={`lane ${i}`} sub="16 registers, + ×" />
            <Wire d={`M${x + 65} 176 V205`} />
          </g>
        );
      })}
      <Box x={60} y={205} w={520} h={34} title="pick one lane (turn = 0, 1, 2, 3)" />
      <Wire d="M320 239 V260" />
      <Box x={230} y={260} w={180} h={44} title="data memory" sub="one word per cycle" />
      <T x={418} y={255} c="d-note">one port</T>
    </Fig>
  );
}
