import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { FeedTheGrid } from "./widgets";

export function TpuBlocks() {
  return (
    <Fig w={640} h={330} label="Block diagram of the first TPU. The host sends inputs into the Unified Buffer. Weight memory off the chip feeds the grid of multipliers from above. The Unified Buffer feeds the grid from the left. Results fall into the accumulators, pass through the activation step, and return to the Unified Buffer." caption="The first TPU, simplified. Follow the green loop: one trip around it is one layer of the model.">
      <Box x={10} y={15} w={150} h={55} title="weight memory" sub="DRAM, off the chip" />
      <Box x={10} y={135} w={110} h={65} title="host" sub="sends orders" />
      <Box x={180} y={110} w={140} h={115} title="Unified Buffer" sub="24 MiB" />
      <Box x={400} y={15} w={180} h={50} title="weight queue" />
      <Box x={400} y={95} w={180} h={100} title="multiplier grid" sub="256 × 256" />
      <Box x={400} y={220} w={180} h={40} title="accumulators" />
      <Box x={400} y={280} w={180} h={40} title="activation" />
      <Wire d="M160 40 H400" />
      <T x={280} y={32} anchor="middle" c="d-note">34 GB/s</T>
      <Wire d="M490 65 V95" />
      <Wire d="M120 168 H180" />
      <Wire hot d="M320 145 H400" />
      <T x={360} y={137} anchor="middle" c="d-note">inputs</T>
      <Wire hot d="M490 195 V220" />
      <Wire hot d="M490 260 V280" />
      <Wire hot d="M400 300 H250 V225" />
      <T x={325} y={292} anchor="middle" c="d-note">outputs</T>
    </Fig>
  );
}

export function DigitTiles() {
  return (
    <Fig w={620} h={200} label="The digit program's weights need four loads of the 256 by 256 grid. Each load fills only a thin strip 10 columns wide, and the last one fills only 16 rows of that strip." caption="Our 784 × 10 weights on a 256 × 256 grid: four loads, and the green part is all that holds a weight.">
      {[0, 1, 2, 3].map((i) => {
        const x = 15 + i * 155;
        return (
          <g key={i}>
            <rect className="d-box" x={x} y={20} width={128} height={128} />
            <rect x={x} y={20} width={5} height={i < 3 ? 128 : 8} style={{ fill: "var(--accent)" }} />
            <T x={x + 64} y={168} anchor="middle" c="d-note">load {i + 1}</T>
            <T x={x + 64} y={186} anchor="middle" c="d-note">{i < 3 ? "256 × 10 weights" : "16 × 10 weights"}</T>
          </g>
        );
      })}
    </Fig>
  );
}
