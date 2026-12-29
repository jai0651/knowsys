'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Seg } from '../kit'

// A small, deterministic model of three edge locations and one cache policy.
// Each request advances a simulated clock by STEP seconds.

const STEP = 5
const POPS = [
  { id: 'BOM', city: 'Mumbai' },
  { id: 'FRA', city: 'Frankfurt' },
  { id: 'IAD', city: 'Virginia' },
]
const USERS = [
  { id: 'u1', pop: 'BOM', lang: 'hi' }, { id: 'u2', pop: 'BOM', lang: 'en' },
  { id: 'u3', pop: 'FRA', lang: 'de' }, { id: 'u4', pop: 'FRA', lang: 'en' },
  { id: 'u5', pop: 'IAD', lang: 'en' }, { id: 'u6', pop: 'IAD', lang: 'es' },
]
// [path, weight]. ?v and ?w change the response. utm_source does not.
const PATHS = [
  ['/img/logo.png', 5], ['/img/logo.png?utm_source=twitter', 3], ['/img/logo.png?utm_source=mail', 2],
  ['/img/hero.jpg?w=800', 3], ['/img/hero.jpg?w=400', 2], ['/app.js?v=$V', 4],
]
const MEANINGFUL = ['v', 'w']

function rng(seed) {
  let a = seed
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const split = (p) => {
  const [base, q = ''] = p.split('?')
  const params = q ? q.split('&').map((kv) => kv.split('=')) : []
  return { base, params }
}
// What the origin would return for this URL (only meaningful params matter)
const contentOf = (p) => {
  const { base, params } = split(p)
  const m = params.filter(([k]) => MEANINGFUL.includes(k)).map((kv) => kv.join('=')).join('&')
  return m ? `${base}?${m}` : base
}
function keyOf(p, u, cfg) {
  const { base, params } = split(p)
  const qs = cfg.qs === 'none' ? [] : cfg.qs === 'all' ? params : params.filter(([k]) => MEANINGFUL.includes(k))
  let k = base + (qs.length ? '?' + qs.map((kv) => kv.join('=')).join('&') : '')
  if (cfg.hdr) k += ` · lang=${u.lang}`
  if (cfg.cookie) k += ` · session=${u.id}`
  return k
}

const empty = () => ({
  t: 0, ver: 3, origin: 0, wrong: 0, n: 0,
  pops: Object.fromEntries(POPS.map((p) => [p.id, { cache: {}, hit: 0, miss: 0 }])),
  log: [],
})

function send(state, cfg, rand, count) {
  const s = { ...state, pops: Object.fromEntries(Object.entries(state.pops).map(([k, v]) => [k, { ...v, cache: { ...v.cache } }])), log: [...state.log] }
  const total = PATHS.reduce((a, [, w]) => a + w, 0)
  for (let i = 0; i < count; i++) {
    s.t += STEP
    s.n += 1
    const u = USERS[Math.floor(rand() * USERS.length)]
    let r = rand() * total, path = PATHS[0][0]
    for (const [p, w] of PATHS) { if ((r -= w) < 0) { path = p; break } }
    path = path.replace('$V', s.ver)
    const pop = s.pops[u.pop]
    const key = keyOf(path, u, cfg)
    const need = contentOf(path)
    const entry = pop.cache[key]
    let res
    if (entry && entry.exp > s.t) {
      pop.hit += 1
      if (entry.content !== need) { s.wrong += 1; res = 'wrong' } else res = 'hit'
    } else {
      pop.miss += 1
      s.origin += 1
      pop.cache[key] = { exp: s.t + cfg.ttl, content: need, at: s.t }
      res = 'miss'
    }
    s.log.unshift({ id: s.n, pop: u.pop, user: u.id, path, key, res, served: entry?.content })
  }
  s.log = s.log.slice(0, 8)
  return s
}

function advice(cfg) {
  const out = []
  if (cfg.cookie) out.push(['bad', 'Cookies are in the key. Every visitor has their own session cookie, so nobody ever shares a cached copy.'])
  if (cfg.hdr) out.push(['warn', 'Accept-Language is in the key, but these files are the same in every language. It only splits the cache.'])
  if (cfg.qs === 'all') out.push(['warn', 'All query strings are in the key, so utm_source=twitter and utm_source=mail cache the same logo twice.'])
  if (cfg.qs === 'none') out.push(['bad', 'No query strings in the key: ?w=400 and ?w=800 share one entry, and after a deploy ?v=4 can get the cached v=3. Watch for WRONG.'])
  if (!out.length) out.push(['good', 'Only the values that change the response (v and w) are in the key. Best hit ratio with no wrong answers.'])
  return out
}

const TTLS = [{ v: 30, l: '30 s' }, { v: 300, l: '5 min' }, { v: 86400, l: '1 day' }]

const CFG0 = { qs: 'all', hdr: false, cookie: true, ttl: 300 }
const seeded = () => send(empty(), CFG0, rng(99), 30)

export default function CacheSim() {
  const [cfg, setCfg] = useState(CFG0)
  const [state, setState] = useState(seeded)
  const [auto, setAuto] = useState(false)
  const rand = useRef(rng(7))
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const set = (patch) => {
    cfgRef.current = { ...cfgRef.current, ...patch }
    setCfg((c) => ({ ...c, ...patch }))
    setState(empty())
    rand.current = rng(7)
  }
  const fire = (n) => setState((s) => send(s, cfgRef.current, rand.current, n))

  useEffect(() => {
    if (!auto) return
    const t = setInterval(() => setState((s) => send(s, cfgRef.current, rand.current, 1)), 350)
    return () => clearInterval(t)
  }, [auto])

  const hits = POPS.reduce((a, p) => a + state.pops[p.id].hit, 0)
  const misses = POPS.reduce((a, p) => a + state.pops[p.id].miss, 0)
  const ratio = hits + misses ? Math.round((hits / (hits + misses)) * 100) : 0

  return (
    <div className="edge-sim">
      <div className="edge-sim-cfg deep-card">
        <div className="edge-sim-title">Cache policy</div>
        <label><span>Query strings in key</span>
          <Seg label="query strings" value={cfg.qs} onChange={(v) => set({ qs: v })} options={[{ v: 'none', l: 'none' }, { v: 'all', l: 'all' }, { v: 'allow', l: 'allowlist: v, w' }]} />
        </label>
        <label><span>Headers in key</span>
          <Seg label="headers" value={cfg.hdr} onChange={(v) => set({ hdr: v })} options={[{ v: false, l: 'none' }, { v: true, l: 'Accept-Language' }]} />
        </label>
        <label><span>Cookies in key</span>
          <Seg label="cookies" value={cfg.cookie} onChange={(v) => set({ cookie: v })} options={[{ v: false, l: 'none' }, { v: true, l: 'all' }]} />
        </label>
        <label><span>TTL (default)</span>
          <Seg label="TTL" value={cfg.ttl} onChange={(v) => set({ ttl: v })} options={TTLS} />
        </label>
        <div className="edge-advice">
          {advice(cfg).map(([k, t]) => <p key={t} className={`dp-verdict ${k}`}>{t}</p>)}
        </div>
        <p className="edge-small">Changing the policy starts a fresh cache and fresh counters, so you can compare settings fairly. Requests come from 6 users in 3 cities, each with their own session cookie.</p>
      </div>

      <div className="edge-sim-main">
        <div className="edge-sim-ctl">
          <button className="pp" onClick={() => setAuto(!auto)}>{auto ? '❚❚ Stop traffic' : '▶ Start traffic'}</button>
          <button onClick={() => fire(1)}>Send 1</button>
          <button onClick={() => fire(25)}>Send 25</button>
          <button onClick={() => setState((s) => ({ ...s, ver: s.ver + 1 }))}>🚀 Deploy app.js v{state.ver + 1}</button>
          <button onClick={() => setState((s) => ({ ...s, pops: Object.fromEntries(Object.entries(s.pops).map(([k, v]) => [k, { ...v, cache: {} }])) }))}>🧹 Invalidate /*</button>
          <button className="ghost" onClick={() => { setState(empty()); rand.current = rng(7) }}>↺ Reset</button>
        </div>

        <div className="edge-stats">
          <div className="edge-ratio"><b>{ratio}%</b><span>hit ratio</span><i style={{ width: `${ratio}%` }} /></div>
          <div><b>{state.n}</b><span>requests</span></div>
          <div><b>{state.origin}</b><span>origin fetches</span></div>
          <div className={state.wrong ? 'bad' : ''}><b>{state.wrong}</b><span>wrong file served</span></div>
          <div><b>t={state.t}s</b><span>sim clock · app.js v{state.ver}</span></div>
        </div>

        <div className="edge-pops">
          {POPS.map((p) => {
            const pop = state.pops[p.id]
            const entries = Object.entries(pop.cache).filter(([, e]) => e.exp > state.t).sort((a, b) => b[1].at - a[1].at)
            return (
              <div key={p.id} className="edge-pop">
                <div className="edge-pop-head"><b>{p.id}</b> {p.city}<span><em className="hit">{pop.hit} hit</em> · <em className="miss">{pop.miss} miss</em></span></div>
                <div className="edge-keys">
                  {entries.length === 0 && <p className="edge-small">empty</p>}
                  <AnimatePresence initial={false}>
                    {entries.slice(0, 7).map(([k, e]) => (
                      <motion.div key={k} layout className="edge-key" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                        <code title={k}>{k}</code>
                        <i style={{ width: `${Math.max(0, Math.min(1, (e.exp - state.t) / cfg.ttl)) * 100}%` }} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {entries.length > 7 && <p className="edge-small">+{entries.length - 7} more cached keys</p>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="edge-log">
          <div className="sim-ptitle">Last requests</div>
          {state.log.length === 0 && <p className="edge-small">Press "Start traffic" or "Send 25".</p>}
          {state.log.map((l) => (
            <div key={l.id} className="edge-log-row">
              <span className="edge-log-pop">{l.pop} {l.user}</span>
              <code>GET {l.path}</code>
              <span className={`edge-res ${l.res}`}>{l.res === 'hit' ? 'HIT' : l.res === 'miss' ? 'MISS → origin' : `WRONG: got ${l.served}`}</span>
            </div>
          ))}
        </div>
        <p className="edge-small">Invalidating costs nothing for the first 1,000 paths a month, and a wildcard like /* counts as one path. Versioned file names (app.4f2c.js) avoid the need entirely.</p>
      </div>
    </div>
  )
}
