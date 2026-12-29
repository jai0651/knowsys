"use client";

import { useState } from "react";

/* TPU v1 ceiling: 65,536 multipliers at 700 MHz, weights arriving at 34 billion bytes a second (Jouppi et al. 2017). */
const PEAK = 65536 * 700e6;
const BYTES = 34e9;
const CHOICES = [
  [1, "1: our digit program, one picture at a time"],
  [10, "10"],
  [200, "200: Google's MLP0"],
  [1350, "1,350"],
  [2888, "2,888: Google's CNN0"],
] as const;

export function FeedTheGrid() {
  const [uses, setUses] = useState<number>(1);
  const rate = Math.min(PEAK, BYTES * uses);
  const share = rate / PEAK;
  const lit = Math.max(1, Math.round(share * 256));
  return (
    <div className="box">
      <div className="box-label">Try it: feed the multipliers</div>
      <p className="q">How many times do we use each weight byte after fetching it?</p>
      <div className="row">
        {CHOICES.map(([n, label]) => (
          <button key={n} className={n === uses ? "btn primary" : "btn"} aria-pressed={n === uses} onClick={() => setUses(n)}>{label}</button>
        ))}
      </div>
      <svg viewBox="0 0 160 160" style={{ display: "block", width: 208, maxWidth: "100%", margin: "16px auto" }} role="img"
        aria-label={`About ${lit} of 256 squares lit`}>
        {Array.from({ length: 256 }, (_, i) => (
          <rect key={i} x={(i % 16) * 10} y={Math.floor(i / 16) * 10} width={8.5} height={8.5} rx={1.5}
            style={{ fill: i < lit ? "var(--accent)" : "var(--line)" }} />
        ))}
      </svg>
      <p className="after center-text" aria-live="polite">
        At most <b>{share < 0.01 ? (share * 100).toFixed(2) : Math.round(share * 100)}%</b> of the multipliers have work,
        which is <b>{(rate * 2 / 1e12).toFixed(rate < 1e12 ? 2 : 1)}</b> trillion operations a second out of 91.8.
      </p>
      <p className="dim center-text">Each square stands for 256 multipliers. At least one square stays lit so you can see it. This is a best case worked out from two numbers, not a measurement.</p>
    </div>
  );
}
