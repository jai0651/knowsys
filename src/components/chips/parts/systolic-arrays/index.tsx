import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { FetchCounter, ArrayStepper } from "./widgets";

export function OneCell() {
  return (
    <Fig w={520} h={260} label="One cell: a pixel enters from the left and leaves to the right. A sum enters from above; the cell adds pixel times weight to it and sends it down." caption="One cell. The pixel passes through sideways. The sum picks up pixel × weight on its way down.">
      <T x={260} y={20} anchor="middle">sum in: 10</T>
      <Wire hot d="M260 28 V70" />
      <Box x={180} y={70} w={160} h={110} title="weight 3" sub="multiply, then add" />
      <T x={20} y={130}>pixel in: 2</T>
      <Wire d="M105 125 H180" />
      <Wire d="M340 125 H415" />
      <T x={425} y={130}>pixel out: 2</T>
      <Wire hot d="M260 180 V222" />
      <T x={260} y={245} anchor="middle">sum out: 10 + 2 × 3 = 16</T>
    </Fig>
  );
}

export function Grid() {
  const rows = [0, 1, 2, 3];
  const cx = (c: number) => 150 + c * 105;
  const cy = (r: number) => 45 + r * 70;
  return (
    <Fig w={620} h={360} label="A four by four grid of cells. Pixels enter from the left of each row and move right. Sums start at zero above each column and move down; four scores come out at the bottom." caption="Rows belong to pixels, columns belong to digits. Pixels travel right, sums travel down (green), and the weights stay put.">
      {rows.map((c) => (
        <g key={c}>
          <T x={cx(c) + 35} y={16} anchor="middle" c="d-note">0</T>
          <Wire hot d={`M${cx(c) + 35} 22 V${cy(3) + 75}`} />
          <T x={cx(c) + 35} y={cy(3) + 95} anchor="middle">score {c}</T>
        </g>
      ))}
      {rows.map((r) => (
        <g key={r}>
          <T x={10} y={cy(r) + 29}>pixel {r} →</T>
          <Wire d={`M85 ${cy(r) + 24} H${cx(3) + 90}`} />
          {rows.map((c) => <Box key={c} x={cx(c)} y={cy(r)} w={70} h={48} title={`× ${[[2, 0, 1, 1], [0, 1, 2, 0], [1, 3, 0, 1], [1, 0, 1, 2]][r][c]}`} />)}
        </g>
      ))}
    </Fig>
  );
}

export function SkewPicture() {
  const rows = [0, 1, 2, 3];
  return (
    <Fig w={600} h={250} label="Pixels of three pictures waiting at the left edge of the array. Each row is shifted one tick later than the row above it, forming a slanted shape." caption="What is waiting to enter the array. The right-hand column goes in first. Each row is held back one tick more than the row above.">
      {rows.map((r) => (
        <g key={r}>
          {["A", "B", "C"].map((name, p) => {
            const x = 390 - (p + r) * 58;
            return (
              <g key={name}>
                <rect className="d-box" x={x} y={20 + r * 48} width={50} height={34} rx={7} style={p === 0 ? { stroke: "var(--accent)", strokeWidth: 2.5 } : undefined} />
                <T x={x + 25} y={42 + r * 48} anchor="middle">{`${name}${r}`}</T>
              </g>
            );
          })}
          <Wire d={`M448 ${37 + r * 48} H480`} />
          <T x={490} y={42 + r * 48}>row {r}</T>
        </g>
      ))}
      <T x={415} y={232} anchor="middle" c="d-note">tick 0</T>
      <T x={357} y={232} anchor="middle" c="d-note">tick 1</T>
      <T x={299} y={232} anchor="middle" c="d-note">tick 2</T>
      <T x={241} y={232} anchor="middle" c="d-note">tick 3</T>
    </Fig>
  );
}
