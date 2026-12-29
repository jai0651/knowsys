import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";

export { LaneFeeder, LateStepper } from "./widgets";

export function AcceleratorDiagram() {
  const lane = (y: number, name: string) => (
    <g key={name}>
      <Box x={20} y={y} w={140} h={48} title="weights" sub={`for digit ${name}`} />
      <Box x={260} y={y} w={140} h={48} title={`lane ${name}`} sub="× and +" />
      <Wire d={`M160 ${y + 24} H260`} />
      <Wire d={`M400 ${y + 24} H480`} />
      <Wire hot d={`M215 ${y + 12} H260`} />
      <Dot x={215} y={y + 12} />
    </g>
  );
  return (
    <Fig w={640} h={310} label="One pixel memory sends the same pixel to ten lanes. Each lane has its own weight memory. The ten totals go into a picker that outputs the winning digit."
      caption="Follow the green wire: one pixel goes to every lane. Each lane gets its own weight. Lanes 2 to 8 are left out of the drawing.">
      <Box x={145} y={10} w={140} h={48} title="pixel memory" />
      <Wire hot d="M215 58 V237" />
      {lane(80, "0")}
      {lane(150, "1")}
      <T x={330} y={218} anchor="middle" c="d-title">. . .</T>
      {lane(225, "9")}
      <Box x={480} y={80} w={90} h={193} title="picker" sub="largest?" />
      <Wire d="M570 176 H600" />
      <T x={605} y={181}>7</T>
      <T x={320} y={298} anchor="middle" c="d-note">A controller (not drawn) sends the address, clear and add.</T>
    </Fig>
  );
}

export function TileDiagram() {
  return (
    <Fig w={640} h={220} label="Outside memory holds ten blocks of weights. One block at a time is copied into the small on-chip weight memory, which feeds the ten lanes."
      caption="Ten tiles wait outside. The chip holds one at a time, and the second one is on its way in.">
      <T x={125} y={20} anchor="middle" c="d-note">outside memory: 100 answers&apos; weights</T>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 20 + (i % 2) * 110;
        const y = 32 + Math.floor(i / 2) * 36;
        return (
          <g key={i}>
            <rect className="d-box" x={x} y={y} width={100} height={28} rx={6} />
            <T x={x + 50} y={y + 19} anchor="middle" c={i === 1 ? "d-title" : "d-note"}>tile {i + 1}</T>
          </g>
        );
      })}
      <Box x={320} y={80} w={130} h={60} title="weight memory" sub="holds 1 tile" />
      <Box x={520} y={80} w={100} h={60} title="10 lanes" />
      <Wire hot d="M230 46 H275 V110 H320" />
      <T x={282} y={165} anchor="middle" c="d-note">slow: 4 bytes a tick</T>
      <Wire d="M450 110 H520" />
      <T x={485} y={165} anchor="middle" c="d-note">10 bytes a tick</T>
    </Fig>
  );
}
