'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Seg, focusMap } from '../kit'

/* ------------------------------------------------------------------ */
/* IP helpers (plain arithmetic, no bit ops: avoids sign/shift bugs)    */
/* ------------------------------------------------------------------ */

function ip2n(s) {
  const p = String(s).trim().split('.')
  if (p.length !== 4) return null
  let n = 0
  for (const x of p) {
    if (!/^\d{1,3}$/.test(x) || +x > 255) return null
    n = n * 256 + +x
  }
  return n
}
const prefixLen = (cidr) => +cidr.split('/')[1]
function inCidr(ip, cidr) {
  const [a, l] = cidr.split('/')
  const len = +l
  if (len === 0) return true
  const size = 2 ** (32 - len)
  return Math.floor(ip / size) === Math.floor(ip2n(a) / size)
}

/* ------------------------------------------------------------------ */
/* Chapter 2: which table does each subnet use?                         */
/* ------------------------------------------------------------------ */

const TBL_COLOR = { 'rtb-pub': '#22c55e', 'rtb-app-a': '#3b82f6', 'rtb-app-b': '#818cf8', 'rtb-main': '#fb923c' }

const SUBNETS = [
  { id: 'public-a', az: 'a', tier: 'Public', cidr: '10.0.1.0/24', rtb: 'rtb-pub' },
  { id: 'public-b', az: 'b', tier: 'Public', cidr: '10.0.2.0/24', rtb: 'rtb-pub' },
  { id: 'app-a', az: 'a', tier: 'App', cidr: '10.0.11.0/24', rtb: 'rtb-app-a' },
  { id: 'app-b', az: 'b', tier: 'App', cidr: '10.0.12.0/24', rtb: 'rtb-app-b' },
  { id: 'data-a', az: 'a', tier: 'Data', cidr: '10.0.21.0/24', rtb: null },
  { id: 'data-b', az: 'b', tier: 'Data', cidr: '10.0.22.0/24', rtb: null },
]

function assocTables(mainEdited) {
  return {
    'rtb-pub': { main: false, routes: [['10.0.0.0/16', 'local'], ['0.0.0.0/0', 'igw-0f1']] },
    'rtb-app-a': { main: false, routes: [['10.0.0.0/16', 'local'], ['0.0.0.0/0', 'nat-0a1 (AZ-a)']] },
    'rtb-app-b': { main: false, routes: [['10.0.0.0/16', 'local'], ['0.0.0.0/0', 'nat-0b2 (AZ-b)']] },
    'rtb-main': { main: true, routes: mainEdited ? [['10.0.0.0/16', 'local'], ['0.0.0.0/0', 'igw-0f1']] : [['10.0.0.0/16', 'local']] },
  }
}
const kindOf = (routes) => {
  const def = routes.find(([d]) => d === '0.0.0.0/0')
  if (!def) return { k: 'isolated', l: 'isolated' }
  return def[1].startsWith('igw') ? { k: 'public', l: 'public' } : { k: 'private', l: 'private · via NAT' }
}

export function Associations() {
  const [mainEdited, setMainEdited] = useState(false)
  const [focus, setFocus] = useState(null) // subnet id or table id
  const tables = assocTables(mainEdited)
  const tableOf = (s) => s.rtb ?? 'rtb-main'
  const fTable = focus && (tables[focus] ? focus : tableOf(SUBNETS.find((s) => s.id === focus)))

  return (
    <div className="rt-assoc">
      <div className="rt-assoc-bar">
        <span>Scenario</span>
        <Seg label="Scenario" value={mainEdited} onChange={setMainEdited} options={[{ v: false, l: 'Main table kept private' }, { v: true, l: 'Someone added 0.0.0.0/0 → igw to main' }]} />
      </div>
      <div className="rt-assoc-grid">
        <div className="rt-vpc">
          <span className="nest-tag cyan">VPC 10.0.0.0/16</span>
          <div className="rt-azs">
            {['a', 'b'].map((az) => (
              <div key={az} className="rt-az">
                <span className="rt-az-l">AZ-{az}</span>
                {SUBNETS.filter((s) => s.az === az).map((s) => {
                  const t = tableOf(s)
                  const kind = kindOf(tables[t].routes)
                  const on = fTable === t
                  return (
                    <motion.button
                      key={s.id}
                      layout
                      className={`rt-sub ${kind.k} ${fTable && !on ? 'dim' : ''} ${on ? 'on' : ''}`}
                      style={{ '--t': TBL_COLOR[t] }}
                      onMouseEnter={() => setFocus(s.id)} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus(s.id)} onBlur={() => setFocus(null)}
                    >
                      <b>{s.id}</b>
                      <code>{s.cidr}</code>
                      <span className="rt-sub-t">{t}{!s.rtb && <i> (implicit)</i>}</span>
                      <motion.span key={kind.k} className={`rt-kind ${kind.k}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{kind.l}</motion.span>
                    </motion.button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="rt-tables">
          {Object.entries(tables).map(([id, t]) => (
            <div
              key={id}
              className={`rt-table ${fTable && fTable !== id ? 'dim' : ''} ${fTable === id ? 'on' : ''}`}
              style={{ '--t': TBL_COLOR[id] }}
              onMouseEnter={() => setFocus(id)} onMouseLeave={() => setFocus(null)}
            >
              <div className="rt-table-h"><b>{id}</b>{t.main && <span className="rt-main-tag">main</span>}</div>
              {t.routes.map(([d, tg]) => (
                <motion.div key={d + tg} className={`rt-row ${tg === 'local' ? 'local' : ''}`} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>
                  <code>{d}</code><span>→</span><code>{tg}</code>
                </motion.div>
              ))}
              <small>used by: {SUBNETS.filter((s) => tableOf(s) === id).map((s) => s.id).join(', ') || 'nobody'}</small>
            </div>
          ))}
        </div>
      </div>
      <p className={`dp-verdict ${mainEdited ? 'bad' : 'good'}`}>
        {mainEdited
          ? 'data-a and data-b were never associated with a table, so they silently use the main table. One edit to main just made the database subnets public, and every subnet created from now on will be too.'
          : 'The data subnets have no explicit association, so they use the main table. Main has only the local route, so they are isolated: no internet in or out. Hover a subnet or table to see who uses what.'}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 5: the route lab (longest prefix match)                      */
/* ------------------------------------------------------------------ */

const S3_PL = ['52.219.56.0/22', '52.219.60.0/22', '3.5.208.0/22']

function labTables(extra) {
  const local = { d: '10.0.0.0/16', t: 'local' }
  return {
    'rtb-pub': [local, { d: '0.0.0.0/0', t: 'igw-0f1' }],
    'rtb-app-a': [
      local,
      { d: '10.1.0.0/16', t: 'pcx-0d4' },
      ...(extra ? [{ d: '10.1.4.0/24', t: 'tgw-0e5' }] : []),
      { d: '10.2.0.0/16', t: 'pcx-9z9', blackhole: true },
      { d: 'pl-78a54011', pl: S3_PL, t: 'vpce-0c3' },
      { d: '0.0.0.0/0', t: 'nat-0a1' },
    ],
    'rtb-main': [local],
  }
}

const SOURCES = [
  { v: 'public-a', l: 'public-a', cidr: '10.0.1.0/24', rtb: 'rtb-pub' },
  { v: 'app-a', l: 'app-a', cidr: '10.0.11.0/24', rtb: 'rtb-app-a' },
  { v: 'data-a', l: 'data-a', cidr: '10.0.21.0/24', rtb: 'rtb-main' },
]

const PRESETS = [
  { ip: '10.0.21.15', l: 'database (same VPC)' },
  { ip: '203.0.113.10', l: 'internet API' },
  { ip: '52.219.60.10', l: 'S3' },
  { ip: '10.1.4.20', l: 'VPC B' },
  { ip: '10.2.0.9', l: 'old VPC (peering deleted)' },
]

const OUTCOME = {
  local: { k: 'good', node: 'local', path: ['VPC router', 'local'], t: 'Delivered inside the VPC. Routing allows it; security groups and NACLs still decide whether it is accepted.' },
  igw: { k: 'good', node: 'igw', path: ['IGW', 'internet'], t: 'Straight out through the internet gateway. Only works if the instance has a public IP or EIP; otherwise the IGW has nothing to translate it to.' },
  nat: { k: 'good', node: 'nat', path: ['NAT gateway', 'rtb-pub', 'IGW', 'internet'], t: 'To the NAT gateway in public-a, which rewrites the source and routes again through rtb-pub to the IGW. The API sees 198.51.100.7.' },
  vpce: { k: 'good', node: 'vpce', path: ['gateway endpoint', 'S3'], t: 'To S3 through the gateway endpoint. It skips the NAT gateway, so no NAT processing charge.' },
  pcx: { k: 'warn', node: 'pcx', path: ['peering pcx-0d4', 'VPC B'], t: 'Across the peering connection. The reply only works if VPC B has a route 10.0.0.0/16 → pcx-0d4.' },
  tgw: { k: 'good', node: null, path: ['transit gateway', 'TGW route table', 'VPC B'], t: 'To the transit gateway. Its own route table picks the next attachment. This /24 beat the /16 peering route.' },
  blackhole: { k: 'bad', node: 'rtbapp', path: ['✕ dropped'], t: 'Dropped. The route still matches, but its target pcx-9z9 was deleted, so its state is blackhole. AWS does not fall back to 0.0.0.0/0.' },
  none: { k: 'bad', node: 'rtbmain', path: ['✕ dropped'], t: 'No route matches, so the packet is dropped. That is exactly what an isolated subnet is for.' },
}
const kindOfTarget = (r) => (r.blackhole ? 'blackhole' : r.t === 'local' ? 'local' : r.t.split('-')[0])

function evaluate(routes, ip) {
  return routes.map((r) => {
    if (r.pl) {
      const hit = r.pl.find((c) => inCidr(ip, c))
      return { ...r, match: !!hit, len: hit ? prefixLen(hit) : null, via: hit }
    }
    const m = inCidr(ip, r.d)
    return { ...r, match: m, len: m ? prefixLen(r.d) : null }
  })
}

function Evaluation({ src, ip, ipText, extra }) {
  const routes = labTables(extra)[src.rtb]
  const rows = evaluate(routes, ip)
  const best = rows.reduce((b, r, i) => (r.match && (b < 0 || r.len > rows[b].len) ? i : b), -1)
  const [phase, setPhase] = useState(0) // rows checked so far; rows.length + 1 = result shown
  const done = phase > rows.length

  useEffect(() => {
    if (done) return
    const t = setTimeout(() => setPhase((p) => p + 1), phase === 0 ? 150 : 380)
    return () => clearTimeout(t)
  }, [phase, done])

  const out = best < 0 ? OUTCOME.none : OUTCOME[kindOfTarget(rows[best])]

  return (
    <div className="rt-eval">
      <div className="rt-rt">
        <div className="rt-rt-h">
          <span>{src.rtb}{src.rtb === 'rtb-main' && <i> (main, implicit for {src.v})</i>}</span>
          <button className="rt-skip" onClick={() => setPhase(rows.length + 1)} disabled={done}>skip ›</button>
        </div>
        <div className="rt-rt-cols"><span>Destination</span><span>Target</span><span>Match for {ipText}</span></div>
        {rows.map((r, i) => {
          const checked = phase > i
          const win = done && i === best
          return (
            <motion.div key={r.d + r.t} className={`rt-lrow ${checked ? (r.match ? 'hit' : 'miss') : 'wait'} ${win ? 'win' : ''} ${done && !win ? 'lose' : ''} ${r.blackhole ? 'bh' : ''}`} layout>
              <code>{r.d}{r.pl && <small> S3 prefix list</small>}</code>
              <code>{r.t}{r.blackhole && <em> blackhole</em>}</code>
              <span>
                {!checked ? '…' : r.match ? <>✓ /{r.len}{r.via && <small> via {r.via}</small>}{win && <b> longest → wins</b>}</> : '✗ no'}
              </span>
            </motion.div>
          )
        })}
      </div>

      <AnimatePresence>
        {done && (
          <motion.div className={`rt-out ${out.k}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="rt-path">
              {[src.v, src.rtb, ...out.path].map((p, i) => (
                <motion.span key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }}>
                  {i > 0 && <i>→</i>}<b className={p.startsWith('✕') ? 'x' : ''}>{p}</b>
                </motion.span>
              ))}
            </div>
            <p>{out.t}</p>
            {out.node && <button onClick={() => focusMap(out.node)}>See it in the map →</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function RouteLab() {
  const [srcId, setSrcId] = useState('app-a')
  const [text, setText] = useState('52.219.60.10')
  const [extra, setExtra] = useState(false)
  const src = SOURCES.find((s) => s.v === srcId)
  const ip = ip2n(text)

  return (
    <div className="rt-lab">
      <div className="rt-lab-ctl">
        <label><span>1 · Packet leaves from</span>
          <Seg label="Source subnet" value={srcId} onChange={setSrcId} options={SOURCES} />
          <small>{src.cidr} · uses {src.rtb}</small>
        </label>
        <label><span>2 · Going to</span>
          <input className={`rt-ip ${ip === null ? 'bad' : ''}`} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Destination IP" />
          <div className="rt-presets">
            {PRESETS.map((p) => (
              <button key={p.ip} className={text === p.ip ? 'on' : ''} onClick={() => setText(p.ip)}>{p.l}<code>{p.ip}</code></button>
            ))}
          </div>
        </label>
        <label className="rt-check">
          <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />
          <span>Add <code>10.1.4.0/24 → tgw-0e5</code> to rtb-app-a <small>(then send to VPC B)</small></span>
        </label>
      </div>
      {ip === null
        ? <div className="rt-eval"><p className="dbg-empty">"{text}" is not an IPv4 address. Try 10.0.21.15.</p></div>
        : <Evaluation key={`${srcId}|${ip}|${extra}`} src={src} ip={ip} ipText={text.trim()} extra={extra} />}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 6 widgets                                                    */
/* ------------------------------------------------------------------ */

export function NatPerAz() {
  const [mode, setMode] = useState('shared')
  const [down, setDown] = useState(false)
  const natFor = (az) => (mode === 'shared' ? 'a' : az)
  const status = (az) => {
    if (down && az === 'a') return { k: 'bad', t: 'AZ-a is down. Its own instances are gone too.' }
    const n = natFor(az)
    if (down && n === 'a') return { k: 'bad', t: 'No internet: its NAT gateway was in AZ-a.' }
    if (n !== az) return { k: 'warn', t: 'Works, but every byte crosses AZs (extra data charge) and depends on AZ-a.' }
    return { k: 'good', t: 'Uses the NAT in its own AZ.' }
  }
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>One NAT gateway, or one per AZ?</h4>
        <Seg label="NAT layout" value={mode} onChange={setMode} options={[{ v: 'shared', l: '1 shared NAT' }, { v: 'peraz', l: '1 NAT per AZ' }]} />
      </div>
      <div className="rt-nat">
        {['a', 'b'].map((az) => {
          const st = status(az)
          const hasNat = mode === 'peraz' || az === 'a'
          return (
            <div key={az} className={`rt-nat-az ${down && az === 'a' ? 'down' : ''}`}>
              <span className="rt-az-l">AZ-{az}</span>
              <div className="rt-nat-box pub">public-{az} {hasNat && <b className="rt-natgw">nat-0{az === 'a' ? 'a1' : 'b2'}</b>}</div>
              <div className="rt-nat-box app">app-{az} <code>0.0.0.0/0 → nat-0{natFor(az) === 'a' ? 'a1' : 'b2'}</code></div>
              <p className={`rt-st ${st.k}`}>{st.t}</p>
            </div>
          )
        })}
      </div>
      <label className="rt-check"><input type="checkbox" checked={down} onChange={(e) => setDown(e.target.checked)} /><span>Simulate an AZ-a outage</span></label>
      <p className="deep-note">A NAT gateway lives in one AZ. Give each AZ its own NAT gateway and its own private route table pointing at it. Each NAT gateway is billed per hour plus per GB processed, so one per AZ costs more but removes the cross-AZ dependency.</p>
    </div>
  )
}

export function Transit() {
  const [mode, setMode] = useState('peering')
  const P = { A: [90, 150], B: [300, 40], C: [510, 150] }
  const peering = mode === 'peering'
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Can VPC A reach VPC C?</h4>
        <Seg label="Connection type" value={mode} onChange={setMode} options={[{ v: 'peering', l: 'Peering A–B, B–C' }, { v: 'tgw', l: 'Transit gateway' }]} />
      </div>
      <svg viewBox="0 0 600 220" className="rt-transit">
        {peering ? (
          <>
            <line x1={P.A[0]} y1={P.A[1]} x2={P.B[0]} y2={P.B[1]} className="rt-link" />
            <line x1={P.B[0]} y1={P.B[1]} x2={P.C[0]} y2={P.C[1]} className="rt-link" />
            <line x1={P.A[0]} y1={P.A[1]} x2={P.C[0]} y2={P.C[1]} className="rt-link no" />
            <text x={300} y={168} textAnchor="middle" className="rt-x">✕ A → C: not transitive</text>
          </>
        ) : (
          <>
            {Object.values(P).map(([x, y], i) => <line key={i} x1={x} y1={y} x2={300} y2={150} className="rt-link ok" />)}
            <rect x={250} y={132} width={100} height={36} rx={10} className="rt-tgw" />
            <text x={300} y={155} textAnchor="middle" className="rt-tgw-t">tgw-0e5</text>
            <text x={300} y={205} textAnchor="middle" className="rt-ok">✓ A → TGW route table → C</text>
          </>
        )}
        {Object.entries(P).map(([k, [x, y]]) => (
          <g key={k} transform={`translate(${x},${y})`}>
            <rect x={-62} y={-20} width={124} height={40} rx={10} className="rt-vpcbox" />
            <text y={-2} textAnchor="middle" className="rt-vpc-n">VPC {k}</text>
            <text y={13} textAnchor="middle" className="rt-vpc-c">10.{'ABC'.indexOf(k)}.0.0/16</text>
          </g>
        ))}
      </svg>
      <p className="deep-note">
        {peering
          ? 'Peering connects exactly two VPCs. B will not forward A\'s traffic to C, even with routes. You would need a third peering A–C, and with N VPCs that is N×(N−1)/2 connections, each with routes on both sides.'
          : 'Each VPC attaches to the transit gateway and routes 10.0.0.0/8 → tgw-0e5. The TGW has its own route tables (attachments propagate their CIDRs into them), so it can route between any attachments you allow. Good past a handful of VPCs, and for VPN or Direct Connect.'}
      </p>
    </div>
  )
}
