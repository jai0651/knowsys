import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { TwoWalks, CacheToy } from "./widgets";

export function Ladder() {
  return (
    <Fig w={620} h={170} label="The processor asks a small cache first, which takes about 3 ticks. Only if the number is not there does the request go on to the large main memory, which takes about 240 ticks." caption="The cache sits between the processor and main memory. Tick counts are Intel's figures for one older chip, the Pentium M.">
      <Box x={10} y={50} w={120} h={70} title="processor" />
      <Box x={230} y={40} w={130} h={90} title="cache" sub="small, SRAM" />
      <Box x={460} y={15} w={150} h={140} title="main memory" sub="large, far away" />
      <Wire hot d="M130 85 H230" />
      <T x={180} y={75} anchor="middle" c="d-note">ask here first</T>
      <T x={180} y={105} anchor="middle" c="d-note">about 3 ticks</T>
      <Wire d="M360 85 H460" />
      <T x={410} y={75} anchor="middle" c="d-note">only if not there</T>
      <T x={410} y={105} anchor="middle" c="d-note">about 240 ticks</T>
    </Fig>
  );
}

export function LineSlots() {
  const y = (i: number) => 30 + i * 30;
  return (
    <Fig w={520} h={290} label="Eight lines of memory and four cache slots. Lines 0 and 4 go to slot 0, lines 1 and 5 to slot 1, lines 2 and 6 to slot 2, and lines 3 and 7 to slot 3." caption="Each line of memory has one slot it may use. Lines 0 and 4 (in green) want the same one.">
      <T x={80} y={18} anchor="middle" c="d-note">lines in memory</T>
      <T x={420} y={18} anchor="middle" c="d-note">slots in the cache</T>
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <Box x={30} y={y(i)} w={100} h={26} title={`line ${i}`} />
          <Wire hot={i % 4 === 0} d={`M130 ${y(i) + 13} L370 ${80 + (i % 4) * 40 + 16}`} />
        </g>
      ))}
      {[0, 1, 2, 3].map((s) => <Box key={s} x={370} y={80 + s * 40} w={100} h={32} title={`slot ${s}`} />)}
    </Fig>
  );
}

export function GridInMemory() {
  const tint = (on: boolean) => (on ? { stroke: "var(--accent)", strokeWidth: 2.5 } : undefined);
  return (
    <Fig w={620} h={250} label="A 4 by 4 grid is stored row after row in one long line of memory. The first column, positions 0, 4, 8 and 12, ends up spread out across that line." caption="The first column (in green) is spread across four different lines of memory.">
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i}>
          <rect className="d-box" x={230 + (i % 4) * 40} y={10 + Math.floor(i / 4) * 32} width={36} height={28} rx={4} style={tint(i % 4 === 0)} />
          <T x={248 + (i % 4) * 40} y={29 + Math.floor(i / 4) * 32} anchor="middle">{i}</T>
          <rect className="d-box" x={14 + i * 36 + Math.floor(i / 4) * 6} y={180} width={32} height={28} rx={4} style={tint(i % 4 === 0)} />
          <T x={30 + i * 36 + Math.floor(i / 4) * 6} y={199} anchor="middle">{i}</T>
        </g>
      ))}
      <T x={210} y={72} anchor="end" c="d-note">the grid you picture</T>
      <T x={310} y={164} anchor="middle" c="d-note">what memory holds</T>
      {[0, 1, 2, 3].map((r) => (
        <g key={r}>
          <Wire d={`M${14 + r * 150} 216 V222 H${154 + r * 150} V216`} />
          <T x={84 + r * 150} y={240} anchor="middle" c="d-note">{`row ${r}, one line`}</T>
        </g>
      ))}
    </Fig>
  );
}
