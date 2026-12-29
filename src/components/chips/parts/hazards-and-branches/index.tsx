import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { WrongAnswer, PredictorToy } from "./widgets";

/* A pipeline timeline: one row per instruction, one column per cycle.
   F fetch, D decode, E execute, M memory, W write back, - waiting or thrown away. */
const LEFT = 165, CW = 52, TOP = 30, RH = 44;
const cx = (cycle: number) => LEFT + (cycle - 1) * CW + CW / 2;
const cy = (row: number) => TOP + row * RH + RH / 2;

function Timeline({ rows, cycles }: { rows: [string, number, string][]; cycles: number }) {
  return (
    <g>
      <T x={8} y={18} c="d-note">cycle</T>
      {Array.from({ length: cycles }, (_, i) => <T key={i} x={cx(i + 1)} y={18} anchor="middle" c="d-note">{i + 1}</T>)}
      {rows.map(([name, start, stages], r) => (
        <g key={name}>
          <T x={8} y={cy(r) + 5}>{name}</T>
          {stages.split("").map((s, i) => (
            <g key={i}>
              <rect className="d-box" x={cx(start + i) - 22} y={cy(r) - 15} width={44} height={30} rx={7} strokeDasharray={s === "-" ? "4 3" : undefined} />
              <T x={cx(start + i)} y={cy(r) + 5} anchor="middle" c={s === "-" ? "d-note" : "d-title"}>{s === "-" ? "wait" : s}</T>
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

const Arrow = ({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d: number) => `${x2 - 9 * Math.cos(a + d)},${y2 - 9 * Math.sin(a + d)}`;
  return (
    <g>
      <Wire hot d={`M${x1} ${y1} L${x2} ${y2}`} />
      <polygon points={`${x2},${y2} ${p(0.45)} ${p(-0.45)}`} style={{ fill: "var(--accent)" }} />
    </g>
  );
};

export function ForwardDiagram() {
  return (
    <Fig w={540} h={125} label="The result of the first addi goes from the end of its Execute stage in cycle 3 straight to the Execute stage of the second addi in cycle 4"
      caption="The green arrow is the shortcut. The 5 leaves the first addi after cycle 3 and is used by the second in cycle 4.">
      <Timeline cycles={7} rows={[["addi x1, x0, 5", 1, "FDEMW"], ["addi x2, x1, 3", 2, "FDEMW"]]} />
      <Arrow x1={cx(3) + 14} y1={cy(0) + 15} x2={cx(4) - 16} y2={cy(1) - 15} />
    </Fig>
  );
}

export function LoadUseDiagram() {
  return (
    <Fig w={600} h={125} label="The add waits one cycle in Decode. The loaded number then goes from the end of the load's Memory stage in cycle 4 to the add's Execute stage in cycle 5"
      caption="One wait, then the shortcut works. The add sits in Decode for cycles 3 and 4.">
      <Timeline cycles={8} rows={[["lw x5, 0(x10)", 1, "FDEMW"], ["add x12, x12, x5", 2, "FD-EMW"]]} />
      <Arrow x1={cx(4) + 14} y1={cy(0) + 15} x2={cx(5) - 16} y2={cy(1) - 15} />
    </Fig>
  );
}

export function FlushDiagram() {
  return (
    <Fig w={640} h={215} label="The branch is decided in its Execute stage in cycle 3. The two instructions fetched after it are thrown away, and the right one is fetched in cycle 4"
      caption="The branch is taken. Two instructions that were already inside are thrown away.">
      <Timeline cycles={9} rows={[["bne (taken)", 1, "FDEMW"], ["sw (wrong)", 2, "FD"], ["addi (wrong)", 3, "F"], ["lw (right)", 4, "FDEMW"]]} />
      <Arrow x1={cx(3) + 24} y1={cy(0) + 8} x2={cx(4) - 4} y2={cy(3) - 15} />
      <T x={cx(5)} y={cy(1) + 5} c="d-note">thrown away</T>
      <T x={cx(5)} y={cy(2) + 5} c="d-note">thrown away</T>
    </Fig>
  );
}

export function TwoBitDiagram() {
  const names = ["0", "1", "2", "3"];
  const x = (i: number) => 15 + i * 165;
  return (
    <Fig w={640} h={170} label="Four states numbered 0 to 3. A taken branch moves one state up, a branch not taken moves one state down. States 0 and 1 guess not taken, 2 and 3 guess taken."
      caption="The 2-bit predictor. Taken moves right, not taken moves left, and the two ends stay put.">
      {names.map((n, i) => <Box key={n} x={x(i)} y={60} w={115} h={55} title={`count ${n}`} sub={i < 2 ? "guess: not taken" : "guess: taken"} />)}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Arrow x1={x(i) + 115} y1={75} x2={x(i + 1)} y2={75} />
          <Arrow x1={x(i + 1)} y1={100} x2={x(i) + 115} y2={100} />
        </g>
      ))}
      <T x={320} y={30} anchor="middle" c="d-note">taken: one step right</T>
      <T x={320} y={150} anchor="middle" c="d-note">not taken: one step left</T>
    </Fig>
  );
}
