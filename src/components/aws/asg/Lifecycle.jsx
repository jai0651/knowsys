'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'

// Instance lifecycle as a clickable state machine.
const S = {
  warmed: { x: 95, y: 80, name: 'Warmed:Stopped', kind: 'pool', what: 'A pre-built instance waiting in the warm pool, stopped. It already ran its user data. On scale-out it moves into the group and is ready far sooner than a fresh launch.', why: 'Apps that take minutes to boot can still scale out quickly.', desired: 'no', traffic: 'no', bill: 'EBS storage only (Stopped). Running pools pay for the instance.' },
  pending: { x: 280, y: 80, name: 'Pending', kind: 'normal', what: 'RunInstances has been called. The instance boots and runs user data.', why: 'Every instance starts here, whether fresh or from the warm pool.', desired: 'yes', traffic: 'no', bill: 'yes' },
  pwait: { x: 465, y: 80, name: 'Pending:Wait', kind: 'hook', what: 'A launch lifecycle hook is holding it. Your script runs now. It ends with CompleteLifecycleAction, or when the heartbeat timeout (3600 s by default) runs out and DefaultResult is applied.', why: 'Lets you finish setup before the instance gets any traffic.', desired: 'yes', traffic: 'no', bill: 'yes' },
  pproceed: { x: 650, y: 80, name: 'Pending:Proceed', kind: 'normal', what: 'The hook finished with CONTINUE. A short step before InService.', why: 'Marks that setup succeeded.', desired: 'yes', traffic: 'no', bill: 'yes' },
  inservice: { x: 835, y: 80, name: 'InService', kind: 'live', what: 'Running and registered with the target groups. Health checks apply once the grace period is over. This is the only state that serves traffic.', why: 'This is what desired capacity counts.', desired: 'yes', traffic: 'yes', bill: 'yes' },
  standby: { x: 835, y: 225, name: 'Standby', kind: 'side', what: 'You moved it here with EnterStandby. It is deregistered from the load balancer and not health-checked, but stays in the group. ExitStandby brings it back.', why: 'Patch or debug a live instance without the group replacing it.', desired: 'no. Decrement desired, or the group launches a replacement', traffic: 'no', bill: 'yes' },
  terminating: { x: 650, y: 330, name: 'Terminating', kind: 'normal', what: 'Chosen for scale-in, found unhealthy, or replaced by an instance refresh. It is deregistered from target groups first, so open connections can drain.', why: 'The group is moving back to desired, or replacing a bad instance.', desired: 'no', traffic: 'draining', bill: 'yes' },
  twait: { x: 465, y: 330, name: 'Terminating:Wait', kind: 'hook', what: 'A terminate lifecycle hook is holding it. Copy logs, finish queue work, deregister from other systems. Same timeout rules as the launch hook.', why: 'Last chance to save anything on the instance.', desired: 'no', traffic: 'no', bill: 'yes' },
  tproceed: { x: 280, y: 330, name: 'Terminating:Proceed', kind: 'normal', what: 'The hook is done. EC2 terminates the instance now.', why: 'Marks that cleanup ended.', desired: 'no', traffic: 'no', bill: 'yes' },
  terminated: { x: 95, y: 330, name: 'Terminated', kind: 'end', what: 'Gone. Root volumes with DeleteOnTermination are deleted. If ReuseOnScaleIn is on and there is a warm pool, a scaled-in instance can go back to the pool instead.', why: 'End of the line.', desired: 'no', traffic: 'no', bill: 'no' },
}

const T = [
  ['warmed', 'pending', 'scale-out'],
  ['pending', 'pwait', 'launch hook'],
  ['pwait', 'pproceed', 'CONTINUE'],
  ['pproceed', 'inservice', ''],
  ['pending', 'inservice', 'no hook', 'skip'],
  ['inservice', 'standby', 'Enter / ExitStandby'],
  ['standby', 'inservice', ''],
  ['inservice', 'terminating', 'scale-in / unhealthy'],
  ['terminating', 'twait', 'terminate hook'],
  ['twait', 'tproceed', 'done / timeout'],
  ['tproceed', 'terminated', ''],
  ['pwait', 'terminating', 'ABANDON / timeout', 'bad'],
]

const PATH = ['pending', 'pwait', 'pproceed', 'inservice', 'terminating', 'twait', 'tproceed', 'terminated']
const W = 150, H = 50

function edge(a, b) {
  const A = S[a], B = S[b]
  if (a === 'pending' && b === 'inservice') return `M${A.x},${A.y - H / 2} C${A.x + 100},${A.y - 85} ${B.x - 100},${B.y - 85} ${B.x},${B.y - H / 2}`
  if (a === 'pwait' && b === 'terminating') return `M${A.x + 30},${A.y + H / 2} C${A.x + 60},${A.y + 140} ${B.x - 80},${B.y - 20} ${B.x - W / 2},${B.y - 8}`
  if (a === 'inservice' && b === 'standby') return `M${A.x + 22},${A.y + H / 2} L${B.x + 22},${B.y - H / 2}`
  if (a === 'standby' && b === 'inservice') return `M${A.x - 22},${A.y - H / 2} L${B.x - 22},${B.y + H / 2}`
  if (a === 'inservice' && b === 'terminating') return `M${A.x - 55},${A.y + H / 2} C${A.x - 70},${A.y + 170} ${B.x + 110},${B.y} ${B.x + W / 2},${B.y}`
  const dx = Math.sign(B.x - A.x)
  return `M${A.x + (dx * W) / 2},${A.y} L${B.x - (dx * W) / 2},${B.y}`
}
const mid = (a, b) => {
  const A = S[a], B = S[b]
  if (a === 'pending' && b === 'inservice') return [(A.x + B.x) / 2, 8]
  if (a === 'pwait' && b === 'terminating') return [A.x + 60, 215]
  if (a === 'inservice' && b === 'standby') return [A.x + 34, 160, 'start']
  if (a === 'standby' && b === 'inservice') return [A.x - 80, 153]
  if (a === 'inservice' && b === 'terminating') return [A.x - 140, 262]
  return [(A.x + B.x) / 2, A.y + H / 2 + 16]
}

export default function Lifecycle() {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.4 })
  const [sel, setSel] = useState('inservice')
  const [follow, setFollow] = useState(-1)
  const s = S[sel]

  useEffect(() => {
    if (follow < 0 || !inView) return
    if (follow >= PATH.length - 1) return
    const t = setTimeout(() => { setFollow(follow + 1); setSel(PATH[follow + 1]) }, 1500)
    return () => clearTimeout(t)
  }, [follow, inView])

  const dot = follow >= 0 ? S[PATH[follow]] : null

  return (
    <div className="asg-life" ref={ref}>
      <div className="asg-life-canvas">
        <div className="asg-life-bar">
          <button className="asg-btn" onClick={() => { setFollow(0); setSel(PATH[0]) }}>▶ Follow one instance</button>
          <span className="asg-legend"><i className="hook" /> lifecycle hook pause <i className="live" /> serves traffic <i className="pool" /> warm pool</span>
        </div>
        <svg viewBox="0 -10 1010 390" className="asg-life-svg" role="group" aria-label="Instance lifecycle states">
          <defs>
            <marker id="asgArr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#475569" />
            </marker>
            <marker id="asgArrRed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#f87171" />
            </marker>
          </defs>
          {T.map(([a, b, l, k]) => {
            const on = a === sel || b === sel
            const [mx, my, anchor = 'middle'] = mid(a, b)
            return (
              <g key={a + b} className={`asg-tr ${k ?? ''} ${on ? 'on' : ''}`}>
                <path d={edge(a, b)} markerEnd={k === 'bad' ? 'url(#asgArrRed)' : 'url(#asgArr)'} />
                {l && <text x={mx} y={my} textAnchor={anchor}>{l}</text>}
              </g>
            )
          })}
          {Object.entries(S).map(([k, n]) => (
            <g
              key={k}
              transform={`translate(${n.x},${n.y})`}
              className={`asg-st ${n.kind} ${sel === k ? 'sel' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={n.name}
              aria-pressed={sel === k}
              onClick={() => { setSel(k); setFollow(-1) }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(k); setFollow(-1) } }}
            >
              <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={n.kind === 'end' ? 25 : 12} />
              <text y={5} textAnchor="middle">{n.name}</text>
              {n.kind === 'hook' && <text y={-31} textAnchor="middle" className="asg-st-tag">⏸ hook</text>}
            </g>
          ))}
          {dot && (
            <motion.circle r={8} className="asg-dot" initial={false} animate={{ cx: dot.x, cy: dot.y + H / 2 + 12 }} transition={{ duration: 0.6, ease: 'easeInOut' }} />
          )}
        </svg>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={sel} className={`asg-life-detail ${s.kind}`} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <span className="asg-kicker">{s.kind === 'hook' ? 'Paused by a lifecycle hook' : s.kind === 'pool' ? 'Warm pool' : s.kind === 'side' ? 'Taken out on purpose' : 'Lifecycle state'}</span>
          <h3>{s.name}</h3>
          <p>{s.what}</p>
          <p className="asg-why"><b>Why it exists:</b> {s.why}</p>
          <div className="asg-facts">
            <div><span>counts toward desired</span><code>{s.desired}</code></div>
            <div><span>gets traffic</span><code>{s.traffic}</code></div>
            <div><span>you pay for the instance</span><code>{s.bill}</code></div>
          </div>
          {follow >= 0 && <p className="asg-follow">Following one instance: step {follow + 1} of {PATH.length}</p>}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
