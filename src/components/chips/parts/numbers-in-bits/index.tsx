import { Fig, Wire, T } from "@/components/chips/diagrams";

export { SwitchBoard, SignedSwitches, AddInt8 } from "./widgets";

export function PlaceValues() {
  const worth = [128, 64, 32, 16, 8, 4, 2, 1];
  const bits = "01001001";
  return (
    <Fig w={520} h={170} label="The pattern 01001001 under column values 128 down to 1. The columns worth 64, 8 and 1 are on, which makes 73." caption="Each column is worth twice the one on its right. Add up only the columns that hold a 1.">
      {worth.map((v, i) => {
        const x = 20 + i * 60;
        const on = bits[i] === "1";
        return (
          <g key={v}>
            <T x={x + 26} y={20} anchor="middle" c="d-note">{v}</T>
            <rect className="d-box" x={x} y={32} width={52} height={52} rx={8} style={on ? { stroke: "var(--accent)", strokeWidth: 3 } : undefined} />
            <T x={x + 26} y={68} anchor="middle" c="d-big">{bits[i]}</T>
            {on && <Wire hot d={`M${x + 26} 84 V112`} />}
            {on && <T x={x + 26} y={130} anchor="middle">{v}</T>}
          </g>
        );
      })}
      <T x={260} y={160} anchor="middle">64 + 8 + 1 = 73</T>
    </Fig>
  );
}

export function NumberWheel() {
  const at = (i: number, r: number) => {
    const t = (i / 16) * 2 * Math.PI - Math.PI / 2;
    return { x: +(220 + r * Math.cos(t)).toFixed(1), y: +(190 + r * Math.sin(t)).toFixed(1) };
  };
  return (
    <Fig w={440} h={380} label="Sixteen 4-bit patterns around a circle. Outside each is its plain value from 0 to 15, inside is its signed value from -8 to 7." caption="All 16 patterns of 4 bits. Outer number: every column counts as positive. Inner green number: the left column counts as -8.">
      <circle cx={220} cy={190} r={125} className="d-wire" />
      {Array.from({ length: 16 }, (_, i) => {
        const p = at(i, 125), out = at(i, 168), inn = at(i, 90);
        return (
          <g key={i}>
            <rect className="d-box" x={p.x - 24} y={p.y - 12} width={48} height={24} rx={6} />
            <T x={p.x} y={p.y + 5} anchor="middle">{i.toString(2).padStart(4, "0")}</T>
            <T x={out.x} y={out.y + 4} anchor="middle" c="d-note">{i}</T>
            <T x={inn.x} y={inn.y + 6} anchor="middle" c="d-carry">{i < 8 ? i : i - 16}</T>
          </g>
        );
      })}
      <T x={220} y={186} anchor="middle" c="d-note">clockwise</T>
      <T x={220} y={204} anchor="middle" c="d-note">adds 1</T>
    </Fig>
  );
}

export function FloatLayout() {
  const parts = [
    { x: 10, w: 70, name: "sign", size: "1 bit", bits: "0", says: "positive" },
    { x: 90, w: 190, name: "exponent", size: "8 bits", bits: "01111110", says: "halve once" },
    { x: 290, w: 340, name: "digits", size: "23 bits", bits: "01110101110000101001000", says: "1.46 (nearly)" },
  ];
  return (
    <Fig w={640} h={130} label="The 32 bits of 0.73: one sign bit, eight exponent bits, twenty-three digit bits" caption="0.73 as a 32-bit floating point number. It reads as: positive, 1.46, halved once.">
      {parts.map((p) => (
        <g key={p.name}>
          <T x={p.x + p.w / 2} y={20} anchor="middle" c="d-title">{p.name}</T>
          <T x={p.x + p.w / 2} y={38} anchor="middle" c="d-note">{p.size}</T>
          <rect className="d-box" x={p.x} y={48} width={p.w} height={40} rx={8} />
          <T x={p.x + p.w / 2} y={73} anchor="middle">{p.bits}</T>
          <T x={p.x + p.w / 2} y={112} anchor="middle">{p.says}</T>
        </g>
      ))}
    </Fig>
  );
}
