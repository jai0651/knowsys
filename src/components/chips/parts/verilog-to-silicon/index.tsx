import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";

export { StagesToy, PlaceToy, LutToy } from "./widgets";

export function GatesDiagram() {
  return (
    <Fig w={640} h={250} label="The full adder as five gates: two XOR gates make the sum, and three NAND gates make the carry out" caption="The five gates Yosys chose. The XOR pair on top makes sum. The three NANDs make cout.">
      <T x={6} y={45}>a</T>
      <T x={6} y={85}>b</T>
      <T x={6} y={130}>cin</T>
      <Wire d="M20 40 H150" />
      <Wire d="M20 80 H150" />
      <Wire d="M40 40 V175 H150" />
      <Wire d="M60 80 V205 H150" />
      <Dot x={40} y={40} />
      <Dot x={60} y={80} />
      <Box x={150} y={30} w={110} h={60} title="XOR 1" />
      <Box x={150} y={160} w={110} h={60} title="NAND 1" />
      <Wire d="M260 60 H360" />
      <T x={290} y={52} c="d-note">q</T>
      <Wire d="M36 125 H320 V75 H360" />
      <Box x={360} y={40} w={110} h={50} title="XOR 2" />
      <Wire d="M470 65 H580" />
      <T x={590} y={70}>sum</T>
      <Box x={360} y={105} w={110} h={50} title="NAND 2" />
      <Wire d="M320 125 H360" />
      <Dot x={320} y={125} />
      <Wire d="M300 60 V142 H360" />
      <Dot x={300} y={60} />
      <Box x={480} y={160} w={110} h={60} title="NAND 3" />
      <Wire d="M470 130 H510 V160" />
      <T x={516} y={148} c="d-note">r</T>
      <Wire d="M260 190 H480" />
      <T x={290} y={182} c="d-note">p</T>
      <Wire d="M590 190 H610 V232" />
      <T x={602} y={246} anchor="end">cout</T>
    </Fig>
  );
}

export function TimingDiagram() {
  const reg = (x: number, y: number, t: string) => <Box x={x} y={y} w={80} h={50} title={t} />;
  return (
    <Fig w={660} h={230} label="Without a middle register the signal goes through the multiplier and the adder in one period of 1035 picoseconds. With one, the two parts take 696 and 844 picoseconds and the period is 844." caption="Above: one long path. Below: a flip-flop row in the middle cuts it in two, and the clock only has to wait for the longer piece.">
      {reg(10, 25, "inputs")}
      <Wire hot d="M90 50 H150" />
      <Box x={150} y={25} w={130} h={50} title="multiply" />
      <Wire hot d="M280 50 H360" />
      <Box x={360} y={25} w={130} h={50} title="add" />
      <Wire hot d="M490 50 H560" />
      {reg(560, 25, "total")}
      <T x={325} y={98} anchor="middle" c="d-note">one period: 1035 ps</T>
      {reg(10, 140, "inputs")}
      <Wire hot d="M90 165 H130" />
      <Box x={130} y={140} w={120} h={50} title="multiply" />
      <Wire hot d="M250 165 H290" />
      {reg(290, 140, "product")}
      <Wire hot d="M370 165 H410" />
      <Box x={410} y={140} w={120} h={50} title="add" />
      <Wire hot d="M530 165 H560" />
      {reg(560, 140, "total")}
      <T x={190} y={213} anchor="middle" c="d-note">696 ps</T>
      <T x={470} y={213} anchor="middle" c="d-note">844 ps (slowest)</T>
    </Fig>
  );
}

export function LayersDiagram() {
  return (
    <Fig w={560} h={250} label="A side view of a chip: transistors in the silicon at the bottom, and several layers of metal wires stacked above them, joined by short vertical pieces" caption="A chip seen from the side, much simplified. Transistors sit in the silicon, and the wires are stacked above them in layers.">
      <rect className="d-box" x={20} y={190} width={400} height={45} rx={4} />
      <T x={220} y={228} anchor="middle" c="d-note">silicon wafer</T>
      {[50, 130, 210, 290, 360].map((x) => (
        <g key={x}>
          <rect className="d-box" x={x} y={190} width={40} height={16} rx={2} />
          <Wire d={`M${x + 20} 190 V150`} />
        </g>
      ))}
      <Wire hot d="M55 150 H170" />
      <Wire hot d="M215 150 H390" />
      <Wire d="M100 150 V105" />
      <Wire d="M320 150 V105" />
      <Wire hot d="M80 105 H340" />
      <Wire d="M180 105 V60" />
      <Wire hot d="M40 60 H400" />
      <T x={434} y={65} c="d-note">wires, layer 3</T>
      <T x={434} y={110} c="d-note">wires, layer 2</T>
      <T x={434} y={155} c="d-note">wires, layer 1</T>
      <T x={434} y={203} c="d-note">transistors</T>
    </Fig>
  );
}
