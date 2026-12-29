import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";

export { SlideWindow, TogetherToy } from "./widgets";

export function TwoLayers() {
  const inY = [40, 75, 110, 145, 180];
  return (
    <Fig w={640} h={230} label="On the left, every input has its own wire to every score, each wire with its own weight. On the right, one set of weights is used on one patch of the picture, then the same set is used again on the next patch." caption="Left: a weight for every wire, each used once. Right: the two patches share the same weights (in green).">
      <T x={130} y={18} anchor="middle" c="d-note">digit layer</T>
      {inY.map((y) => [75, 145].map((o) => <Wire key={`${y}-${o}`} d={`M60 ${y} L200 ${o}`} />))}
      {inY.map((y) => <Dot key={y} x={60} y={y} />)}
      {[75, 145].map((o) => <Dot key={o} x={200} y={o} />)}
      <T x={60} y={215} anchor="middle" c="d-note">pixels</T>
      <T x={200} y={215} anchor="middle" c="d-note">scores</T>
      <T x={480} y={18} anchor="middle" c="d-note">window layer</T>
      {inY.map((y) => <Dot key={y} x={390} y={y} />)}
      {[75, 145].map((o) => <Dot key={o} x={580} y={o} />)}
      <Wire d="M390 40 L450 75 M390 75 L450 75 M390 110 L450 75" />
      <Wire d="M390 110 L450 145 M390 145 L450 145 M390 180 L450 145" />
      <Box x={450} y={55} w={80} h={40} title="weights" />
      <Box x={450} y={125} w={80} h={40} title="weights" />
      <Wire hot d="M490 95 V125" />
      <T x={498} y={114} c="d-note">same ones</T>
      <Wire d="M530 75 H580 M530 145 H580" />
      <T x={390} y={215} anchor="middle" c="d-note">pixels</T>
      <T x={580} y={215} anchor="middle" c="d-note">outputs</T>
    </Fig>
  );
}

export function TokenLayer() {
  return (
    <Fig w={640} h={190} label="Token lists go into attention, where tokens look at each other, then into the feed-forward part, where each token is handled alone, and come out the same size" caption="One transformer layer in GPT-2 small. The counts are its weights, leaving out a few small extras.">
      <T x={50} y={70} anchor="middle" c="d-note">token lists</T>
      <Wire d="M10 85 H110" />
      <Box x={110} y={45} w={180} h={80} title="attention" sub="tokens look back" />
      <Wire d="M290 85 H350" />
      <Box x={350} y={45} w={180} h={80} title="feed-forward" sub="each token alone" />
      <Wire d="M530 85 H630" />
      <T x={585} y={70} anchor="middle" c="d-note">new lists</T>
      <T x={200} y={155} anchor="middle">2,359,296</T>
      <T x={440} y={155} anchor="middle">4,718,592</T>
      <T x={320} y={180} anchor="middle" c="d-note">weights</T>
    </Fig>
  );
}

export function TwoWaits() {
  return (
    <Fig w={620} h={150} label="For writing one token on the made-up chip, moving the numbers takes about 5.7 milliseconds and the arithmetic about 0.28 milliseconds" caption="Writing one token on our made-up chip. The bar lengths are to scale.">
      <T x={10} y={45}>moving bytes</T>
      <rect x={140} y={28} width={400} height={24} rx={4} style={{ fill: "var(--accent)" }} />
      <T x={548} y={45}>5.7 ms</T>
      <T x={10} y={105}>arithmetic</T>
      <rect x={140} y={88} width={20} height={24} rx={4} style={{ fill: "var(--dim)" }} />
      <T x={170} y={105}>0.28 ms</T>
    </Fig>
  );
}
