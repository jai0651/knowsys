import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";

export { LeakyCell, RowToy, EnergyBill } from "./widgets";

export function CellDiagram() {
  return (
    <Fig w={520} h={230} label="A DRAM cell: a row wire controls one transistor, which connects a capacitor to a column wire" caption="One DRAM cell. The row wire works the switch. The column wire carries charge in or out.">
      <Wire d="M40 45 H480" />
      <T x={480} y={35} anchor="end" c="d-note">row wire</T>
      <Wire d="M100 20 V210" />
      <T x={92} y={205} anchor="end" c="d-note">column wire</T>
      <Wire d="M100 120 H200" />
      <Dot x={100} y={120} />
      <Box x={200} y={95} w={110} h={50} title="transistor" sub="a switch" />
      <Wire d="M255 45 V95" />
      <Dot x={255} y={45} />
      <Wire hot d="M310 120 H390 V140" />
      <Wire hot d="M360 140 H420" />
      <Wire hot d="M360 155 H420" />
      <Wire d="M390 155 V190" />
      <Wire d="M370 190 H410" />
      <T x={430} y={152}>capacitor</T>
      <T x={430} y={170} c="d-note">the bucket</T>
    </Fig>
  );
}

export function RowBufferDiagram() {
  const rows = ["01101001", "10110100", "00011110"];
  return (
    <Fig w={600} h={300} label="A grid of DRAM cells. Row 1 is switched on and all eight of its bits drop into the row buffer. One column is then picked from the buffer." caption="Row 1 is open: all of it now sits in the row buffer. Picking column 2 sends out one bit.">
      {rows.map((bits, r) => (
        <g key={r}>
          <T x={10} y={45 + r * 45} c="d-note">{`row ${r}`}</T>
          {bits.split("").map((b, c) => (
            <g key={c}>
              <rect className="d-box" x={70 + c * 55} y={28 + r * 45} width={40} height={28} rx={6} style={r === 1 ? { stroke: "var(--accent)", strokeWidth: 2.5 } : undefined} />
              <T x={90 + c * 55} y={47 + r * 45} anchor="middle">{r === 1 ? "?" : b}</T>
            </g>
          ))}
        </g>
      ))}
      <Wire hot d="M285 162 V190" />
      <Wire hot d="M279 182 L285 192 L291 182" />
      <T x={300} y={182} c="d-note">the whole row moves down</T>
      <T x={10} y={217} c="d-note">buffer</T>
      {rows[1].split("").map((b, c) => (
        <g key={c}>
          <rect className="d-box" x={70 + c * 55} y={200} width={40} height={28} rx={6} style={c === 2 ? { stroke: "var(--accent)", strokeWidth: 2.5 } : undefined} />
          <T x={90 + c * 55} y={219} anchor="middle">{b}</T>
        </g>
      ))}
      <Wire hot d="M200 228 V265" />
      <T x={200} y={288} anchor="middle">out: 1</T>
    </Fig>
  );
}

export function TimelineDiagram() {
  const px = 7; /* pixels per ns */
  const bar = (start: number, y: number, key: number) => (
    <g key={key}>
      <rect className="d-box" x={90 + start * px} y={y} width={27.5 * px} height={16} rx={4} />
      <rect x={90 + (start + 27.5) * px} y={y} width={2.5 * px} height={16} style={{ fill: "var(--accent)" }} />
    </g>
  );
  return (
    <Fig w={760} h={240} label="Top: three requests one after another take 90 nanoseconds. Bottom: three overlapping requests to different banks take 35 nanoseconds, with data arriving back to back." caption="Grey is waiting, green is data on the wires (2.5 ns). Three lines: 90 ns one at a time, 35 ns overlapped.">
      <T x={6} y={30} c="d-note">one at a time</T>
      {[0, 1, 2].map((i) => bar(i * 30, 20 + i * 22, i))}
      <T x={6} y={140} c="d-note">overlapped,</T>
      <T x={6} y={156} c="d-note">3 banks</T>
      {[0, 1, 2].map((i) => bar(i * 2.5, 130 + i * 22, i))}
      <Wire d="M90 205 H720" />
      {[0, 30, 60, 90].map((t) => (
        <g key={t}>
          <Wire d={`M${90 + t * px} 200 V210`} />
          <T x={90 + t * px} y={228} anchor="middle" c="d-note">{`${t} ns`}</T>
        </g>
      ))}
    </Fig>
  );
}

export function EnergyBars() {
  const items: [string, number, string][] = [
    ["32-bit integer add", 0.1, "0.1 pJ"],
    ["32-bit float multiply", 3.7, "3.7 pJ"],
    ["64 bits from 8 KB cache", 10, "10 pJ"],
    ["64 bits from 1 MB cache", 100, "100 pJ"],
    ["64 bits from DRAM", 1300, "1,300 pJ or more"],
  ];
  const x = (v: number) => 210 + (Math.log10(v) + 2) * 62;
  return (
    <Fig w={660} h={245} label="Energy on a log scale: integer add 0.1 picojoules, float multiply 3.7, 8 kilobyte cache 10, 1 megabyte cache 100, DRAM 1300 or more" caption="Horowitz, 45 nm. Careful: each step to the right on this scale is 10 times more, so the gaps are far bigger than they look.">
      {items.map(([name, v, label], i) => (
        <g key={name}>
          <T x={200} y={28 + i * 38} anchor="end" c="d-note">{name}</T>
          <rect x={210} y={14 + i * 38} width={x(v) - 210} height={20} rx={4} style={{ fill: i === 4 ? "var(--accent)" : "var(--dim)" }} />
          <T x={x(v) + 8} y={29 + i * 38} c="d-note">{label}</T>
        </g>
      ))}
      {[0.1, 1, 10, 100, 1000].map((v) => <T key={v} x={x(v)} y={220} anchor="middle" c="d-note">{v.toLocaleString("en-US")}</T>)}
      <T x={210} y={238} c="d-note">picojoules</T>
    </Fig>
  );
}
