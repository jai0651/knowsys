'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'
import { Seg } from '../kit'

// A small, honest model of Lambda scaling.
// Every 0.1 s of simulated time, requests arrive. Each one takes a free environment (warm start),
// or creates a new one if the concurrency limit allows (cold start: init first), or is throttled (429).
const DT = 0.1
const INIT = 0.4 // s, Node.js with a small package
const IDLE = 30 // s before an idle on-demand environment is reclaimed (real Lambda: minutes, varies)
const ACCOUNT = 1000
const HIST = 300 // ticks kept = 30 s

const PRICE = { req: 0.2 / 1e6, gbs: 0.0000166667, prov: 0.0000041667 } // us-east-1, x86

function newSim() {
  return { t: 0, envs: [], acc: 0, nextId: 1, ticks: [], spikeUntil: -1 }
}

function step(sim, p) {
  const { rps, dur, limit, prov } = p
  sim.t += DT
  const t = sim.t

  // keep exactly `prov` provisioned environments, initialized ahead of time
  const provEnvs = sim.envs.filter((e) => e.prov)
  if (provEnvs.length < prov) {
    for (let i = provEnvs.length; i < prov; i++) sim.envs.push({ id: sim.nextId++, prov: true, initUntil: t, busyUntil: t, lastUsed: t })
  } else if (provEnvs.length > prov) {
    let drop = provEnvs.length - prov
    sim.envs = sim.envs.filter((e) => !(e.prov && e.busyUntil <= t && drop-- > 0))
  }
  // reclaim idle on-demand environments, and any above a lowered limit
  sim.envs = sim.envs.filter((e) => e.prov || e.busyUntil > t || t - e.lastUsed < IDLE)
  if (sim.envs.length > limit) {
    let over = sim.envs.length - limit
    sim.envs = sim.envs.filter((e) => !(e.busyUntil <= t && over-- > 0))
  }

  const mult = t < sim.spikeUntil ? 5 : 1
  sim.acc += rps * mult * DT
  const n = Math.floor(sim.acc)
  sim.acc -= n

  let cold = 0, warm = 0, thr = 0
  for (let k = 0; k < n; k++) {
    let free = null
    for (const e of sim.envs) {
      if (e.busyUntil <= t) { free = e; if (e.prov) break }
    }
    if (free) {
      free.busyUntil = t + dur
      free.lastUsed = free.busyUntil
      warm++
    } else if (sim.envs.length < limit) {
      sim.envs.push({ id: sim.nextId++, prov: false, initUntil: t + INIT, busyUntil: t + INIT + dur, lastUsed: t + INIT + dur })
      cold++
    } else {
      thr++
    }
  }
  const busy = sim.envs.filter((e) => e.busyUntil > t).length
  sim.ticks.push({ busy, cold, warm, thr })
  if (sim.ticks.length > HIST) sim.ticks.shift()
}

function snapshot(sim) {
  const t = sim.t
  const last = sim.ticks.slice(-100) // 10 s
  const sum = (k) => last.reduce((s, x) => s + x[k], 0)
  const envs = [...sim.envs].sort((a, b) => (b.prov - a.prov) || (a.id - b.id))
  return {
    cells: envs.map((e) => (t < e.initUntil ? 'init' : t < e.busyUntil ? 'busy' : e.prov ? 'prov' : 'idle')),
    busy: sim.ticks.at(-1)?.busy ?? 0,
    cold: sum('cold'), warm: sum('warm'), thr: sum('thr'),
    secs: Math.max(1, last.length / 10),
    hist: sim.ticks.map((x) => x.busy),
    histThr: sim.ticks.map((x) => x.thr),
    spiking: t < sim.spikeUntil,
  }
}

function Slider({ label, value, min, max, stepv = 1, onChange, fmt }) {
  return (
    <label className="lam-slider">
      <span>{label}<b>{fmt ? fmt(value) : value}</b></span>
      <input type="range" min={min} max={max} step={stepv} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function Spark({ data, thr, cap }) {
  const W = 300, H = 64
  const max = Math.max(cap ? Math.min(cap, Math.max(...data, 1) * 1.25) : 0, ...data, 4)
  const pts = data.map((v, i) => `${(i / (HIST - 1)) * W},${H - (v / max) * (H - 4)}`).join(' ')
  const tmax = Math.max(...thr, 1)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="lam-spark" preserveAspectRatio="none">
      {thr.map((v, i) => v > 0 && <rect key={i} x={(i / (HIST - 1)) * W} y={H - (v / tmax) * 20} width={1.2} height={(v / tmax) * 20} className="lam-spark-thr" />)}
      {cap && cap <= max && <line x1={0} x2={W} y1={H - (cap / max) * (H - 4)} y2={H - (cap / max) * (H - 4)} className="lam-spark-cap" />}
      <polyline points={pts} className="lam-spark-line" />
    </svg>
  )
}

export default function Playground() {
  const wrap = useRef(null)
  const inView = useInView(wrap, { amount: 0.25 })
  const sim = useRef(newSim())
  const [rps, setRps] = useState(50)
  const [baseDur, setBaseDur] = useState(200)
  const [mem, setMem] = useState(1769)
  const [reserved, setReserved] = useState(0)
  const [prov, setProv] = useState(0)
  const [snap, setSnap] = useState(() => snapshot(newSim()))

  const limit = reserved || ACCOUNT
  const provEff = Math.min(prov, limit)
  const dur = (baseDur / 1000) * Math.max(1, 1769 / mem) // CPU-bound: below 1,769 MB you get less than one vCPU
  const expected = rps * dur
  const params = useRef({})
  useEffect(() => { params.current = { rps, dur, limit, prov: provEff } }, [rps, dur, limit, provEff])

  useEffect(() => {
    if (!inView) return
    const id = setInterval(() => { step(sim.current, params.current); setSnap(snapshot(sim.current)) }, DT * 1000)
    return () => clearInterval(id)
  }, [inView])

  const served = Math.min(rps, limit / dur)
  const gb = mem / 1024
  const costHr = (served * 3600 * (PRICE.req + gb * dur * PRICE.gbs)) + provEff * gb * 3600 * PRICE.prov
  const coldPct = snap.cold + snap.warm > 0 ? (snap.cold / (snap.cold + snap.warm)) * 100 : 0

  const verdict = expected > limit
    ? { k: 'bad', t: `Needs about ${Math.round(expected)} environments but the limit is ${limit}. About ${Math.round(rps - limit / dur)} requests per second get 429 TooManyRequestsException.` }
    : expected > limit * 0.8
      ? { k: 'warn', t: `Uses ${Math.round(expected)} of ${limit} available. One traffic spike and you will start throttling.` }
      : { k: 'good', t: `Needs about ${expected < 10 ? expected.toFixed(1) : Math.round(expected)} environments out of ${limit}. Plenty of room.` }

  return (
    <div className="lam-play" ref={wrap}>
      <div className="lam-stage">
        <div className="lam-formula">
          <span><b>{rps}</b> req/s</span><i>×</i>
          <span><b>{dur < 1 ? `${Math.round(dur * 1000)} ms` : `${dur.toFixed(1)} s`}</b> each</span><i>≈</i>
          <span className="lam-formula-out"><b>{expected < 10 ? expected.toFixed(1) : Math.round(expected)}</b> concurrent</span>
          <em>limit {limit}{reserved ? ' (reserved)' : ' (account)'}</em>
        </div>

        <div className="lam-stats">
          <div style={{ '--c': '#38bdf8' }}><span>busy now</span><b>{snap.busy}</b></div>
          <div style={{ '--c': '#a5b4fc' }}><span>environments</span><b>{snap.cells.length}</b></div>
          <div style={{ '--c': '#fbbf24' }}><span>cold starts · 10 s</span><b>{snap.cold}</b><small>{coldPct.toFixed(coldPct < 1 ? 2 : 0)}% of invokes</small></div>
          <div style={{ '--c': '#f87171' }}><span>throttled · 10 s</span><b>{snap.thr}</b><small>429s</small></div>
        </div>

        <div className="lam-grid-wrap">
          <div className="lam-grid" aria-label={`${snap.cells.length} execution environments`}>
            {snap.cells.map((c, i) => <span key={i} className={`lam-cell ${c}`} />)}
            {snap.cells.length === 0 && <p className="lam-empty">No environments yet. The first request will cold-start one.</p>}
          </div>
          <div className="lam-legend">
            <span><i className="lam-cell init" /> cold start (init)</span>
            <span><i className="lam-cell busy" /> handling a request</span>
            <span><i className="lam-cell idle" /> warm, idle (frozen)</span>
            <span><i className="lam-cell prov" /> provisioned, ready</span>
          </div>
        </div>

        <div className="lam-chart">
          <div className="sim-ptitle">Concurrency over the last 30 s <em>red = throttles</em></div>
          <Spark data={snap.hist} thr={snap.histThr} cap={limit} />
        </div>
        <p className={`dp-verdict ${verdict.k}`}>{verdict.t}</p>
      </div>

      <div className="lam-ctl">
        <div className="sim-ptitle">Traffic</div>
        <Slider label="Requests per second" value={rps} min={1} max={400} onChange={setRps} />
        <div className="lam-row"><span>Handler duration <small>at 1,769 MB</small></span>
          <Seg options={[{ v: 50, l: '50 ms' }, { v: 200, l: '200 ms' }, { v: 1000, l: '1 s' }, { v: 3000, l: '3 s' }]} value={baseDur} onChange={setBaseDur} label="Handler duration" />
        </div>
        <div className="lam-row"><span>Memory <small>CPU scales with it</small></span>
          <Seg options={[{ v: 128, l: '128' }, { v: 512, l: '512' }, { v: 1769, l: '1769' }, { v: 4096, l: '4096' }]} value={mem} onChange={setMem} label="Memory in MB" />
        </div>
        {mem < 1769 && <p className="lam-note">At {mem} MB you get about {(mem / 1769).toFixed(2)} vCPU, so CPU-bound code runs ~{(1769 / mem).toFixed(1)}× slower.</p>}

        <div className="sim-ptitle">Limits</div>
        <div className="lam-row"><span>Reserved concurrency</span>
          <Seg options={[{ v: 0, l: 'none' }, { v: 200, l: '200' }, { v: 50, l: '50' }, { v: 10, l: '10' }]} value={reserved} onChange={setReserved} label="Reserved concurrency" />
        </div>
        <div className="lam-row"><span>Provisioned concurrency</span>
          <Seg options={[0, 10, 50]} value={prov} onChange={setProv} label="Provisioned concurrency" />
        </div>
        {prov > limit && <p className="lam-note">Provisioned can't exceed the reserved limit, so only {limit} are kept ready.</p>}

        <div className="sim-actions">
          <button disabled={snap.spiking} onClick={() => { sim.current.spikeUntil = sim.current.t + 5 }}>
            <b>{snap.spiking ? 'Spiking…' : '⚡ 5× traffic spike for 5 s'}</b><small>New environments mean cold starts. Watch the amber cells.</small>
          </button>
          <button className="ghost" onClick={() => { sim.current = newSim(); setSnap(snapshot(sim.current)) }}>↺ Reset</button>
        </div>

        <div className="lam-cost">
          <span>≈ ${costHr < 1 ? costHr.toFixed(3) : costHr.toFixed(2)} / hour</span>
          <small>requests + GB-seconds{provEff ? ' + provisioned' : ''}, x86, us-east-1, free tier ignored</small>
        </div>
        <p className="lam-note muted">Simplified: init is a fixed 400 ms, idle environments are reclaimed after 30 s, and burst scaling limits are ignored.</p>
      </div>
    </div>
  )
}
