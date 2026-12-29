'use client'

import { useEffect, useReducer, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { Seg } from '../kit'

// A small, deterministic model of an ASG under load. One tick = one simulated minute.
// One instance handles 100 "load units" at 100% CPU. New instances boot for 2 min, then warm up.
const BOOT = 2
const PRICE = 0.096 // m5.large on-demand, $/hour, us-east-1
const WINDOW = 120
const TARGET = 50

const POLICIES = {
  target: { l: 'Target tracking', note: 'Keep average CPU at 50%. Scale out after 3 minutes above target. Scale in only after 15 minutes below 45%, and never while new instances are still warming up.' },
  step: { l: 'Step scaling', note: 'Your alarms: CPU > 70% for 2 min adds 1 instance (3 if CPU > 85%). CPU < 30% for 5 min removes 1. Waits for warming instances before stepping again.' },
  sched: { l: 'Scheduled only', note: 'No metrics at all. At :20 of every 2-hour cycle, desired goes to 8. At :80 it drops back to min. Try a spike between them.' },
}

const mkInst = (id, ready, warmAt) => ({ id, ready, warmAt })

function init(prev) {
  const s = {
    t: 0, load: 160, base: 160, spike: 0,
    policy: prev?.policy ?? 'target', minS: prev?.minS ?? 2, maxS: prev?.maxS ?? 8, warm: prev?.warm ?? 3,
    desired: 4, nid: 5, highRun: 0, lowRun: 0, cost: 0,
    inst: [1, 2, 3, 4].map((i) => mkInst(i, -10, -10)),
    hist: Array.from({ length: WINDOW }, (_, k) => { const t = k - WINDOW + 1; return { t, cpu: 40 + Math.sin(t * 1.7) * 1.6, n: 4, s: 4, load: 160 } }),
    log: [{ id: 0, t: 0, who: 'ASG', msg: 'Group asg-web: min 2, desired 4, max 8. 4 instances InService.' }],
  }
  return s
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function tick(s) {
  const t = s.t + 1
  const log = []
  const say = (who, msg) => log.push({ id: `${t}-${log.length}`, t, who, msg })
  const goal = s.base * (s.spike > 0 ? 3 : 1)
  const load = Math.max(0, s.load + (goal - s.load) * 0.4 + Math.sin(t * 1.7) * s.base * 0.04)

  const serving = s.inst.filter((i) => i.ready <= t)
  const cap = serving.length * 100
  const util = cap ? load / cap : 9
  const cpu = Math.min(100, util * 100)
  const warming = s.inst.some((i) => i.warmAt > t)

  let desired = s.desired, highRun = s.highRun, lowRun = s.lowRun
  const want = (n, who, why) => {
    const c = clamp(n, s.minS, s.maxS)
    if (c === desired) { if (n > s.maxS && desired === s.maxS) say(who, `${why}, but already at max ${s.maxS}. Nothing to do.`); return }
    say(who, `${why} → desired ${desired} → ${c}${n > s.maxS ? ` (capped at max ${s.maxS})` : n < s.minS ? ` (held at min ${s.minS})` : ''}`)
    desired = c
  }

  if (s.policy === 'target') {
    highRun = cpu > TARGET ? highRun + 1 : 0
    lowRun = cpu < TARGET * 0.9 ? lowRun + 1 : 0
    if (highRun >= 3) {
      want(Math.ceil((serving.length * cpu) / TARGET), 'POLICY', `CPU ${cpu.toFixed(0)}% > ${TARGET}% for 3 min`)
      highRun = 0
    }
    if (lowRun >= 15) {
      if (!warming) want(Math.max(1, Math.ceil((serving.length * cpu) / TARGET)), 'POLICY', `CPU ${cpu.toFixed(0)}% < 45% for 15 min`)
      lowRun = 0
    }
  } else if (s.policy === 'step') {
    highRun = cpu > 70 ? highRun + 1 : 0
    lowRun = cpu < 30 ? lowRun + 1 : 0
    if (highRun >= 2 && !warming) {
      want(desired + (cpu > 85 ? 3 : 1), 'ALARM', `CPU ${cpu.toFixed(0)}% > ${cpu > 85 ? 85 : 70}% for 2 min (step +${cpu > 85 ? 3 : 1})`)
      highRun = 0
    }
    if (lowRun >= 5) {
      want(desired - 1, 'ALARM', `CPU ${cpu.toFixed(0)}% < 30% for 5 min (step −1)`)
      lowRun = 0
    }
  } else {
    highRun = 0; lowRun = 0
    const m = t % WINDOW
    if (m === 20) want(8, 'SCHEDULE', 'Scheduled action "morning"')
    if (m === 80) want(s.minS, 'SCHEDULE', 'Scheduled action "evening"')
  }
  desired = clamp(desired, s.minS, s.maxS)

  let inst = s.inst, nid = s.nid
  if (inst.length < desired) {
    const add = desired - inst.length
    inst = [...inst, ...Array.from({ length: add }, (_, k) => mkInst(nid + k, t + BOOT, t + BOOT + s.warm))]
    nid += add
    say('ASG', `Launching ${add} from lt-web. Pending for ~${BOOT} min, then warm-up ${s.warm} min.`)
  } else if (inst.length > desired) {
    const drop = inst.length - desired
    inst = inst.slice(0, desired)
    say('ASG', `Terminating ${drop} (keeping AZs balanced). Deregistered first so connections drain.`)
  }

  const s2 = inst.filter((i) => i.ready <= t).length
  const hist = [...s.hist, { t, cpu, n: inst.length, s: s2, load }].slice(-WINDOW)
  return {
    ...s, t, load, desired, inst, nid, highRun, lowRun, hist,
    spike: Math.max(0, s.spike - 1),
    cost: s.cost + (inst.length * PRICE) / 60,
    log: [...log.reverse(), ...s.log].slice(0, 7),
  }
}

function reducer(s, a) {
  switch (a.type) {
    case 'tick': return tick(s)
    case 'set': return { ...s, [a.k]: a.v, highRun: 0, lowRun: 0, desired: a.k === 'minS' || a.k === 'maxS' ? clamp(s.desired, a.k === 'minS' ? a.v : s.minS, a.k === 'maxS' ? a.v : s.maxS) : s.desired }
    case 'base': return { ...s, base: a.v }
    case 'spike': return { ...s, spike: 10, log: [{ id: `sp${s.t}`, t: s.t, who: 'YOU', msg: 'Traffic spike: ×3 for 10 minutes.' }, ...s.log].slice(0, 7) }
    case 'reset': return init(s)
    default: return s
  }
}

const WHO = { ASG: '#22d3ee', POLICY: '#fbbf24', ALARM: '#fbbf24', SCHEDULE: '#fde68a', YOU: '#a3e635' }

function Chart({ s }) {
  const W = 760, H = 250, PL = 36, PR = 36, PT = 12, PB = 24
  const iw = W - PL - PR, ih = H - PT - PB
  const t0 = s.t - WINDOW + 1
  const x = (t) => PL + ((t - t0) / (WINDOW - 1)) * iw
  const yc = (v) => PT + ih - (v / 100) * ih
  const NMAX = 12
  const yn = (v) => PT + ih - (v / NMAX) * ih
  const h = s.hist
  const cpuPath = h.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${yc(p.cpu).toFixed(1)}`).join('')
  const step = (k) => h.map((p, i) => `${i ? `L${x(p.t).toFixed(1)},${yn(h[i - 1][k]).toFixed(1)}L` : 'M'}${x(p.t).toFixed(1)},${yn(p[k]).toFixed(1)}`).join('')
  const servingArea = h.length ? `${step('s')}L${x(h[h.length - 1].t)},${yn(0)}L${x(h[0].t)},${yn(0)}Z` : ''
  const marks = s.policy === 'sched' ? h.filter((p) => p.t % WINDOW === 20 || p.t % WINDOW === 80) : []
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="asg-chart" role="img" aria-label="CPU and instance count over the last two hours">
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={PL} x2={W - PR} y1={yc(v)} y2={yc(v)} className="asg-grid" />
          <text x={PL - 6} y={yc(v) + 4} textAnchor="end" className="asg-axis">{v}%</text>
        </g>
      ))}
      {[0, 4, 8, 12].map((v) => <text key={v} x={W - PR + 6} y={yn(v) + 4} className="asg-axis n">{v}</text>)}
      <path d={servingArea} className="asg-serving" />
      {s.policy === 'target' && <line x1={PL} x2={W - PR} y1={yc(TARGET)} y2={yc(TARGET)} className="asg-target" />}
      {s.policy === 'step' && <>
        <line x1={PL} x2={W - PR} y1={yc(70)} y2={yc(70)} className="asg-target" />
        <line x1={PL} x2={W - PR} y1={yc(30)} y2={yc(30)} className="asg-target low" />
      </>}
      <line x1={PL} x2={W - PR} y1={yn(s.maxS)} y2={yn(s.maxS)} className="asg-cap" />
      <text x={W - PR - 4} y={yn(s.maxS) - 5} textAnchor="end" className="asg-cap-l">max {s.maxS}</text>
      <line x1={PL} x2={W - PR} y1={yn(s.minS)} y2={yn(s.minS)} className="asg-cap" />
      <text x={W - PR - 4} y={yn(s.minS) - 5} textAnchor="end" className="asg-cap-l">min {s.minS}</text>
      {marks.map((p) => <line key={p.t} x1={x(p.t)} x2={x(p.t)} y1={PT} y2={PT + ih} className="asg-mark" />)}
      <path d={step('n')} className="asg-inst" />
      <path d={cpuPath} className="asg-cpu" />
      <text x={PL} y={H - 6} className="asg-axis">2 h ago</text>
      <text x={W - PR} y={H - 6} textAnchor="end" className="asg-axis">now (min {s.t})</text>
    </svg>
  )
}

export default function Playground() {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.3 })
  const [s, dispatch] = useReducer(reducer, null, init)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    if (!inView || !playing) return
    const id = setInterval(() => dispatch({ type: 'tick' }), 500 / speed)
    return () => clearInterval(id)
  }, [inView, playing, speed])

  const last = s.hist[s.hist.length - 1]
  const cpu = last?.cpu ?? 40
  const serving = s.inst.filter((i) => i.ready <= s.t).length
  const booting = s.inst.length - serving
  const warming = s.inst.filter((i) => i.ready <= s.t && i.warmAt > s.t).length
  const util = serving ? (last?.load ?? s.load) / (serving * 100) : 9
  const latency = serving ? Math.round(20 / (1 - Math.min(util, 0.97))) : null
  const errors = util > 1 ? (1 - 1 / util) * 100 : 0
  const pending = s.policy === 'target'
    ? (s.highRun ? `high alarm: ${s.highRun}/3 min above 50%` : s.lowRun ? `low alarm: ${s.lowRun}/15 min below 45%` : 'CPU within target')
    : s.policy === 'step'
      ? (s.highRun ? `scale-out alarm: ${s.highRun}/2 min above 70%` : s.lowRun ? `scale-in alarm: ${s.lowRun}/5 min below 30%` : 'no alarm in ALARM state')
      : `next scheduled action at minute ${s.t % WINDOW < 20 ? s.t - (s.t % WINDOW) + 20 : s.t % WINDOW < 80 ? s.t - (s.t % WINDOW) + 80 : s.t - (s.t % WINDOW) + WINDOW + 20}`

  return (
    <div className="asg-play" ref={ref}>
      <div className="asg-play-main">
        <div className="asg-play-top">
          <Seg label="Scaling policy" options={Object.entries(POLICIES).map(([v, p]) => ({ v, l: p.l }))} value={s.policy} onChange={(v) => dispatch({ type: 'set', k: 'policy', v })} />
          <div className="asg-play-ctl">
            <button className="asg-btn" onClick={() => setPlaying(!playing)}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
            <Seg label="Speed" options={[{ v: 1, l: '1×' }, { v: 4, l: '4×' }]} value={speed} onChange={setSpeed} />
            <button className="asg-btn ghost" onClick={() => dispatch({ type: 'reset' })}>↺ Reset</button>
          </div>
        </div>
        <p className="asg-play-note">{POLICIES[s.policy].note}</p>

        <div className="asg-tiles">
          <div className={`asg-tile ${cpu > 85 ? 'bad' : cpu > 65 ? 'warn' : ''}`}><span>avg CPU</span><b>{cpu.toFixed(0)}%</b></div>
          <div className="asg-tile"><span>instances</span><b>{s.inst.length}</b><small>{serving} serving{booting ? ` · ${booting} booting` : ''}{warming ? ` · ${warming} warming` : ''}</small></div>
          <div className={`asg-tile ${latency == null || latency > 150 ? 'bad' : latency > 60 ? 'warn' : ''}`}><span>p50 latency</span><b>{latency == null ? '—' : `${latency} ms`}</b></div>
          <div className={`asg-tile ${errors > 1 ? 'bad' : ''}`}><span>errors</span><b>{errors.toFixed(errors > 0 && errors < 10 ? 1 : 0)}%</b></div>
          <div className="asg-tile"><span>cost</span><b>${(s.inst.length * PRICE).toFixed(2)}/h</b><small>${s.cost.toFixed(2)} so far</small></div>
        </div>

        <div className="asg-chart-wrap">
          <Chart s={s} />
          <div className="asg-chart-legend">
            <span><i className="cpu" /> avg CPU</span>
            <span><i className="inst" /> instances (desired)</span>
            <span><i className="serving" /> instances serving</span>
            {s.policy !== 'sched' && <span><i className="target" /> {s.policy === 'target' ? 'target 50%' : 'alarm thresholds'}</span>}
            <em>{pending}</em>
          </div>
        </div>
      </div>

      <div className="asg-play-side">
        <div className="sim-ptitle">Traffic</div>
        <label className="asg-slider">
          <input type="range" min={40} max={900} step={10} value={s.base} onChange={(e) => dispatch({ type: 'base', v: +e.target.value })} aria-label="Base traffic" />
          <span>{s.base} units{s.spike > 0 ? ` ×3 (spike, ${s.spike} min left)` : ''}</span>
        </label>
        <div className="asg-presets">
          <button onClick={() => dispatch({ type: 'base', v: 80 })}>🌙 Quiet</button>
          <button onClick={() => dispatch({ type: 'base', v: 450 })}>☀️ Busy</button>
          <button onClick={() => dispatch({ type: 'spike' })}>⚡ Spike ×3</button>
        </div>
        <p className="asg-small">One instance handles 100 units at 100% CPU.</p>

        <div className="sim-ptitle">Group settings</div>
        <div className="asg-knob"><span>MinSize</span><Seg label="Min size" options={[1, 2, 4]} value={s.minS} onChange={(v) => dispatch({ type: 'set', k: 'minS', v })} /></div>
        <div className="asg-knob"><span>MaxSize</span><Seg label="Max size" options={[4, 8, 12]} value={s.maxS} onChange={(v) => dispatch({ type: 'set', k: 'maxS', v })} /></div>
        <div className="asg-knob"><span>warm-up</span><Seg label="Instance warm-up minutes" options={[{ v: 1, l: '1 min' }, { v: 3, l: '3 min' }, { v: 5, l: '5 min' }]} value={s.warm} onChange={(v) => dispatch({ type: 'set', k: 'warm', v })} /></div>

        <div className="sim-log asg-log">
          <div className="sim-ptitle">What reacted</div>
          <AnimatePresence initial={false}>
            {s.log.map((l) => (
              <motion.div key={l.id} className="log-row" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                <span className="log-who" style={{ '--c': WHO[l.who] }}>{l.who}<br /><small>min {l.t}</small></span>
                <span>{l.msg}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
