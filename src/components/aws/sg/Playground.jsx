'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Seg } from '../kit'

// A packet from a client to a web server at 10.0.1.20 in subnet public-a,
// and the reply back. You edit the NACL and SG, then watch each checkpoint decide.

const SERVER = '10.0.1.20'
const EPH = 51544
const CLIENTS = {
  inet: { ip: '203.0.113.7', l: 'Internet user 203.0.113.7' },
  office: { ip: '198.51.100.10', l: 'Office 198.51.100.10' },
}
const PORTS = ['ALL', '22', '80', '443', '3306', '1024-65535']
const CIDRS = ['0.0.0.0/0', '203.0.113.0/24', '198.51.100.0/24', '10.0.0.0/16']

let uid = 0
const r = (num, action, port, cidr) => ({ id: ++uid, num, action, port, cidr })
const s = (port, cidr) => ({ id: ++uid, port, cidr })

const PRESETS = {
  working: {
    l: 'Working setup',
    note: 'NACL allows 443 in and ephemeral ports out. Try port 22 from both clients, then switch to other presets.',
    naclIn: [r(100, 'allow', '443', '0.0.0.0/0'), r(110, 'allow', '22', '198.51.100.0/24')],
    naclOut: [r(100, 'allow', '1024-65535', '0.0.0.0/0')],
    sgIn: [s('443', '0.0.0.0/0'), s('22', '198.51.100.0/24')],
  },
  noeph: {
    l: 'Forgot ephemeral ports',
    note: 'The request gets in and the server answers, but the reply dies at the NACL. Outbound only allows port 443, and the client is listening on 51544.',
    naclIn: [r(100, 'allow', '443', '0.0.0.0/0')],
    naclOut: [r(100, 'allow', '443', '0.0.0.0/0')],
    sgIn: [s('443', '0.0.0.0/0')],
  },
  empty: {
    l: 'New custom NACL',
    note: 'A custom NACL starts with only the * deny rule, in both directions. Everything is blocked until you add rules.',
    naclIn: [],
    naclOut: [],
    sgIn: [s('443', '0.0.0.0/0')],
  },
  default: {
    l: 'Default NACL',
    note: 'The VPC\'s default NACL allows all traffic in and out. Only the security group is doing any filtering here.',
    naclIn: [r(100, 'allow', 'ALL', '0.0.0.0/0')],
    naclOut: [r(100, 'allow', 'ALL', '0.0.0.0/0')],
    sgIn: [s('443', '0.0.0.0/0')],
  },
  block: {
    l: 'Block one network',
    note: 'Rule 90 denies 203.0.113.0/24 before rule 100 allows everyone. Send from the internet user, then change 90 to 200 and send again.',
    naclIn: [r(90, 'deny', 'ALL', '203.0.113.0/24'), r(100, 'allow', '443', '0.0.0.0/0')],
    naclOut: [r(100, 'allow', '1024-65535', '0.0.0.0/0')],
    sgIn: [s('443', '0.0.0.0/0')],
  },
}

const toInt = (ip) => ip.split('.').reduce((a, o) => ((a << 8) + Number(o)) >>> 0, 0)
function inCidr(ip, cidr) {
  const [base, len] = cidr.split('/')
  const bits = Number(len)
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0
  return ((toInt(ip) & mask) >>> 0) === ((toInt(base) & mask) >>> 0)
}
function portMatch(rule, p) {
  if (rule === 'ALL') return true
  if (rule.includes('-')) { const [a, b] = rule.split('-').map(Number); return p >= a && p <= b }
  return Number(rule) === p
}

function nacl(rules, ip, port, dir) {
  const hit = [...rules].sort((a, b) => a.num - b.num).find((x) => inCidr(ip, x.cidr) && portMatch(x.port, port))
  if (!hit) return { ok: false, why: `No numbered rule matched, so the final * rule denies it.`, rule: '*' }
  return {
    ok: hit.action === 'allow',
    rule: String(hit.num),
    why: `Rule ${hit.num} is the first match: ${hit.action} ${hit.port === 'ALL' ? 'all traffic' : 'TCP ' + hit.port} ${dir} ${hit.cidr}.`,
  }
}

function evaluate(cfg, clientIp, port) {
  const st = []
  const a = nacl(cfg.naclIn, clientIp, port, 'from')
  st.push({ id: 'naclIn', ...a, what: `inbound: from ${clientIp}, to port ${port}` })
  if (!a.ok) return st
  const sg = cfg.sgIn.find((x) => inCidr(clientIp, x.cidr) && portMatch(x.port, port))
  st.push(sg
    ? { id: 'sgIn', ok: true, what: `inbound: TCP ${port} from ${clientIp}`, why: `Rule "TCP ${sg.port} from ${sg.cidr}" allows it. The SG now tracks this connection.` }
    : { id: 'sgIn', ok: false, what: `inbound: TCP ${port} from ${clientIp}`, why: 'No inbound rule allows it, so it is dropped. SGs have no deny rules: no allow means no.' })
  if (!sg) return st
  st.push({ id: 'srv', ok: true, what: `server answers from :${port}`, why: `Reply: ${SERVER}:${port} → ${clientIp}:${EPH}.` })
  st.push({ id: 'sgOut', ok: true, what: 'outbound reply', why: cfg.sgOut
    ? 'Tracked connection, so the reply is allowed. The outbound rules are not even consulted.'
    : 'Outbound rules are empty, but this is a reply to a tracked connection, so it is still allowed.' })
  const b = nacl(cfg.naclOut, clientIp, EPH, 'to')
  st.push({ id: 'naclOut', ...b, what: `outbound: to ${clientIp}, port ${EPH}`, why: b.why + (b.ok ? '' : ' The NACL is stateless: it does not know this is a reply.') })
  if (!b.ok) return st
  st.push({ id: 'cli', ok: true, what: 'reply delivered', why: 'Round trip complete.' })
  return st
}

const STOPS = [
  { id: 'naclIn', t: 'NACL', d: 'inbound', leg: 'req' },
  { id: 'sgIn', t: 'Security group', d: 'inbound', leg: 'req' },
  { id: 'srv', t: 'Server', d: SERVER, leg: 'req' },
  { id: 'sgOut', t: 'Security group', d: 'outbound', leg: 'res' },
  { id: 'naclOut', t: 'NACL', d: 'outbound', leg: 'res' },
  { id: 'cli', t: 'Client', d: `:${EPH}`, leg: 'res' },
]

function NaclEditor({ title, rules, onChange, dir }) {
  const sorted = [...rules].sort((a, b) => a.num - b.num)
  const set = (id, k, v) => onChange(rules.map((x) => (x.id === id ? { ...x, [k]: v } : x)))
  const add = () => onChange([...rules, r(rules.length ? Math.max(...rules.map((x) => x.num)) + 10 : 100, 'allow', '443', '0.0.0.0/0')])
  return (
    <div className="sg-ed">
      <div className="sg-ed-head"><b>{title}</b><button onClick={add}>+ rule</button></div>
      <div className="sg-rule sg-rule-h"><span>#</span><span>action</span><span>port</span><span>{dir === 'in' ? 'source' : 'destination'}</span><span /></div>
      {sorted.map((x) => (
        <div key={x.id} className={`sg-rule ${x.action}`}>
          <input type="number" min={1} max={32766} value={x.num} aria-label="rule number" onChange={(e) => set(x.id, 'num', Number(e.target.value) || 1)} />
          <button className={`sg-act ${x.action}`} onClick={() => set(x.id, 'action', x.action === 'allow' ? 'deny' : 'allow')}>{x.action}</button>
          <select value={x.port} aria-label="port" onChange={(e) => set(x.id, 'port', e.target.value)}>{PORTS.map((p) => <option key={p}>{p}</option>)}</select>
          <select value={x.cidr} aria-label="cidr" onChange={(e) => set(x.id, 'cidr', e.target.value)}>{CIDRS.map((p) => <option key={p}>{p}</option>)}</select>
          <button className="sg-x" aria-label="remove rule" onClick={() => onChange(rules.filter((y) => y.id !== x.id))}>×</button>
        </div>
      ))}
      <div className="sg-rule deny is-fixed"><span>*</span><span className="sg-act deny">deny</span><span>ALL</span><span>0.0.0.0/0</span><span /></div>
    </div>
  )
}

function SgEditor({ rules, onChange, out, setOut }) {
  const set = (id, k, v) => onChange(rules.map((x) => (x.id === id ? { ...x, [k]: v } : x)))
  return (
    <div className="sg-ed">
      <div className="sg-ed-head"><b>web-sg · inbound</b><button onClick={() => onChange([...rules, s('80', '0.0.0.0/0')])}>+ rule</button></div>
      <div className="sg-rule sg-rule-h sg3"><span>action</span><span>port</span><span>source</span><span /></div>
      {rules.map((x) => (
        <div key={x.id} className="sg-rule sg3 allow">
          <span className="sg-act allow">allow</span>
          <select value={x.port} aria-label="port" onChange={(e) => set(x.id, 'port', e.target.value)}>{PORTS.filter((p) => p !== '1024-65535').map((p) => <option key={p}>{p}</option>)}</select>
          <select value={x.cidr} aria-label="source" onChange={(e) => set(x.id, 'cidr', e.target.value)}>{CIDRS.map((p) => <option key={p}>{p}</option>)}</select>
          <button className="sg-x" aria-label="remove rule" onClick={() => onChange(rules.filter((y) => y.id !== x.id))}>×</button>
        </div>
      ))}
      {rules.length === 0 && <p className="sg-empty">No inbound rules. Nothing can start a connection to this server.</p>}
      <p className="sg-note">No deny rules exist in a security group, and there is no rule order. If any rule allows it, it is allowed.</p>
      <div className="sg-ed-head sg-mt"><b>web-sg · outbound</b></div>
      <label className="sg-toggle">
        <input type="checkbox" checked={out} onChange={(e) => setOut(e.target.checked)} />
        <span>allow all traffic to 0.0.0.0/0 <small>(the default)</small></span>
      </label>
      <p className="sg-note">Untick it. Replies still get out, because the SG is stateful. Only new outbound connections from the server would be blocked.</p>
    </div>
  )
}

export default function Playground() {
  const [preset, setPreset] = useState('working')
  const [cfg, setCfg] = useState(() => ({ naclIn: PRESETS.working.naclIn, naclOut: PRESETS.working.naclOut, sgIn: PRESETS.working.sgIn, sgOut: true }))
  const [client, setClient] = useState('inet')
  const [port, setPort] = useState(443)
  const [run, setRun] = useState(null) // { stages, phase, client, port }

  const edit = (k) => (v) => { setCfg((c) => ({ ...c, [k]: v })); setRun(null) }
  const loadPreset = (k) => {
    const p = PRESETS[k]
    setPreset(k)
    setCfg({ naclIn: p.naclIn.map((x) => ({ ...x })), naclOut: p.naclOut.map((x) => ({ ...x })), sgIn: p.sgIn.map((x) => ({ ...x })), sgOut: true })
    setRun(null)
  }
  const send = () => setRun({ stages: evaluate(cfg, CLIENTS[client].ip, port), phase: 0, client, port })

  useEffect(() => {
    if (!run || run.phase >= run.stages.length) return
    const t = setTimeout(() => setRun((x) => x && { ...x, phase: x.phase + 1 }), 650)
    return () => clearTimeout(t)
  }, [run])

  const shown = run ? run.stages.slice(0, run.phase) : []
  const done = run && run.phase >= run.stages.length
  const last = run?.stages[run.stages.length - 1]
  const failed = done && !last.ok
  const ok = done && last.ok
  const at = run ? Math.max(0, Math.min(run.phase, run.stages.length) - 1) : -1
  const ip = CLIENTS[run?.client ?? client].ip
  const reqAccepted = run && run.stages.length > 2
  const flow = done ? [
    `2 123456789012 eni-0f3a ${ip} ${SERVER} ${EPH} ${run.port} 6 4 240 1731000000 1731000060 ${reqAccepted ? 'ACCEPT' : 'REJECT'} OK`,
    ...(reqAccepted ? [`2 123456789012 eni-0f3a ${SERVER} ${ip} ${run.port} ${EPH} 6 4 520 1731000000 1731000060 ${ok ? 'ACCEPT' : 'REJECT'} OK`] : []),
  ] : []

  return (
    <div className="sg-play">
      <div className="sg-presets">
        <span>Start from</span>
        <Seg options={Object.entries(PRESETS).map(([v, p]) => ({ v, l: p.l }))} value={preset} onChange={loadPreset} label="Preset" />
      </div>
      <p className="sg-preset-note">{PRESETS[preset].note}</p>

      <div className="sg-send">
        <div><span>From</span><Seg options={Object.entries(CLIENTS).map(([v, c]) => ({ v, l: c.l }))} value={client} onChange={(v) => { setClient(v); setRun(null) }} label="Client" /></div>
        <div><span>To port</span><Seg options={[443, 22, 80, 3306].map((p) => ({ v: p, l: String(p) }))} value={port} onChange={(v) => { setPort(v); setRun(null) }} label="Port" /></div>
        <button className="sg-go" onClick={send}>Send packet ▶</button>
      </div>

      <div className="sg-track">
        <div className="sg-legs"><span className="req">request →</span><span className="res">← reply (to the client's ephemeral port {EPH})</span></div>
        <div className="sg-stops">
          {STOPS.map((st, i) => {
            const res = shown.find((x) => x.id === st.id)
            return (
              <div key={st.id} className={`sg-stop ${st.leg} ${res ? (res.ok ? 'pass' : 'fail') : ''} ${run && i === at && !done ? 'now' : ''}`}>
                <b>{st.t}</b><small>{st.d}</small>
                <span className="sg-mark">{res ? (res.ok ? '✓' : '✗') : ''}</span>
              </div>
            )
          })}
          {run && (
            <motion.div className={`sg-pkt ${failed ? 'dead' : ''}`} animate={{ left: `calc(${(at + 0.5) * (100 / STOPS.length)}% - 9px)` }} initial={{ left: '-20px' }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} />
          )}
        </div>
        <div className="sg-log">
          {!run && <p className="sg-idle">Pick a client and port, then send. Each checkpoint will explain its decision here.</p>}
          <AnimatePresence initial={false}>
            {shown.map((x) => (
              <motion.div key={x.id} className={`sg-line ${x.ok ? 'pass' : 'fail'}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                <span>{STOPS.find((y) => y.id === x.id).t} {STOPS.find((y) => y.id === x.id).d}</span>
                <p><code>{x.what}</code> {x.why}</p>
              </motion.div>
            ))}
          </AnimatePresence>
          {done && (
            <div className={`sg-verdict ${ok ? 'good' : 'bad'}`}>
              {ok ? 'Delivered both ways.' : last.id === 'naclOut' ? 'The server got the request, but the client never sees a reply. It will time out.' : 'Dropped silently. The client sees a timeout, not "connection refused".'}
            </div>
          )}
          {flow.length > 0 && (
            <div className="sg-flow">
              <span>VPC flow log records</span>
              {flow.map((l) => <code key={l} className={l.includes('REJECT') ? 'rej' : ''}>{l}</code>)}
            </div>
          )}
        </div>
      </div>

      <div className="sg-eds">
        <div className="sg-col">
          <div className="sg-col-t">Network ACL on subnet public-a <em>stateless · numbered · first match wins</em></div>
          <NaclEditor title="inbound" rules={cfg.naclIn} onChange={edit('naclIn')} dir="in" />
          <NaclEditor title="outbound" rules={cfg.naclOut} onChange={edit('naclOut')} dir="out" />
        </div>
        <div className="sg-col">
          <div className="sg-col-t">Security group on the server's ENI <em>stateful · allow only</em></div>
          <SgEditor rules={cfg.sgIn} onChange={edit('sgIn')} out={cfg.sgOut} setOut={edit('sgOut')} />
        </div>
      </div>
    </div>
  )
}
