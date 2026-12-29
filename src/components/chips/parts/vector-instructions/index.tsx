import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { VecRace, LaneCounter } from "./widgets";

export function LaneRegister() {
  const rows = [
    { y: 34, n: 1, label: "one 128-bit number" },
    { y: 96, n: 4, label: "four lanes of 32 bits" },
    { y: 158, n: 16, label: "sixteen lanes of 8 bits" },
  ];
  return (
    <Fig w={520} h={205} label="The same 128-bit register read as one number, as four 32-bit lanes, or as sixteen 8-bit lanes" caption="The same 128 bits, sliced three ways. Narrower numbers mean more lanes.">
      {rows.map((r) => (
        <g key={r.n}>
          <T x={20} y={r.y - 9} c="d-note">{r.label}</T>
          {Array.from({ length: r.n }, (_, i) => (
            <rect key={i} className="d-box" x={20 + (480 / r.n) * i} y={r.y} width={480 / r.n} height={34} />
          ))}
        </g>
      ))}
    </Fig>
  );
}

export function CutCarry() {
  return (
    <Fig w={620} h={170} label="Four 8-bit adders in a row. A switch between neighbours either passes the carry along or blocks it" caption="Open the three switches and this is four small adders. Close them and it's one 32-bit adder.">
      {[3, 2, 1, 0].map((lane, i) => {
        const x = 20 + i * 155;
        return (
          <g key={lane}>
            <Box x={x} y={50} w={110} h={60} title="8-bit adder" sub={`lane ${lane}`} />
            <Wire d={`M${x + 55} 25 V50`} />
            <Wire d={`M${x + 55} 110 V135`} />
            <T x={x + 55} y={18} anchor="middle" c="d-note">inputs</T>
            <T x={x + 55} y={152} anchor="middle" c="d-note">sum</T>
            {i < 3 && (
              <g>
                <Wire hot d={`M${x + 155} 80 H${x + 143}`} />
                <Wire hot d={`M${x + 122} 80 H${x + 110}`} />
                <Wire hot d={`M${x + 143} 80 L${x + 125} 66`} />
                <T x={x + 132} y={100} anchor="middle" c="d-note">carry</T>
              </g>
            )}
          </g>
        );
      })}
    </Fig>
  );
}

export function RunningTotals() {
  return (
    <Fig w={540} h={270} label="Four lanes each keep a running total over every fourth pixel. After the loop the four totals are added into one" caption="Each lane adds up its own quarter of the picture. The four totals meet only once, at the end.">
      {[0, 1, 2, 3].map((i) => {
        const x = 15 + i * 132;
        return (
          <g key={i}>
            <T x={x + 57} y={18} anchor="middle" c="d-note">lane {i}</T>
            <Box x={x} y={28} w={114} h={52} title={`pixels ${i}, ${i + 4}, ${i + 8}`} sub="and so on" />
            <Wire d={`M${x + 57} 80 V105`} />
            <Box x={x} y={105} w={114} h={44} title={`total ${i}`} />
            <Wire hot d={`M${x + 57} 149 V175 H270 V200`} />
          </g>
        );
      })}
      <Box x={185} y={200} w={170} h={55} title="the score" sub="one last sum" />
    </Fig>
  );
}

export function MaskLanes() {
  const rows: [string, (string | number)[]][] = [
    ["pixel", [12, 200, 131, 90]],
    ["above 128?", [0, 1, 1, 0]],
    ["count so far", [5, 7, 2, 4]],
    ["new count", [5, 8, 3, 4]],
  ];
  return (
    <Fig w={480} h={210} label="A comparison gives 0 or 1 in each lane. Adding that to the counts raises only the lanes where the test was true" caption="Every lane does the same add. Lanes that failed the test add 0, so nothing changes there.">
      {rows.map(([name, vals], r) => (
        <g key={name}>
          <T x={110} y={38 + r * 48} anchor="end" c="d-note">{name}</T>
          {vals.map((v, i) => (
            <g key={i}>
              <rect className="d-box" x={130 + i * 84} y={14 + r * 48} width={76} height={36} rx={8} />
              <T x={168 + i * 84} y={38 + r * 48} anchor="middle">{v}</T>
            </g>
          ))}
        </g>
      ))}
    </Fig>
  );
}
