import { Fig, Box, Wire, T } from "@/components/chips/diagrams";

export { PotTimeline, WarpBranch } from "./widgets";

export function ThreadMap() {
  return (
    <Fig w={620} h={285} label="784 threads form one block. The block is placed on one core, which cuts it into 25 warps of up to 32 threads" caption="One digit's score: one block, on one core, cut into warps. Ten digits would be ten blocks.">
      <Box x={185} y={10} w={250} h={54} title="one block" sub="784 threads, one per pixel" />
      <Wire hot d="M310 64 V92" />
      <rect className="d-box" x={20} y={92} width={580} height={180} rx={12} />
      <T x={36} y={115} c="d-title">one core</T>
      <Box x={40} y={128} w={110} h={54} title="warp 0" sub="threads 0-31" />
      <Box x={160} y={128} w={110} h={54} title="warp 1" sub="threads 32-63" />
      <T x={305} y={160} anchor="middle">…</T>
      <Box x={340} y={128} w={130} h={54} title="warp 24" sub="threads 768-783" />
      <Box x={40} y={200} w={430} h={54} title="32 lanes" sub="one warp's instruction runs here at a time" />
      <Box x={485} y={128} w={100} h={126} title="shared" sub="memory" />
    </Fig>
  );
}

export function WarpSwitch() {
  const rows = [
    { name: "warp 0", work: [0, 3] },
    { name: "warp 1", work: [1, 4] },
    { name: "warp 2", work: [2, 5] },
  ];
  const x = (t: number) => 80 + t * 80;
  return (
    <Fig w={580} h={175} label="Three warps take turns on one set of lanes. While one waits for memory, the next one runs" caption="Green: the warp is using the lanes. Dashed line: it's waiting for memory. Read down any column and only one warp is green.">
      {rows.map((r, i) => {
        const y = 20 + i * 45;
        return (
          <g key={r.name}>
            <T x={65} y={y + 19} anchor="end" c="d-note">{r.name}</T>
            <path className="d-wire" strokeDasharray="4 5" d={`M${x(r.work[0] + 1)} ${y + 15} H${x(r.work[1])}`} />
            {r.work.map((t, k) => (
              <g key={t}>
                <rect x={x(t)} y={y} width={76} height={30} rx={7} style={{ fill: "var(--accent)" }} />
                <text x={x(t) + 38} y={y + 20} textAnchor="middle" style={{ fill: "var(--on-accent)", fontSize: 13 }}>{k ? "add" : "ask"}</text>
              </g>
            ))}
          </g>
        );
      })}
      <Wire d="M80 160 H555" />
      <T x={576} y={165} anchor="end" c="d-note">time</T>
    </Fig>
  );
}

export function SumTree() {
  const levels = [
    [3, 1, 4, 1, 5, 9, 2, 6],
    [4, 5, 14, 8],
    [9, 22],
    [31],
  ];
  const cx = (l: number, i: number) => 130 + (i + 0.5) * (480 / levels[l].length);
  return (
    <Fig w={620} h={270} label="Eight numbers are added in pairs to give four, then two, then one total of 31" caption="Eight numbers, three rounds. All the additions in one row happen at the same time.">
      {levels.map((vals, l) => (
        <g key={l}>
          <T x={10} y={35 + l * 70} c="d-note">{l === 0 ? "start" : `after round ${l}`}</T>
          {vals.map((v, i) => (
            <g key={i}>
              {l > 0 && [2 * i, 2 * i + 1].map((c) => <Wire key={c} d={`M${cx(l - 1, c)} ${48 + (l - 1) * 70} L${cx(l, i)} ${14 + l * 70}`} />)}
              <rect className="d-box" x={cx(l, i) - 24} y={14 + l * 70} width={48} height={34} rx={8} />
              <T x={cx(l, i)} y={36 + l * 70} anchor="middle">{v}</T>
            </g>
          ))}
        </g>
      ))}
    </Fig>
  );
}
