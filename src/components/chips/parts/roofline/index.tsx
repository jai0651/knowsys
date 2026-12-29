import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";
import { Plot, px, py } from "./plot";

export { TwoWaits, RooflineExplorer } from "./widgets";

export function PipeDiagram() {
  return (
    <Fig w={640} h={140} label="Main memory connects to the arithmetic units through a link that carries 10 gigabytes per second. The arithmetic units can do 40 billion operations per second."
      caption="The made-up machine. Every number has to come through the link on the left before the arithmetic on the right can touch it.">
      <Box x={20} y={35} w={150} h={70} title="main memory" sub="holds the data" />
      <Wire hot d="M170 70 H430" />
      <T x={300} y={58} anchor="middle">10 GB/s</T>
      <T x={300} y={94} anchor="middle" c="d-note">bandwidth</T>
      <Box x={430} y={35} w={190} h={70} title="arithmetic units" sub="40 GFLOP/s at most" />
    </Fig>
  );
}

export function RoofDiagram() {
  const pts: [number, number, string, "start" | "end" | "middle", number, number][] = [
    [2 / 64, 0.3125, "matmul, bad loop order", "start", 10, 4],
    [0.4545, 4.545, "digits, no cache", "start", 10, 8],
    [5, 40, "digits, weights in cache", "middle", -10, -12],
    [100, 40, "matmul, in blocks", "middle", 0, -12],
  ];
  return (
    <Fig w={640} h={315} label="A roofline plot. The line rises until 4 FLOP per byte and is then flat at 40 GFLOP per second. Four programs are marked on it."
      caption="The roofline of the made-up machine. Left of the dashed line, memory sets the limit. Right of it, arithmetic does.">
      <Plot peak={40} bw={10} />
      {pts.map(([i, r, name, anchor, dx, dy]) => (
        <g key={name}>
          <Dot x={px(i)} y={py(r)} />
          <T x={px(i) + dx} y={py(r) + dy} anchor={anchor} c="d-note">{name}</T>
        </g>
      ))}
      <T x={px(4) + 6} y={260} c="d-note">ridge point: 4</T>
    </Fig>
  );
}

export function TileDiagram() {
  const grid = (x: number, name: string, hr: number, hc: number) => (
    <g>
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
        <rect key={`${r}${c}`} className="d-box" x={x + c * 44} y={20 + r * 44} width={44} height={44}
          style={r === hr && c === hc ? { fill: "var(--accent)" } : undefined} />
      )))}
      <T x={x + 66} y={175} anchor="middle">{name}</T>
    </g>
  );
  return (
    <Fig w={560} h={190} label="Three matrices A, B and C, each cut into nine square blocks. One block of each is highlighted."
      caption="Work on one block of A, one of B and one of C at a time. Only the three green blocks need to be in the cache.">
      {grid(20, "A", 0, 1)}
      <T x={183} y={92} anchor="middle">×</T>
      {grid(214, "B", 1, 2)}
      <T x={377} y={92} anchor="middle">→</T>
      {grid(408, "C", 0, 2)}
    </Fig>
  );
}
