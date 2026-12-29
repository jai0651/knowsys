"use client";

import { useState } from "react";

/* The 28 x 28 picture, with one 3 x 3 window that visits all 784 places. */
export function SlideWindow() {
  const [n, setN] = useState(1); // places visited
  const x = (n - 1) % 28, y = Math.floor((n - 1) / 28);
  return (
    <div className="box">
      <div className="box-label">Try it: move the small layer&apos;s window</div>
      <div className="digit">
        <svg viewBox="-1 -1 30 30" role="img" aria-label={`A 3 by 3 window centred on row ${y + 1}, column ${x + 1} of a 28 by 28 picture.`}>
          {Array.from({ length: 784 }, (_, i) => (
            <rect key={i} x={i % 28} y={Math.floor(i / 28)} width={0.92} height={0.92} className={i < n ? "dot-seen" : "dot-blank"} />
          ))}
          <rect x={x - 1} y={y - 1} width={3} height={3} style={{ fill: "none", stroke: "var(--accent)", strokeWidth: 0.45 }} />
        </svg>
        <dl>
          <dt>weights stored</dt><dd>72</dd>
          <dt>places visited</dt><dd>{n} of 784</dd>
          <dt>multiply-adds so far</dt><dd className="total">{(n * 72).toLocaleString("en-US")}</dd>
        </dl>
      </div>
      <div className="row center">
        <button className="btn primary" disabled={n === 784} onClick={() => setN(n + 1)}>Move one place</button>
        <button className="btn" disabled={n === 784} onClick={() => setN(Math.min(784, n + 28))}>Move down a row</button>
        <button className="btn" disabled={n === 784} onClick={() => setN(784)}>Finish</button>
        <button className="btn" onClick={() => setN(1)}>Reset</button>
      </div>
      <p className="dim center-text">There are 8 windows of 9 weights each. They move together, so one is drawn.</p>
    </div>
  );
}

/* GPT-2 small, one layer: how much arithmetic each loaded weight byte pays for. */
export function TogetherToy() {
  const [n, setN] = useState(1);
  const weights = 7_077_888;
  const macs = n * weights + 768 * n * (n + 1);
  const perByte = (2 * macs) / (weights * 4);
  return (
    <div className="box">
      <div className="box-label">Try it: load the weights once, use them for more tokens</div>
      <div className="row center">
        {[1, 4, 16, 256, 1024].map((v) => (
          <button key={v} className={v === n ? "btn good" : "btn"} aria-pressed={v === n} onClick={() => setN(v)}>{v} token{v > 1 ? "s" : ""}</button>
        ))}
      </div>
      <p className="center-text" aria-live="polite">
        Weight bytes read: <b>28.3 MB</b><br />
        Multiply-adds: <b>{(macs / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 })} million</b><br />
        FLOPs for each byte read: <b>{perByte < 10 ? perByte.toFixed(1) : Math.round(perByte)}</b>
      </p>
      <p className="dim center-text">One layer. Only the weight bytes are counted.</p>
    </div>
  );
}
