import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";

export { LampPuzzle, InverterToy, NandToy } from "./widgets";

export function TwoSwitches() {
  const one = (x: number, name: string, when: string) => (
    <g key={name}>
      <T x={x + 90} y={20} anchor="middle" c="d-title">{name}</T>
      <T x={x + 90} y={40} anchor="middle" c="d-note">{when}</T>
      <Wire d={`M${x} 90 H${x + 60}`} />
      <Wire d={`M${x + 120} 90 H${x + 180}`} />
      <Dot x={x + 60} y={90} />
      <Dot x={x + 120} y={90} />
      <Wire d={`M${x + 60} 90 L${x + 114} 68`} />
      <Wire hot d={`M${x + 90} 135 V96`} />
      <T x={x + 90} y={154} anchor="middle" c="d-note">control wire</T>
    </g>
  );
  return (
    <Fig w={480} h={165} label="Two kinds of transistor drawn as switches, each with a control wire"
      caption="The two kinds, drawn open. The green control wire decides whether the gap closes. Nothing else touches the switch.">
      {one(20, "nMOS", "closes when control is 1")}
      {one(280, "pMOS", "closes when control is 0")}
    </Fig>
  );
}

const Nand = ({ x, y }: { x: number; y: number }) => <Box x={x} y={y} w={90} h={48} title="NAND" />;

export function FromNand() {
  return (
    <Fig w={520} h={300} label="NOT, AND and OR, each built only from NAND gates"
      caption="Three gates made from one. Where a wire splits in two, both inputs of that NAND get the same bit.">
      <T x={10} y={20} c="d-title">NOT</T>
      <T x={70} y={45}>a</T>
      <Wire d="M84 40 H120 M120 28 V52 M120 28 H150 M120 52 H150" />
      <Dot x={120} y={40} />
      <Nand x={150} y={16} />
      <Wire d="M240 40 H290" />
      <T x={300} y={45}>not a</T>

      <T x={10} y={100} c="d-title">AND</T>
      <T x={70} y={108}>a</T>
      <T x={70} y={136}>b</T>
      <Wire d="M84 103 H150 M84 131 H150" />
      <Nand x={150} y={93} />
      <Wire d="M240 117 H290 M290 105 V129 M290 105 H320 M290 129 H320" />
      <Dot x={290} y={117} />
      <Nand x={320} y={93} />
      <Wire d="M410 117 H440" />
      <T x={448} y={122}>a and b</T>

      <T x={10} y={180} c="d-title">OR</T>
      <T x={20} y={203}>a</T>
      <T x={20} y={275}>b</T>
      <Wire d="M34 198 H70 M70 186 V210 M70 186 H100 M70 210 H100" />
      <Wire d="M34 270 H70 M70 258 V282 M70 258 H100 M70 282 H100" />
      <Dot x={70} y={198} />
      <Dot x={70} y={270} />
      <Nand x={100} y={174} />
      <Nand x={100} y={246} />
      <Wire d="M190 198 H250 V222 H290 M190 270 H250 V246 H290" />
      <Nand x={290} y={210} />
      <Wire d="M380 234 H430" />
      <T x={438} y={239}>a or b</T>
    </Fig>
  );
}

export function XorNand() {
  return (
    <Fig w={620} h={240} label="XOR built from four NAND gates, with wires m, x and y in the middle"
      caption="XOR from four NAND gates. The names m, x and y are just labels for the wires in between.">
      <T x={15} y={45}>a</T>
      <T x={15} y={205}>b</T>
      <Wire d="M30 40 H250" />
      <Wire d="M30 200 H250" />
      <Wire d="M60 40 V108 H100 M80 200 V132 H100" />
      <Dot x={60} y={40} />
      <Dot x={80} y={200} />
      <Nand x={100} y={96} />
      <Wire d="M190 120 H220 M220 68 V172 M220 68 H250 M220 172 H250" />
      <Dot x={220} y={120} />
      <T x={198} y={112} c="d-note">m</T>
      <Box x={250} y={28} w={90} h={52} title="NAND" />
      <Box x={250} y={160} w={90} h={52} title="NAND" />
      <Wire d="M340 54 H380 V108 H420 M340 186 H380 V132 H420" />
      <T x={358} y={46} c="d-note">x</T>
      <T x={358} y={178} c="d-note">y</T>
      <Nand x={420} y={96} />
      <Wire d="M510 120 H550" />
      <T x={558} y={125}>a xor b</T>
    </Fig>
  );
}
