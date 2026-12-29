import { Fig, Wire, Dot, T } from "@/components/chips/diagrams";

export { RoughWeights, PruneToy } from "./widgets";

export function SharedSteps() {
  /* Both lines use the same pixels per unit of weight: 0.96 is 480 wide. */
  const x = (w: number) => 90 + w * 500;
  const rows: [number, string, number][] = [
    [70, "one shared step", 0.32],
    [170, "its own step", 0.4 / 3],
  ];
  return (
    <Fig w={620} h={230} label="With 3 bits there are three steps above zero. A shared step of 0.32 leaves a row whose largest weight is 0.40 with one usable step. Its own step of 0.133 gives it three." caption="The weights for “8” reach only 0.40. With the step sized for another digit's 0.96, they can use one step. With their own step, three.">
      {rows.map(([y, name, step]) => (
        <g key={name}>
          <T x={x(0)} y={y - 30}>{name}</T>
          <Wire d={`M${x(0)} ${y} H${x(0.96)}`} />
          <Wire hot d={`M${x(0)} ${y} H${x(0.4)}`} />
          {Array.from({ length: 4 }, (_, i) => (
            <g key={i}>
              <Dot x={x(i * step)} y={y} />
              <T x={x(i * step)} y={y + 24} anchor="middle" c="d-note">{(i * step).toFixed(2)}</T>
            </g>
          ))}
          <Wire d={`M${x(0.4)} ${y - 12} V${y + 8}`} />
          <T x={x(0.4) + 6} y={y - 14} c="d-note">largest weight, 0.40</T>
        </g>
      ))}
    </Fig>
  );
}

export function ZeroPointLine() {
  const L = 60, R = 580, mid = (L + R) / 2;
  return (
    <Fig w={640} h={220} label="Pixels run from 0 to 1. With zero point 0 they use only the codes 0 to 127. With zero point minus 128 they use all the codes from minus 128 to 127." caption="Green marks the codes that pixels can land on. Moving the zero point to -128 doubles them.">
      <T x={L} y={30}>zero point 0, scale 1/127</T>
      <Wire d={`M${L} 70 H${R}`} />
      <Wire hot d={`M${mid} 70 H${R}`} />
      <Dot x={L} y={70} /><Dot x={mid} y={70} /><Dot x={R} y={70} />
      <T x={L} y={94} anchor="middle" c="d-note">code -128</T>
      <T x={mid} y={94} anchor="middle" c="d-note">code 0 = pixel 0</T>
      <T x={R} y={94} anchor="middle" c="d-note">code 127 = 1</T>
      <T x={(L + mid) / 2} y={60} anchor="middle" c="d-note">never used</T>
      <T x={L} y={140}>zero point -128, scale 1/255</T>
      <Wire hot d={`M${L} 180 H${R}`} />
      <Dot x={L} y={180} /><Dot x={R} y={180} />
      <T x={L} y={204} anchor="middle" c="d-note">-128 = pixel 0</T>
      <T x={R} y={204} anchor="middle" c="d-note">127 = 1</T>
    </Fig>
  );
}

export function SparseLayouts() {
  const w = ["0", "0", "37", "0", "0", "-12", "0", "90"];
  const cell = (x: number, y: number, v: string, hot: boolean, width = 46) => (
    <g key={`${x}-${y}`}>
      <rect className="d-box" x={x} y={y} width={width - 4} height={34} rx={6} style={hot ? { stroke: "var(--accent)" } : undefined} />
      <T x={x + (width - 4) / 2} y={y + 22} anchor="middle">{v}</T>
    </g>
  );
  return (
    <Fig w={620} h={250} label="Eight weights, three of them not zero. Dense storage takes 8 bytes. Values with positions takes 9 bytes. A bitmask plus values takes 4 bytes." caption="The same eight weights stored three ways. Only three of them aren't zero.">
      <T x={10} y={32}>dense</T>
      {w.map((v, i) => cell(130 + i * 46, 10, v, v !== "0"))}
      <T x={530} y={32} c="d-note">8 bytes</T>
      <T x={10} y={112}>positions</T>
      {[["37", "at 2"], ["-12", "at 5"], ["90", "at 7"]].map(([v, p], i) => (
        <g key={p}>
          {cell(130 + i * 130, 90, v, true)}
          {cell(176 + i * 130, 90, p, false, 76)}
        </g>
      ))}
      <T x={530} y={112} c="d-note">9 bytes</T>
      <T x={130} y={142} c="d-note">each pair: 1 byte of value, 2 bytes of position</T>
      <T x={10} y={197}>bitmask</T>
      {cell(130, 175, "00100101", false, 120)}
      {["37", "-12", "90"].map((v, i) => cell(260 + i * 46, 175, v, true))}
      <T x={530} y={197} c="d-note">4 bytes</T>
      <T x={130} y={228} c="d-note">one bit per weight, left to right: 1 means “a value follows”</T>
    </Fig>
  );
}
