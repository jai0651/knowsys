'use client'

// Shared building blocks for the AWS-Cloud modules: <Module> wraps a list of
// <Chapter id> sections, which use the widgets below.
import Link from 'next/link'
import { Component, createContext, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const Ctx = createContext(null)
const useModule = () => useContext(Ctx)

export const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

/** Select a node in this module's LinkMap and scroll to it (map chapter must have id "links"). */
export const focusMap = (node) => {
  window.dispatchEvent(new CustomEvent('learn:focus', { detail: node }))
  go('links')
}

export function flash(id) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.classList.remove('flash')
  void el.offsetWidth
  el.classList.add('flash')
}

export function Module({ chapters, after, children }) {
  return (
    <Ctx.Provider value={{ chapters, after }}>
      <div className="awsc">{children}</div>
    </Ctx.Provider>
  )
}

/** chapters[] entry: { id, short, title, min, intro, learn, takeaway } */
export function Chapter({ id, children }) {
  const { chapters, after } = useModule()
  const i = chapters.findIndex((c) => c.id === id)
  const ch = chapters[i]
  const next = chapters[i + 1]
  return (
    <section id={ch.id} className="ecs-sec">
      <header className="ch-head">
        <span className="ch-meta">Section {i + 1} of {chapters.length} <i>·</i> {ch.min} min</span>
        <h2>{ch.title}</h2>
        <p>{ch.intro}</p>
        {ch.learn && <div className="ch-learn"><b>You'll learn</b>{ch.learn}</div>}
      </header>
      {children}
      <footer className="ch-foot">
        {ch.takeaway && (
          <div className="ch-take"><span>Key takeaway</span><p>{ch.takeaway}</p></div>
        )}
        {next
          ? <button className="ch-next" onClick={() => go(next.id)}><small>Next · section {i + 2}</small>{next.short} →</button>
          : <Link className="ch-next" href={after.href}><small>{after.kicker}</small>{after.label} →</Link>}
      </footer>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Widgets                                                             */
/* ------------------------------------------------------------------ */

/** items: [{ n, node?, t, c, is, why, like }]; likeLabel prefixes the analogy chip, e.g. "Kitchen". */
export function WhyGrid({ items, likeLabel }) {
  return (
    <div className="why-grid">
      {items.map((w, i) => (
        <motion.article id={`why-${w.n}`} key={w.t} className="why" style={{ '--c': w.c }} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.05 }}>
          <span className="why-n">{w.n}</span>
          <strong>{w.t}</strong>
          <p><b>Is:</b> {w.is}</p>
          <p><b>Exists because:</b> {w.why}</p>
          <div className="why-foot">
            {w.like && <em>{likeLabel && <span>{likeLabel}: </span>}{w.like}</em>}
            {w.node && <button onClick={() => focusMap(w.node)}>See it in the map →</button>}
          </div>
        </motion.article>
      ))}
    </div>
  )
}

/** tabs: [{ id, t, q, el }] */
export function Tabs({ tabs, label }) {
  const [tab, setTab] = useState(tabs[0].id)
  const cur = tabs.find((t) => t.id === tab)
  const onKey = (e) => {
    const i = tabs.findIndex((t) => t.id === tab)
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]
      setTab(n.id)
      e.currentTarget.querySelector(`[data-tab="${n.id}"]`)?.focus()
    }
  }
  return (
    <div className="tabs-wrap">
      <div className="tabs" role="tablist" aria-label={label} onKeyDown={onKey} style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
        {tabs.map((t) => (
          <button key={t.id} data-tab={t.id} role="tab" aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <b>{t.t}</b><small>{t.q}</small>
            {tab === t.id && <motion.span layoutId={`tab-ink-${label}`} className="tab-ink" />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} role="tabpanel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {cur.el}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/** items: [{ s: symptom, c: cause, f: fix, who: [nodeIds] }]; nodes: the LinkMap node table (for names). */
export function Debug({ items, nodes = {} }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(() => new Set())
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  const list = items.filter((d) => terms.every((t) => `${d.s} ${d.c} ${d.f}`.toLowerCase().includes(t)))
  const toggle = (s) => setOpen((o) => { const n = new Set(o); if (n.has(s)) n.delete(s); else n.add(s); return n })
  const allOpen = list.length > 0 && list.every((d) => open.has(d.s))
  return (
    <div className="debug-list">
      <div className="dbg-bar">
        <input type="search" placeholder="Search a symptom or error message…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter symptoms" />
        <button onClick={() => setOpen(allOpen ? new Set() : new Set(list.map((d) => d.s)))}>{allOpen ? 'Collapse all' : 'Expand all'}</button>
      </div>
      {list.length === 0 && <p className="dbg-empty">Nothing matches "{q}". Try a shorter word.</p>}
      {list.map((d) => (
        <div key={d.s} className={`dbg ${open.has(d.s) ? 'open' : ''}`}>
          <button className="dbg-sum" aria-expanded={open.has(d.s)} onClick={() => toggle(d.s)}><span className="dbg-sym">{d.s}</span></button>
          {open.has(d.s) && (
            <div className="dbg-body">
              <div><b>Why</b>{d.c}</div>
              <div><b>Fix</b>{d.f}</div>
              {d.who?.length > 0 && (
                <div className="dbg-who"><b>Look at</b>{d.who.map((w) => <button key={w} onClick={() => focusMap(w)}>{nodes[w]?.name ?? w} ↗</button>)}</div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

/** items: [{ q, o: [options], a: correctIndex, why, ch: chapterId }] */
export function Quiz({ items }) {
  const { chapters } = useModule()
  const [ans, setAns] = useState({})
  const done = Object.keys(ans).length
  const score = items.filter((x, i) => ans[i] === x.a).length
  return (
    <div className="quiz">
      {items.map((x, i) => {
        const picked = ans[i]
        const answered = picked !== undefined
        const ch = chapters.find((c) => c.id === x.ch)
        return (
          <div key={i} className={`qz ${answered ? (picked === x.a ? 'right' : 'wrong') : ''}`}>
            <p className="qz-q"><span>{i + 1}</span>{x.q}</p>
            <div className="qz-opts">
              {x.o.map((o, k) => (
                <button key={k} disabled={answered} className={answered ? (k === x.a ? 'correct' : k === picked ? 'picked' : '') : ''} onClick={() => setAns({ ...ans, [i]: k })}>{o}</button>
              ))}
            </div>
            <AnimatePresence>
              {answered && (
                <motion.div className="qz-why" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                  <b>{picked === x.a ? 'Right.' : 'Not quite.'}</b> {x.why}{' '}
                  {ch && <button onClick={() => go(ch.id)}>Revisit "{ch.short}" →</button>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
      <div className="qz-score">
        {done < items.length
          ? <span>{done} of {items.length} answered</span>
          : <span><b>{score} / {items.length}.</b> {score === items.length ? 'You have the model.' : 'Follow the "Revisit" links for the ones you missed.'}</span>}
        {done > 0 && <button onClick={() => setAns({})}>Try again</button>}
      </div>
    </div>
  )
}

/** Segmented single-choice control. options: [{ v, l }] or plain values. */
export function Seg({ options, value, onChange, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const v = typeof o === 'object' ? o.v : o
        const l = typeof o === 'object' ? o.l : o
        return <button key={String(v)} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
      })}
    </div>
  )
}

/** Keeps a crashing widget (e.g. no WebGL) from blanking the whole page. */
export class Safe extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="safe-fallback">
        <b>{this.props.title ?? 'This interactive part could not load.'}</b>
        <span>{this.props.hint ?? 'Your browser may have WebGL turned off. Everything else on the page still works.'}</span>
      </div>
    )
  }
}
