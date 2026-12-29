"use client";

import { useState } from "react";
import { T, Wire, Dot } from "@/components/chips/diagrams";

function Flip({ name, v, set }: { name: string; v: number; set: (n: number) => void }) {
  return (
    <span className="bit-wrap">
      <span className="bit-label">{name}</span>
      <button className={v ? "bit on" : "bit"} onClick={() => set(1 - v)} aria-label={`${name} is ${v}. Flip it.`}>{v}</button>
    </span>
  );
}

/* A switch drawn top to bottom, from y to y + 50. */
function Switch({ x, y, closed, label }: { x: number; y: number; closed: boolean; label: string }) {
  return (
    <g>
      <Wire hot={closed} d={closed ? `M${x} ${y} V${y + 50}` : `M${x} ${y + 50} L${x + 22} ${y + 8}`} />
      <Dot x={x} y={y} />
      <Dot x={x} y={y + 50} />
      <T x={x - 12} y={y + 23} anchor="end">{label}</T>
      <T x={x - 12} y={y + 40} anchor="end" c="d-note">{closed ? "closed" : "open"}</T>
    </g>
  );
}

export function LampPuzzle() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const lit = !(a && b);
  return (
    <div className="box">
      <div className="box-label">The puzzle: flip a and b and watch the lamp</div>
      <div className="row center">
        <Flip name="a" v={a} set={setA} />
        <Flip name="b" v={b} set={setB} />
        <span className="arrow">→</span>
        <svg width="70" height="70" viewBox="0 0 70 70" role="img" aria-label={lit ? "The lamp is lit" : "The lamp is dark"}>
          <circle cx="35" cy="35" r="24" style={{ fill: lit ? "var(--accent)" : "var(--bg)", stroke: "var(--dim)", strokeWidth: 2 }} />
        </svg>
      </div>
      <p className="after center-text" aria-live="polite">The lamp is <b>{lit ? "lit" : "dark"}</b>.</p>
    </div>
  );
}

export function InverterToy() {
  const [a, setA] = useState(0);
  return (
    <div className="box">
      <div className="box-label">Try it: flip the input</div>
      <div className="row center"><Flip name="a" v={a} set={setA} /></div>
      <div className="fig-scroll">
        <svg viewBox="0 0 320 240" style={{ maxWidth: 360, display: "block", margin: "0 auto" }} role="img"
          aria-label={`Inverter with input ${a}. The ${a ? "lower" : "upper"} switch is closed and the output is ${1 - a}.`}>
          <T x={150} y={18} anchor="middle" c="d-note">power (1)</T>
          <Wire d="M100 28 H200" />
          <Wire hot={!a} d="M150 28 V50" />
          <Switch x={150} y={50} closed={!a} label="pMOS" />
          <Wire hot d="M150 100 V140" />
          <Wire hot d="M150 120 H250" />
          <Dot x={150} y={120} />
          <T x={258} y={125}>out = {1 - a}</T>
          <Switch x={150} y={140} closed={!!a} label="nMOS" />
          <Wire hot={!!a} d="M150 190 V212" />
          <Wire d="M100 212 H200" />
          <T x={150} y={230} anchor="middle" c="d-note">ground (0)</T>
        </svg>
      </div>
      <p className="after center-text" aria-live="polite">
        The output is joined to <b>{a ? "ground" : "power"}</b>, so it reads <b>{1 - a}</b>.
      </p>
    </div>
  );
}

export function NandToy() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const out = a && b ? 0 : 1;
  return (
    <div className="box">
      <div className="box-label">Inside the lamp: four switches</div>
      <div className="row center">
        <Flip name="a" v={a} set={setA} />
        <Flip name="b" v={b} set={setB} />
      </div>
      <div className="fig-scroll">
        <svg viewBox="0 0 420 330" style={{ maxWidth: 460, minWidth: 320, display: "block", margin: "0 auto" }} role="img"
          aria-label={`NAND circuit with a = ${a} and b = ${b}. The output is ${out}.`}>
          <T x={210} y={18} anchor="middle" c="d-note">power (1)</T>
          <Wire d="M90 28 H330" />
          <Wire hot={!a} d="M140 28 V50" />
          <Wire hot={!b} d="M280 28 V50" />
          <Switch x={140} y={50} closed={!a} label="pMOS a" />
          <Switch x={280} y={50} closed={!b} label="pMOS b" />
          <Wire hot={!a} d="M140 100 V130 H210" />
          <Wire hot={!b} d="M280 100 V130 H210" />
          <Wire hot d="M210 130 H330" />
          <Dot x={210} y={130} />
          <T x={338} y={135}>out = {out}</T>
          <Wire hot={!!(a && b)} d="M210 130 V155" />
          <Switch x={210} y={155} closed={!!a} label="nMOS a" />
          <Wire hot={!!(a && b)} d="M210 205 V230" />
          <Switch x={210} y={230} closed={!!b} label="nMOS b" />
          <Wire hot={!!(a && b)} d="M210 280 V300" />
          <Wire d="M150 300 H270" />
          <T x={210} y={320} anchor="middle" c="d-note">ground (0)</T>
        </svg>
      </div>
      <p className="after center-text" aria-live="polite">
        {out
          ? "A top switch is closed, so power reaches the output. The path to ground is broken."
          : "Both bottom switches are closed, so the output is joined to ground. Both top switches are open."}
      </p>
    </div>
  );
}
