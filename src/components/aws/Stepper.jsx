'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'

// Generic step-through sequence diagram.
// lanes: [{ id, name, sub, c }]
// steps: [{ from, to, label, title, body, code?, status? }]  (from === to draws a self-arrow)
// statuses (optional): ['PENDING', ...]; step.status is an index into it.
const LANE_W = 132, TOP = 70, ROW = 46

export default function Stepper({ lanes: LANES, steps: STEPS, statuses: STATUSES, statusNote = 'status' }) {
  const L = Object.fromEntries(LANES.map((l, i) => [l.id, i]))
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.4 })
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const step = STEPS[i]
  const last = STEPS.length - 1
  const DUR = 5200

  useEffect(() => {
    if (!inView || !playing) return
    if (i === last) return
    const t = setTimeout(() => { setI(i + 1); if (i + 1 === last) setPlaying(false) }, DUR)
    return () => clearTimeout(t)
  }, [i, inView, playing, last])

  const goTo = (n) => { setI(Math.max(0, Math.min(last, n))); setPlaying(false) }

  useEffect(() => {
    if (!inView) return
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const a = document.activeElement
      if (a?.closest?.('input, textarea, select, .linkmap, [role="tablist"]')) return
      if (e.key === 'ArrowRight') { e.preventDefault(); setI((n) => Math.min(last, n + 1)); setPlaying(false) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setI((n) => Math.max(0, n - 1)); setPlaying(false) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inView, last])

  const W = LANES.length * LANE_W
  const H = TOP + STEPS.length * ROW + 20
  const lx = (id) => L[id] * LANE_W + LANE_W / 2

  return (
    <div className="launch" ref={ref}>
      {STATUSES && (
        <div className="status-rail">
          {STATUSES.map((s, n) => (
            <div key={s} className={`status-pill ${n === step.status ? 'now' : n < step.status ? 'done' : ''}`}>
              <span>{s}</span>
            </div>
          ))}
          <span className="status-note">{statusNote}</span>
        </div>
      )}

      <ol className="launch-steps" aria-label="Steps" style={{ '--n': STEPS.length }}>
        {STEPS.map((s, n) => (
          <li key={n}>
            <button className={`${n === i ? 'on' : ''} ${n < i ? 'done' : ''}`} aria-current={n === i ? 'step' : undefined} title={s.title} onClick={() => goTo(n)}>
              <span>{n + 1}</span><small>{s.title}</small>
            </button>
          </li>
        ))}
      </ol>

      <div className="launch-grid">
        <div className="seq-wrap">
          <svg viewBox={`0 0 ${W} ${H}`} className="seq">
            {LANES.map((l, n) => {
              const active = l.id === step.from || l.id === step.to
              return (
                <g key={l.id} className={active ? 'lane-on' : ''}>
                  <rect x={n * LANE_W + 8} y={6} width={LANE_W - 16} height={46} rx={10} className="seq-head" style={{ stroke: l.c }} />
                  <text x={lx(l.id)} y={26} textAnchor="middle" className="seq-name" style={{ fill: l.c }}>{l.name}</text>
                  <text x={lx(l.id)} y={42} textAnchor="middle" className="seq-sub">{l.sub}</text>
                  <line x1={lx(l.id)} x2={lx(l.id)} y1={52} y2={H} className="seq-life" />
                </g>
              )
            })}
            {STEPS.map((s, n) => {
              const y = TOP + n * ROW + 18
              const x1 = lx(s.from), x2 = lx(s.to)
              const self = s.from === s.to
              const cur = n === i
              const future = n > i
              const d = self ? `M${x1},${y - 8} h34 v16 h-30` : `M${x1},${y} L${x2 + (x2 > x1 ? -6 : 6)},${y}`
              return (
                <g key={n} className={`seq-msg ${cur ? 'cur' : ''} ${future ? 'future' : ''}`} onClick={() => goTo(n)}>
                  <rect x={0} y={y - 22} width={W} height={ROW - 4} className="seq-hit" />
                  {future
                    ? <path d={d} />
                    : <motion.path d={d} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} markerEnd="url(#seqArr)" />}
                  <text x={self ? x1 + 42 : (x1 + x2) / 2} y={self ? y + 4 : y - 7} textAnchor={self ? 'start' : 'middle'}>{n + 1}. {s.label}</text>
                  {cur && !self && (
                    <motion.circle r={6} cy={y} initial={{ cx: x1 }} animate={{ cx: x2 }} transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.8, ease: 'easeInOut' }} className="seq-dot" />
                  )}
                </g>
              )
            })}
            <defs>
              <marker id="seqArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0,0 L10,5 L0,10 z" fill="#7dd3fc" />
              </marker>
            </defs>
          </svg>
        </div>

        <div className="launch-side">
          <AnimatePresence mode="wait">
            <motion.div key={i} className="launch-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <span className="launch-n">Step {i + 1} / {STEPS.length} · {LANES[L[step.from]].name}{step.from !== step.to && <> → {LANES[L[step.to]].name}</>}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
              {step.code && <pre>{step.code}</pre>}
              {playing && <div className="launch-timer" key={'t' + i} style={{ animationDuration: `${DUR}ms` }} />}
            </motion.div>
          </AnimatePresence>
          <div className="launch-ctl">
            <button disabled={i === 0} onClick={() => goTo(i - 1)}>‹ Prev</button>
            <button className="pp" onClick={() => (i === last ? (setI(0), setPlaying(true)) : setPlaying(!playing))}>
              {playing ? '❚❚ Pause' : i === last ? '↺ Replay' : '▶ Autoplay'}
            </button>
            <button disabled={i === last} onClick={() => goTo(i + 1)}>Next ›</button>
          </div>
          <p className="launch-hint">Use <kbd>←</kbd> <kbd>→</kbd> or click any arrow in the diagram.</p>
        </div>
      </div>
    </div>
  )
}
