'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// Generic "how they link" map.
// nodes: { id: { x, y, name, sub, c } }   (box is 176×52, centred on x,y)
// edges: [[from, to, 'the config field']]   info: { id: { who, what, fields: [[k, v]] } }
// tours: [{ id, t, steps: [[from, to, 'narration']] }]  (each step must be an existing edge)
function curve(A, B) {
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2
  const dx = B.x - A.x, dy = B.y - A.y
  const bend = A.x === B.x ? 60 * Math.sign(dy || 1) : 0.15
  const cx = A.x === B.x ? mx + bend : mx - dy * bend
  const cy = A.x === B.x ? my : my + dx * bend
  const t = 0.4, u = 1 - t
  return { d: `M${A.x},${A.y} Q${cx},${cy} ${B.x},${B.y}`, lx: u * u * A.x + 2 * u * t * cx + t * t * B.x, ly: u * u * A.y + 2 * u * t * cy + t * t * B.y }
}

export default function LinkMap({ cols = [], nodes: N, edges: E, info: INFO, tours: TOURS = [], viewBox = '0 0 1100 580', start }) {
  const edgePath = (a, b) => curve(N[a], N[b])
  const [sel, setSel] = useState(start ?? Object.keys(N)[0])
  const [tour, setTour] = useState(null) // { id, i }
  const root = useRef(null)

  const T = tour && TOURS.find((t) => t.id === tour.id)
  const step = T && T.steps[tour.i]
  const shown = step ? step[1] : sel

  useEffect(() => {
    const onFocus = (e) => { if (N[e.detail]) { setTour(null); setSel(e.detail) } }
    window.addEventListener('learn:focus', onFocus)
    return () => window.removeEventListener('learn:focus', onFocus)
  }, [N])

  const startTour = (id) => { setTour({ id, i: 0 }); root.current?.focus({ preventScroll: true }) }
  const move = (d) => {
    if (!T) return
    const i = tour.i + d
    if (i < 0) return
    if (i >= T.steps.length) { setSel(step[1]); setTour(null); return }
    setTour({ ...tour, i })
  }
  const pick = (k) => { setTour(null); setSel(k) }

  const onKey = (e) => {
    if (!T) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(1) }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
    if (e.key === 'Escape') { setSel(step[1]); setTour(null) }
  }

  // Which edges are lit, and how
  const tourEdges = T ? T.steps.slice(0, tour.i + 1).map(([a, b]) => a + '>' + b) : []
  const edgeState = (a, b) => {
    if (T) {
      const k = tourEdges.indexOf(a + '>' + b)
      return k < 0 ? '' : k === tour.i ? 'on cur' : 'on past'
    }
    return a === sel || b === sel ? 'on cur' : ''
  }
  const lit = new Set(T
    ? T.steps.slice(0, tour.i + 1).flat().filter((x) => N[x])
    : E.filter(([a, b]) => a === sel || b === sel).flatMap(([a, b]) => [a, b]))
  const focusNodes = T ? new Set([step[0], step[1]]) : new Set([sel])

  const info = INFO[shown]
  const node = N[shown]
  const out = E.filter(([a]) => a === shown)
  const inc = E.filter(([, b]) => b === shown)

  return (
    <div className="linkmap" ref={root} tabIndex={-1} onKeyDown={onKey}>
      <div className="lm-tours" role="toolbar" aria-label="Guided tours">
        {TOURS.length > 0 && <span>Guided tours</span>}
        {TOURS.map((t) => (
          <button key={t.id} className={tour?.id === t.id ? 'on' : ''} onClick={() => (tour?.id === t.id ? pick(step[1]) : startTour(t.id))}>
            {tour?.id === t.id ? '■ ' : '▶ '}{t.t} <small>{t.steps.length} steps</small>
          </button>
        ))}
        <em>{TOURS.length ? 'or click' : 'Click'} any box to explore freely</em>
      </div>

      <div className="lm-canvas">
        <svg viewBox={viewBox} className="lm-svg" role="group" aria-label="Resource map">
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#7dd3fc" />
            </marker>
            <marker id="arrDim" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#334155" />
            </marker>
          </defs>
          {cols.map((c) => (
            <text key={c.t} x={c.x} y={24} textAnchor="middle" className="lm-col">{c.t}</text>
          ))}
          {E.map(([a, b, label]) => {
            const st = edgeState(a, b)
            const { d } = edgePath(a, b)
            return (
              <g key={a + b}>
                <path d={d} className={`lm-edge ${st}`} markerEnd={st ? 'url(#arr)' : 'url(#arrDim)'} />
                {st.includes('cur') && <path d={d} className="lm-flow" />}
                <title>{`${N[a].name} → ${N[b].name}: ${label}`}</title>
              </g>
            )
          })}
          {E.filter(([a, b]) => edgeState(a, b)).map(([a, b, label]) => {
            const { lx, ly } = edgePath(a, b)
            const w = label.length * 5.9 + 12
            return (
              <g key={'l' + a + b} transform={`translate(${lx},${ly})`} className={`lm-label ${edgeState(a, b)}`}>
                <rect x={-w / 2} y={-10} width={w} height={20} rx={6} />
                <text textAnchor="middle" y={4}>{label}</text>
              </g>
            )
          })}
          {Object.entries(N).map(([k, n]) => {
            const on = focusNodes.has(k)
            return (
              <g
                key={k}
                transform={`translate(${n.x},${n.y})`}
                className={`lm-node ${on ? 'sel' : ''} ${lit.has(k) || on ? '' : 'far'}`}
                style={{ '--c': n.c }}
                role="button"
                tabIndex={0}
                aria-label={`${n.name}: ${n.sub}`}
                aria-pressed={on}
                onClick={() => pick(k)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k) } }}
              >
                <rect x={-88} y={-26} width={176} height={52} rx={12} />
                <text y={-3} textAnchor="middle" className="lm-name">{n.name}</text>
                <text y={14} textAnchor="middle" className="lm-sub">{n.sub}</text>
              </g>
            )
          })}
        </svg>
        <div className="lm-hint">
          {T
            ? <>Tour: <b>{T.t}</b> · <kbd>←</kbd> <kbd>→</kbd> to step · <kbd>Esc</kbd> to exit</>
            : <>Click (or <kbd>Tab</kbd> to) any box. Arrows read "A points to B", labelled with the real field.</>}
        </div>
      </div>

      <div className="lm-side">
        <AnimatePresence mode="wait">
          {T && (
            <motion.div key={'t' + tour.id + tour.i} className="lm-tour" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <div className="lm-tour-top">
                <span>{T.t}</span>
                <span>{tour.i + 1} / {T.steps.length}</span>
              </div>
              <div className="lm-tour-bar"><i style={{ width: `${((tour.i + 1) / T.steps.length) * 100}%` }} /></div>
              <p className="lm-tour-edge"><b>{N[step[0]].name}</b> → <b>{N[step[1]].name}</b></p>
              <code>{E.find(([a, b]) => a === step[0] && b === step[1])?.[2]}</code>
              <p>{step[2]}</p>
              <div className="lm-tour-ctl">
                <button disabled={tour.i === 0} onClick={() => move(-1)}>‹ Back</button>
                <button className="pp" onClick={() => move(1)}>{tour.i === T.steps.length - 1 ? 'Finish ✓' : 'Next ›'}</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.div key={shown} className={`lm-detail ${T ? 'compact' : ''}`} style={{ '--c': node.c }} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <span className="lm-kicker">{info.who}</span>
            <h3>{node.name}</h3>
            <p>{info.what}</p>
            {!T && (
              <>
                <div className="lm-fields">
                  {info.fields.map(([k, v]) => (
                    <div key={k} className="lm-field"><span>{k}</span><code>{v}</code></div>
                  ))}
                </div>
                <div className="lm-links">
                  {out.length > 0 && <div className="lm-ltitle">Points to</div>}
                  {out.map(([, b, l]) => (
                    <button key={b} onClick={() => pick(b)}><b>{N[b].name} →</b><code>{l}</code></button>
                  ))}
                  {inc.length > 0 && <div className="lm-ltitle">Pointed to by</div>}
                  {inc.map(([a, , l]) => (
                    <button key={a} onClick={() => pick(a)}><b>← {N[a].name}</b><code>{l}</code></button>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
