import { Box, Dot, Fig, T, Wire } from "@/components/chips/diagrams";

export { BeTheMemory, LatchVsFlop, ClockSpeed } from "./widgets";

export function LoopDiagram() {
  return (
    <Fig w={520} h={180} label="An adder whose output wire loops back into one of its own inputs" caption="The naive fix. Follow the green wire: the answer goes straight back in and gets added to again.">
      <T x={20} y={55}>pixel</T>
      <Wire d="M70 50 H190" />
      <Box x={190} y={30} w={140} h={80} title="adder" />
      <Wire d="M330 70 H470" />
      <T x={440} y={60} c="d-note">total</T>
      <Dot x={390} y={70} />
      <Wire hot d="M390 70 V150 H150 V90 H190" />
    </Fig>
  );
}

export function LatchDiagram() {
  return (
    <Fig w={640} h={240} label="A latch: an AND gate passes D when enable is 1, a second AND gate passes the old Q when enable is 0, and an OR gate combines them into Q, which loops back" caption="A latch. Enable picks which AND gate gets through: the top one brings in D, the bottom one brings Q back round.">
      <T x={10} y={45}>D</T>
      <Wire d="M30 40 H250" />
      <T x={10} y={105}>enable</T>
      <Wire d="M66 100 H220 V70 H250" />
      <Dot x={110} y={100} />
      <Wire d="M110 100 V150 H130" />
      <Box x={130} y={130} w={70} h={40} title="NOT" />
      <Wire d="M200 150 H250" />
      <Box x={250} y={25} w={90} h={60} title="AND" />
      <Box x={250} y={135} w={90} h={60} title="AND" />
      <Wire d="M340 55 H380 V95 H420" />
      <Wire d="M340 165 H380 V125 H420" />
      <Box x={420} y={80} w={80} h={60} title="OR" />
      <Wire d="M500 110 H600" />
      <T x={608} y={115}>Q</T>
      <Dot x={550} y={110} />
      <Wire hot d="M550 110 V220 H230 V180 H250" />
    </Fig>
  );
}

export function FlipFlopDiagram() {
  return (
    <Fig w={640} h={180} label="A flip-flop made of two latches in a row. The first is enabled when the clock is 0, the second when the clock is 1" caption="A D flip-flop. The NOT gate means the two latches are never open at the same time.">
      <T x={10} y={55}>D</T>
      <Wire d="M30 50 H150" />
      <Box x={150} y={25} w={130} h={70} title="latch 1" sub="open: clock 0" />
      <Wire d="M280 50 H400" />
      <T x={340} y={40} anchor="middle" c="d-note">middle</T>
      <Box x={400} y={25} w={130} h={70} title="latch 2" sub="open: clock 1" />
      <Wire d="M530 50 H600" />
      <T x={608} y={55}>Q</T>
      <T x={10} y={155}>clock</T>
      <Wire hot d="M55 150 H465 V95" />
      <Dot x={90} y={150} />
      <Wire hot d="M90 150 V135" />
      <Box x={55} y={105} w={70} h={30} title="NOT" />
      <Wire hot d="M125 120 H215 V95" />
    </Fig>
  );
}

export function EdgeDiagram() {
  const edges = [130, 290, 450];
  return (
    <Fig w={600} h={190} label="Three waveforms. D changes at arbitrary times; Q changes only at the rising edges of the clock, taking the value D has then" caption="Time runs left to right. High means 1. Q moves only at the dashed lines, and copies whatever D is right there.">
      <T x={10} y={38}>clock</T>
      <Wire d="M70 45 H130 V20 H210 V45 H290 V20 H370 V45 H450 V20 H530 V45 H580" />
      <T x={10} y={98}>D</T>
      <Wire d="M70 105 H100 V80 H180 V105 H230 V80 H250 V105 H340 V80 H500 V105 H580" />
      <T x={10} y={158}>Q</T>
      <Wire hot d="M70 165 H130 V140 H290 V165 H450 V140 H580" />
      {edges.map((x) => <path key={x} d={`M${x} 10 V175`} style={{ stroke: "var(--dim)", strokeDasharray: "4 4", fill: "none" }} />)}
    </Fig>
  );
}

export function AccumulatorDiagram() {
  return (
    <Fig w={600} h={200} label="An adder feeds a register; the register's output loops back into the adder; a clock drives the register" caption="An accumulator. The same loop as before, with a register standing in the way.">
      <T x={10} y={55}>pixel</T>
      <Wire d="M60 50 H150" />
      <Box x={150} y={30} w={120} h={80} title="adder" />
      <Wire d="M270 70 H360" />
      <T x={315} y={60} anchor="middle" c="d-note">next</T>
      <Box x={360} y={30} w={120} h={80} title="register" sub="total" />
      <Wire d="M480 70 H570" />
      <Dot x={520} y={70} />
      <Wire d="M520 70 V135 H110 V90 H150" />
      <T x={10} y={175}>clock</T>
      <Wire hot d="M60 170 H420 V110" />
    </Fig>
  );
}
