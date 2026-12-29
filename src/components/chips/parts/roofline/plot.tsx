/* One log-log roofline plot, used by the still diagram and the explorer. */
import { Wire, T } from "@/components/chips/diagrams";

const X0 = -6, X1 = 8, Y0 = -4, Y1 = 8; // powers of two on each axis
export const px = (i: number) => 70 + ((Math.log2(i) - X0) / (X1 - X0)) * 540;
export const py = (r: number) => 270 - ((Math.log2(r) - Y0) / (Y1 - Y0)) * 250;

export function Plot({ peak, bw }: { peak: number; bw: number }) {
  const lo = 2 ** X0, hi = 2 ** X1, ridge = peak / bw;
  return (
    <g>
      <Wire d="M70 20 V270 H610" />
      {[1 / 64, 1 / 16, 1 / 4, 1, 4, 16, 64, 256].map((v) => (
        <T key={v} x={px(v)} y={287} anchor="middle" c="d-note">{v < 1 ? `1/${1 / v}` : v}</T>
      ))}
      {[0.25, 1, 4, 16, 64, 256].map((v) => (
        <T key={v} x={62} y={py(v) + 4} anchor="end" c="d-note">{v}</T>
      ))}
      <T x={340} y={308} anchor="middle" c="d-note">arithmetic intensity (FLOP per byte)</T>
      <T x={70} y={12} anchor="middle" c="d-note">GFLOP/s</T>
      <Wire hot d={`M${px(lo)} ${py(bw * lo)} L${px(ridge)} ${py(peak)} L${px(hi)} ${py(peak)}`} />
      <path className="d-wire" strokeDasharray="4 4" d={`M${px(ridge)} ${py(peak)} V270`} />
    </g>
  );
}
