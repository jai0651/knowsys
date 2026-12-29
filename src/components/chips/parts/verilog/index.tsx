import { Box, Dot, Fig, T, Wire } from "@/components/chips/diagrams";

export { SwapLines, EqualsStepper } from "./widgets";

export function TwoAssigns() {
  return (
    <Fig w={560} h={190} label="a and b go into an adder whose output is the wire s. s goes into a second adder, which adds 1 and drives y." caption="Two assign lines, two adders. The wire s joins them, whichever line you wrote first.">
      <T x={20} y={55}>a</T>
      <T x={20} y={125}>b</T>
      <Wire d="M36 50 H120" />
      <Wire d="M36 120 H120" />
      <Box x={120} y={30} w={110} h={110} title="add" sub="a + b" />
      <Wire hot d="M230 85 H320" />
      <T x={275} y={75} anchor="middle">s</T>
      <Box x={320} y={55} w={110} h={100} title="add" sub="s + 1" />
      <T x={272} y={145}>1</T>
      <Wire d="M284 140 H320" />
      <Wire d="M430 105 H510" />
      <T x={520} y={110}>y</T>
    </Fig>
  );
}

export function HeldAndTotal() {
  return (
    <Fig w={620} h={400} label="Top: with non-blocking assignments, value goes into the register held, then an adder, then the register total. Bottom: with blocking assignments the register held is gone and value goes straight into the adder." caption="Top: what <= builds. Bottom: what = builds in this order. The register called held has disappeared from the path.">
      <T x={10} y={20} c="d-title">with &lt;=</T>
      <T x={10} y={80}>value</T>
      <Wire d="M55 75 H110" />
      <Box x={110} y={45} w={100} h={60} title="held" sub="register" />
      <Wire d="M210 75 H290" />
      <Box x={290} y={45} w={80} h={60} title="add" />
      <Wire d="M370 75 H440" />
      <Box x={440} y={45} w={100} h={60} title="total" sub="register" />
      <Wire d="M540 75 H600" />
      <Wire d="M570 75 V140 H330 V105" />
      <Dot x={570} y={75} />
      <T x={450} y={158} anchor="middle" c="d-note">the old total comes back to the adder</T>
      <T x={10} y={215} c="d-title">with =</T>
      <T x={10} y={275}>value</T>
      <Wire hot d="M55 270 H290" />
      <Box x={290} y={240} w={80} h={60} title="add" />
      <Wire d="M370 270 H440" />
      <Box x={440} y={240} w={100} h={60} title="total" sub="register" />
      <Wire d="M540 270 H600" />
      <Wire d="M570 270 V340 H330 V300" />
      <Dot x={570} y={270} />
    </Fig>
  );
}

export function TickWave() {
  const x = (i: number) => 90 + i * 100;
  const clk = "M90 50 " + [0, 1, 2, 3, 4].map((i) => `H${x(i) + 20} V25 H${x(i) + 70} V50`).join(" ") + " H590";
  const rows: [string, number, number[]][] = [["value", 90, [0, 5, 3, 7, 0]], ["held", 135, [0, 5, 3, 7, 0]], ["total", 180, [0, 0, 5, 8, 15]]];
  return (
    <Fig w={610} h={225} label="Waveform over five ticks. value and held read 0, 5, 3, 7, 0. total reads 0, 0, 5, 8, 15, one tick behind." caption="The printed table drawn as a picture. Each box shows the values just after that tick's rising edge (the upward step in clk).">
      <T x={10} y={45}>clk</T>
      <Wire d={clk} />
      {rows.map(([name, y, vals]) => (
        <g key={name}>
          <T x={10} y={y + 5}>{name}</T>
          {vals.map((v, i) => (
            <g key={i}>
              <rect className="d-box" x={x(i) + 20} y={y - 15} width={96} height={30} rx={6} />
              <T x={x(i) + 68} y={y + 5} anchor="middle">{String(v)}</T>
            </g>
          ))}
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((i) => <T key={i} x={x(i) + 68} y={215} anchor="middle" c="d-note">{`tick ${i + 1}`}</T>)}
    </Fig>
  );
}
