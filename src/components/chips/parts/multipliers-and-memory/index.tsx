import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";

export { RepeatAdd, ShiftAdd, SramToy } from "./widgets";

export function PartialProducts() {
  const cols = [70, 105, 140, 175, 210, 245, 280, 315];
  /* Right-align each string of bits in the eight columns. */
  const row = (y: number, v: string, cls = "d-big") =>
    v.padStart(8, " ").split("").map((ch, i) => <T key={i} x={cols[i]} y={y} anchor="middle" c={cls}>{ch.trim()}</T>);
  return (
    <Fig w={500} h={300} label="Long multiplication of 1101 by 1011. The four rows are 1101, 11010, 000000 and 1101000, and they add up to 10001111, which is 143." caption="13 × 11. Each row belongs to one bit of 11, starting with its rightmost bit.">
      {row(30, "1101")}
      <T x={340} y={30} c="d-note">13</T>
      {row(66, "1011")}
      <T x={30} y={66} c="d-big">×</T>
      <T x={340} y={66} c="d-note">11</T>
      <Wire d="M25 80 H330" />
      {row(112, "1101")}
      <T x={340} y={110} c="d-note">bit worth 1 is on: 13</T>
      {row(148, "11010")}
      <T x={340} y={146} c="d-note">bit worth 2 is on: 26</T>
      {row(184, "000000")}
      <T x={340} y={182} c="d-note">bit worth 4 is off: 0</T>
      {row(220, "1101000")}
      <T x={340} y={218} c="d-note">bit worth 8 is on: 104</T>
      <Wire d="M25 236 H330" />
      {row(272, "10001111")}
      <T x={340} y={270} c="d-note">143</T>
    </Fig>
  );
}

export function ArrayMultiplier() {
  const ys = [50, 115, 180, 245];
  return (
    <Fig w={560} h={350} label="A 4-bit array multiplier: four rows of AND gates make four rows of bits, and three adders in a chain add them into the product" caption="A 4-bit array multiplier. Nothing here waits for a clock tick. The numbers flow from top to bottom.">
      <T x={145} y={20} anchor="middle">a (4 bits)</T>
      <Wire d="M145 28 V42 H30 V270 H80" />
      {ys.map((y, i) => (
        <g key={y}>
          <Wire d={`M30 ${y + 25} H80`} />
          {i < 3 && <Dot x={30} y={y + 25} />}
          <Box x={80} y={y} w={130} h={50} title="4 AND gates" sub={`with bit ${i} of b`} />
        </g>
      ))}
      <Wire d="M210 75 H350 V115" />
      <T x={225} y={68} c="d-note">row 0</T>
      {[1, 2, 3].map((i) => (
        <g key={i}>
          <Wire d={`M210 ${ys[i] + 25} H300`} />
          <T x={225} y={ys[i] + 18} c="d-note">{`row ${i}`}</T>
          <Box x={300} y={ys[i]} w={100} h={50} title={`adder ${i}`} />
        </g>
      ))}
      <Wire hot d="M350 165 V180" />
      <Wire hot d="M350 230 V245" />
      <Wire hot d="M350 295 V320" />
      <T x={350} y={342} anchor="middle">product (8 bits)</T>
    </Fig>
  );
}

export function MacDiagram() {
  return (
    <Fig w={620} h={200} label="Pixel and weight go into a multiplier, the product goes into an adder, the adder writes a total register, and the register feeds back into the adder" caption="A multiply-accumulate unit. The green loop is the running total going round once per tick.">
      <T x={6} y={55}>pixel</T>
      <T x={6} y={105}>weight</T>
      <Wire d="M62 50 H100" />
      <Wire d="M62 100 H100" />
      <Box x={100} y={35} w={120} h={80} title="multiplier" />
      <Wire d="M220 75 H290" />
      <T x={255} y={66} anchor="middle" c="d-note">product</T>
      <Box x={290} y={45} w={90} h={60} title="adder" />
      <Wire hot d="M380 75 H450" />
      <Box x={450} y={45} w={110} h={60} title="total" sub="register" />
      <Wire hot d="M560 75 H595 V165 H335 V105" />
      <T x={465} y={158} c="d-note">old total, back to the adder</T>
      <T x={505} y={28} anchor="middle" c="d-note">clock</T>
      <Wire d="M505 34 V45" />
    </Fig>
  );
}

export function SramGrid() {
  const rows = ["0110", "1011", "0001", "1100"];
  return (
    <Fig w={560} h={320} label="A small SRAM with four rows of four cells. A row picker turns the address into one active row wire, and the cells on that row put their bits onto the column wires." caption="4 slots of 4 bits. The address is 10, which is 2, so only row 2 is switched on, and its bits travel down the columns.">
      <T x={6} y={130} c="d-note">address</T>
      <T x={6} y={152}>10</T>
      <Wire d="M36 147 H60" />
      <Box x={60} y={30} w={90} h={230} title="row" sub="picker" />
      {rows.map((bits, r) => {
        const y = 45 + r * 60;
        const on = r === 2;
        return (
          <g key={r}>
            <Wire hot={on} d={`M150 ${y} H470`} />
            <T x={480} y={y + 5} c="d-note">{`row ${r}`}</T>
          </g>
        );
      })}
      {[0, 1, 2, 3].map((c) => <Wire key={c} d={`M${235 + c * 70} 25 V280`} />)}
      {rows.map((bits, r) =>
        bits.split("").map((b, c) => {
          const x = 195 + c * 70, y = 33 + r * 60;
          return (
            <g key={`${r}-${c}`}>
              <rect className="d-box" x={x} y={y} width={30} height={24} rx={5} style={r === 2 ? { stroke: "var(--accent)", strokeWidth: 2.5 } : undefined} />
              <T x={x + 15} y={y + 17} anchor="middle">{b}</T>
              <Wire d={`M${x + 30} ${y + 12} H${x + 40}`} />
              <Dot x={x + 40} y={y + 12} />
            </g>
          );
        })
      )}
      {"0001".split("").map((b, c) => <T key={c} x={235 + c * 70} y={305} anchor="middle" c="d-carry">{b}</T>)}
      <T x={150} y={303} c="d-note">out:</T>
    </Fig>
  );
}
