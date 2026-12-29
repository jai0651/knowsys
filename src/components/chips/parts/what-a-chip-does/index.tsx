import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { PixelPeek, WeightToy, FollowOne } from "./widgets";

export function FlattenDiagram() {
  return (
    <Fig w={620} h={170} label="A 3 by 3 grid of dots numbered 0 to 8, unrolled into one row of nine slots, top row first" caption="A 3 × 3 picture unrolled. The three rows are laid end to end, so dot 3 comes straight after dot 2.">
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <Box x={15 + (i % 3) * 40} y={20 + Math.floor(i / 3) * 40} w={36} h={36} title={String(i)} />
          <Box x={215 + i * 44} y={60} w={40} h={36} title={String(i)} />
        </g>
      ))}
      <Wire d="M140 78 H200 M192 71 L201 78 L192 85" />
      {["top row", "middle row", "bottom row"].map((n, i) => (
        <g key={n}>
          <Wire d={`M${217 + i * 132} 106 V112 H${341 + i * 132} V106`} />
          <T x={279 + i * 132} y={132} anchor="middle" c="d-note">{n}</T>
        </g>
      ))}
    </Fig>
  );
}

export function WeightGrid() {
  const seven = [1, 1, 1, 0, 1, 0, 1, 0, 0];
  return (
    <Fig w={480} h={180} label="Weights for a 7 on a 3 by 3 grid: plus 1 along the top row, the centre and the bottom left, minus 1 everywhere else" caption="The weights for “7”. Ink on a +1 dot raises the score. Ink on a −1 dot lowers it.">
      {seven.map((s, i) => {
        const x = 90 + (i % 3) * 52, y = 12 + Math.floor(i / 3) * 52;
        return (
          <g key={i}>
            <rect className="d-box" x={x} y={y} width={48} height={48} rx={8} style={s ? { stroke: "var(--accent)", strokeWidth: 3 } : undefined} />
            <T x={x + 24} y={y + 30} anchor="middle">{s ? "+1" : "−1"}</T>
          </g>
        );
      })}
      <T x={270} y={70} c="d-note">green edge: a 7 has ink here</T>
      <T x={270} y={105} c="d-note">grey edge: a 7 leaves it blank</T>
    </Fig>
  );
}

export function ChipMap() {
  return (
    <Fig w={640} h={250} label="The map: memory holds numbers and instructions, a controller reads instructions, registers hold the numbers in use, and the arithmetic unit multiplies and adds them" caption="The whole map, with the chapters that open up each part.">
      <Box x={20} y={40} w={150} h={180} title="memory" sub="ch 8, 13, 14" />
      <Box x={250} y={20} w={370} h={220} title="" />
      <T x={600} y={42} anchor="end" c="d-note">processor</T>
      <Box x={275} y={45} w={320} h={55} title="controller: obeys instructions" sub="ch 7, 9 to 12" />
      <Box x={275} y={150} w={130} h={70} title="registers" sub="ch 5" />
      <Box x={465} y={150} w={130} h={70} title="arithmetic unit" sub="ch 4, 8" />
      <Wire d="M170 72 H275" />
      <T x={210} y={64} anchor="middle" c="d-note">instructions</T>
      <Wire hot d="M170 185 H275" />
      <T x={210} y={177} anchor="middle" c="d-note">numbers</T>
      <Wire hot d="M405 170 H465" />
      <Wire hot d="M465 200 H405" />
      <Wire d="M340 100 V150 M530 100 V150" />
      <T x={348} y={128} c="d-note">orders</T>
    </Fig>
  );
}
