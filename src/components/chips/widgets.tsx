"use client";

import { useEffect, useState, type ReactNode } from "react";

export function Guess({ question, options, answer, why }: { question: string; options: string[]; answer: number; why: string }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="box">
      <div className="box-label">Your guess</div>
      <p className="q">{question}</p>
      <div className="row">
        {options.map((o, i) => (
          <button key={o} className={pick === null ? "btn" : i === answer ? "btn good" : i === pick ? "btn bad" : "btn"} onClick={() => setPick(i)}>
            {o}
          </button>
        ))}
      </div>
      {pick !== null && (
        <p className="after">
          <b>{pick === answer ? "Yes." : "Not quite."}</b> {why}
        </p>
      )}
    </div>
  );
}

function Bit({ on, label, onClick }: { on: number; label: string; onClick?: () => void }) {
  return (
    <span className="bit-wrap">
      <span className="bit-label">{label}</span>
      {onClick ? (
        <button className={on ? "bit on" : "bit"} onClick={onClick} aria-label={`${label} is ${on}. Flip it.`}>{on}</button>
      ) : (
        <span className={on ? "bit on out" : "bit out"}>{on}</span>
      )}
    </span>
  );
}

export function HalfAdderToy() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  return (
    <div className="box">
      <div className="box-label">Try it: click a and b</div>
      <div className="row center">
        <Bit label="a" on={a} onClick={() => setA(1 - a)} />
        <Bit label="b" on={b} onClick={() => setB(1 - b)} />
        <span className="arrow">→</span>
        <Bit label="carry" on={a & b} />
        <Bit label="sum" on={a ^ b} />
      </div>
      <p className="after center-text">{a} + {b} = {a + b}</p>
    </div>
  );
}

/* Every gate reads the values from the step before, so each gate costs one step. */
type State = { p: number[]; g: number[]; s: number[]; t: number[]; c: number[] };
const zero = (): State => ({ p: [0, 0, 0, 0], g: [0, 0, 0, 0], s: [0, 0, 0, 0], t: [0, 0, 0, 0], c: [0, 0, 0, 0] });
const bitsOf = (n: number) => [0, 1, 2, 3].map((i) => (n >> i) & 1);

function tick(x: State, a: number, b: number): State {
  const A = bitsOf(a), B = bitsOf(b);
  const cin = (i: number) => (i === 0 ? 0 : x.c[i - 1]);
  return {
    p: A.map((v, i) => v ^ B[i]),
    g: A.map((v, i) => v & B[i]),
    s: x.p.map((v, i) => v ^ cin(i)),
    t: x.p.map((v, i) => v & cin(i)),
    c: x.g.map((v, i) => v | x.t[i]),
  };
}

export function RippleStepper() {
  const [a, setA] = useState(15);
  const [b, setB] = useState(1);
  const [step, setStep] = useState(0);
  let state = zero();
  for (let i = 0; i < step; i++) state = tick(state, a, b);
  const out = state.s.reduce((n, v, i) => n + (v << i), 0) + (state.c[3] << 4);
  const done = out === a + b && JSON.stringify(tick(state, a, b)) === JSON.stringify(state);
  const change = (set: (n: number) => void, n: number) => { set(n); setStep(0); };

  return (
    <div className="box">
      <div className="box-label">Step through the adder</div>
      <div className="row">
        {([["a", a, setA], ["b", b, setB]] as const).map(([name, val, set]) => (
          <label key={name} className="num">
            {name} = <select value={val} onChange={(e) => change(set, Number(e.target.value))}>
              {Array.from({ length: 16 }, (_, n) => <option key={n} value={n}>{n} ({n.toString(2).padStart(4, "0")})</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="columns">
        <div className="col head"><span>5th bit</span><Bit label="" on={state.c[3]} /></div>
        {[3, 2, 1, 0].map((i) => (
          <div className="col" key={i}>
            <span>column {2 ** i}</span>
            <span className="dim">a {bitsOf(a)[i]} · b {bitsOf(b)[i]}</span>
            <span className={i > 0 && state.c[i - 1] ? "carry on" : "carry"}>carry in {i === 0 ? 0 : state.c[i - 1]}</span>
            <Bit label="sum" on={state.s[i]} />
          </div>
        ))}
      </div>
      <p className="after center-text" aria-live="polite">
        Step {step}. Output reads <b>{out}</b>. Correct answer: {a + b}. {step > 0 && done ? "The wires have stopped changing." : ""}
      </p>
      <div className="row center">
        <button className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        <button className="btn primary" disabled={step > 0 && done} onClick={() => setStep(step + 1)}>Next step</button>
        <button className="btn" onClick={() => setStep(0)}>Reset</button>
      </div>
    </div>
  );
}

const DAY = 86_400_000;
type Mem = Record<string, { due: number; gap: number }>;

export function Recall({ cards }: { cards: [string, string][] }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [mem, setMem] = useState<Mem>({});
  useEffect(() => { try { setMem(JSON.parse(localStorage.getItem("kc-recall") ?? "{}")); } catch {} }, []);

  function grade(q: string, got: boolean) {
    const gap = got ? Math.max(1, (mem[q]?.gap ?? 0) * 3) : 0;
    const next = { ...mem, [q]: { gap, due: Date.now() + gap * DAY } };
    setMem(next);
    localStorage.setItem("kc-recall", JSON.stringify(next));
  }

  return (
    <div className="cards">
      {cards.map(([q, a], i) => {
        const m = mem[q];
        const waiting = m && m.due > Date.now();
        return (
          <div className="box" key={q}>
            <p className="q">{q}</p>
            {open[i] ? (
              <>
                <p>{a}</p>
                <div className="row">
                  <button className="btn good" onClick={() => { grade(q, true); setOpen({ ...open, [i]: false }); }}>I had it</button>
                  <button className="btn bad" onClick={() => { grade(q, false); setOpen({ ...open, [i]: false }); }}>I missed it</button>
                </div>
              </>
            ) : (
              <div className="row">
                <button className="btn" onClick={() => setOpen({ ...open, [i]: true })}>Show answer</button>
                {waiting && <span className="dim">Back in {Math.ceil((m.due - Date.now()) / DAY)} day(s)</span>}
                {m && !waiting && <span className="due">Due for review</span>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* "I got lost here" — a mark on any paragraph, collected at the end of the page. */
const LOST = "kc-lost";
const lostKey = () => `${LOST}:${location.pathname}`;
const readLost = (): string[] => { try { return JSON.parse(localStorage.getItem(lostKey()) ?? "[]"); } catch { return []; } };
function writeLost(v: string[]) {
  localStorage.setItem(lostKey(), JSON.stringify(v));
  window.dispatchEvent(new Event(LOST));
}
function useLost() {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    const load = () => setList(readLost());
    load();
    window.addEventListener(LOST, load);
    return () => window.removeEventListener(LOST, load);
  }, []);
  return list;
}

export function Para({ children }: { children?: ReactNode }) {
  const list = useLost();
  const [el, setEl] = useState<HTMLParagraphElement | null>(null);
  const text = el?.textContent ?? "";
  const marked = text !== "" && list.includes(text);
  return (
    <div className={marked ? "para marked" : "para"}>
      <p ref={setEl}>{children}</p>
      <button className="lost" title="I got lost here" aria-label="I got lost here" aria-pressed={marked}
        onClick={() => writeLost(marked ? list.filter((t) => t !== text) : [...list, text])} />
    </div>
  );
}

export function LostList() {
  const list = useLost();
  const [copied, setCopied] = useState(false);
  if (!list.length) return <p className="dim">Stuck on a paragraph? Press the <b>?</b> beside it. Your marks collect here.</p>;
  return (
    <div className="box">
      <div className="box-label">Places you got lost ({list.length})</div>
      <ul>{list.map((t) => <li key={t}>{t.slice(0, 90)}…</li>)}</ul>
      <div className="row">
        <button className="btn primary" onClick={() => navigator.clipboard.writeText(`I got lost here (${location.pathname}):\n\n` + list.join("\n\n")).then(() => setCopied(true))}>
          {copied ? "Copied" : "Copy my list"}
        </button>
        <button className="btn" onClick={() => writeLost([])}>Clear</button>
      </div>
    </div>
  );
}

/* A 28 x 28 picture of a 7, scored one dot at a time. The learned numbers are made up. */
const SEVEN = Array.from({ length: 784 }, (_, i) => {
  const x = i % 28, y = Math.floor(i / 28);
  const bar = y >= 5 && y <= 7 && x >= 7 && x <= 20;
  const stem = y > 7 && y <= 23 && Math.abs(x - (19 - (y - 7) * 0.5)) <= 1.4;
  return bar || stem ? 1 : 0;
});

export function DigitSum() {
  const [n, setN] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setN((v) => Math.min(784, v + 4)), 30);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => { if (n >= 784) setRunning(false); }, [n]);
  const total = SEVEN.slice(0, n).reduce((sum: number, v) => sum + v * 2, 0);

  return (
    <div className="box">
      <div className="box-label">Watch the job: is this a 7?</div>
      <div className="digit">
        <svg viewBox="0 0 28 28" role="img" aria-label={`A handwritten 7 made of dots. ${n} of 784 dots visited.`}>
          {SEVEN.map((v, i) => (
            <rect key={i} x={i % 28} y={Math.floor(i / 28)} width={0.92} height={0.92}
              className={v ? (i < n ? "dot-done" : "dot-ink") : i < n ? "dot-seen" : "dot-blank"} />
          ))}
        </svg>
        <dl>
          <dt>dots visited</dt><dd>{n} of 784</dd>
          <dt>running total</dt><dd className="total">{total}</dd>
        </dl>
      </div>
      <div className="row center">
        <button className="btn primary" disabled={running} onClick={() => { if (n >= 784) setN(0); setRunning(true); }}>
          {n >= 784 ? "Watch again" : "Start adding"}
        </button>
      </div>
      <p className="dim center-text">The learned numbers here are made up to show the idea: 2 on every inked dot.</p>
    </div>
  );
}
