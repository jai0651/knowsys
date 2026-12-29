import { Fig, Box, Wire, Dot, T } from "@/components/chips/diagrams";

export { YouAreTheBoss, FsmStepper, StateDiagram } from "./widgets";

export function DatapathDiagram() {
  return (
    <Fig w={660} h={230} label="A counter gives a position to a box of values. The value goes into an adder, whose result is stored in the total register and fed back. The controller's clear and add wires go into the counter and the total."
      caption="The part that does the work. The green wires are its orders, and they have to come from somewhere.">
      <Box x={20} y={80} w={120} h={60} title="counter" sub="position i" />
      <Box x={185} y={80} w={120} h={60} title="values" sub="value at i" />
      <Box x={360} y={80} w={90} h={60} title="adder" />
      <Box x={520} y={80} w={120} h={60} title="total" sub="register" />
      <Wire d="M140 110 H185" />
      <Wire d="M305 110 H360" />
      <Wire d="M450 110 H520" />
      <Wire d="M580 140 V175 H405 V140" />
      <T x={492} y={192} anchor="middle" c="d-note">old total goes back in</T>
      <Wire hot d="M60 40 V80" />
      <Wire hot d="M100 40 V80" />
      <Wire hot d="M560 40 V80" />
      <Wire hot d="M600 40 V80" />
      <T x={60} y={30} anchor="middle" c="d-note">clear</T>
      <T x={100} y={30} anchor="middle" c="d-note">add</T>
      <T x={560} y={30} anchor="middle" c="d-note">clear</T>
      <T x={600} y={30} anchor="middle" c="d-note">add</T>
      <Wire d="M80 140 V205 H150" />
      <T x={158} y={210} c="d-note">last (1 when i = 783)</T>
    </Fig>
  );
}

export function ControllerDiagram() {
  return (
    <Fig w={660} h={220} label="The next-state gates read the current state, start and last, and feed the state register. The output gates read the state and drive clear, add and done."
      caption="The controller. Follow the loop on the left: the state goes out of the register, through some gates, and back in for the next tick.">
      <T x={10} y={55}>start</T>
      <T x={10} y={95}>last</T>
      <Wire d="M52 50 H110" />
      <Wire d="M45 90 H110" />
      <Box x={110} y={35} w={130} h={75} title="next-state" sub="gates" />
      <Box x={300} y={35} w={120} h={75} title="state" sub="2-bit register" />
      <Box x={480} y={35} w={100} h={75} title="output" sub="gates" />
      <Wire d="M240 72 H300" />
      <T x={270} y={64} anchor="middle" c="d-note">next</T>
      <Wire d="M420 72 H480" />
      <Dot x={450} y={72} />
      <Wire d="M450 72 V150 H175 V110" />
      <T x={312} y={168} anchor="middle" c="d-note">current state</T>
      <Wire hot d="M580 50 H615" />
      <Wire hot d="M580 72 H615" />
      <Wire hot d="M580 94 H615" />
      <T x={620} y={55} c="d-note">clear</T>
      <T x={620} y={77} c="d-note">add</T>
      <T x={620} y={99} c="d-note">done</T>
    </Fig>
  );
}
