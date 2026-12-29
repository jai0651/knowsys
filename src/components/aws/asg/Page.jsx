'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Chapter, Debug, Module, Quiz, Safe, Seg, Tabs, WhyGrid, focusMap, flash } from '../kit'
import '../aws.css'
import './asg.css'
import META from '../../../../content/aws/auto-scaling.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import { COLS, E, INFO, N, TOURS } from './mapData'
import { LANES, STATUSES, STEPS } from './scaleData'
import Lifecycle from './Lifecycle'
import Playground from './Playground'


const WHY = [
  { n: '1', node: 'lt', t: 'Launch template', c: '#67e8f9', is: 'A versioned blueprint: AMI, instance type, security groups, IAM role, disks, user data.', why: 'The group must launch identical instances at 3 am without asking you.', like: 'The new-hire handbook' },
  { n: '2', node: 'asg', t: 'Auto Scaling Group', c: '#22d3ee', is: 'A controller with three numbers: min, desired, max. It keeps running instances equal to desired, across AZs.', why: 'Instances die. Something has to notice and launch a replacement, forever.', like: 'The manager with a headcount' },
  { n: '3', node: 'tg', t: 'Health checks', c: '#fbbf24', is: 'How the group decides an instance is broken. EC2 checks the VM. ELB also checks your app through the target group.', why: 'A running VM with a crashed app is useless, but looks fine to EC2.', like: 'Checking who can actually work' },
  { n: '4', node: 'policy', t: 'Scaling policy', c: '#fbbf24', is: 'The rule that changes desired. Target tracking: "keep CPU at 50%". Step: "+1 above 70%". Scheduled: "8 at 9 am".', why: 'Desired should follow demand without a human watching graphs.', like: '"Open a lane when the queue is long"' },
  { n: '5', node: 'alarm', t: 'Metric + alarm', c: '#4ade80', is: 'CloudWatch averages a metric (CPU, requests per target) over the group. An alarm fires when it crosses a line for long enough.', why: 'Policies need a signal that is steady, not one noisy instance.', like: 'Someone counting the queue' },
  { n: '6', node: 'tg', t: 'Target group', c: '#ff9f43', is: 'The list of instances the load balancer may send traffic to. The group registers and deregisters instances in it.', why: 'New instances must get traffic, and leaving ones must stop getting it first.', like: 'The list of open lanes' },
]

/* ------------------------------ deep dives ----------------------------- */

const HC = {
  crash: { l: 'App process crashes', ec2: { k: 'bad', t: 'Nothing happens. The VM passes its status checks, so the group thinks it\'s fine. The ALB stops sending it traffic, so you quietly lose capacity.' }, elb: { k: 'good', t: 'The target fails GET /health, the group marks the instance Unhealthy, terminates it and launches a replacement.' } },
  hw: { l: 'Host hardware fails', ec2: { k: 'good', t: 'The EC2 status check fails. The group replaces the instance.' }, elb: { k: 'good', t: 'Same: ELB health checks include the EC2 status checks too.' } },
  slow: { l: 'App takes 4 min to boot', ec2: { k: 'good', t: 'EC2 checks pass as soon as the VM is up, so nothing is replaced. Traffic still waits for the target group to see it healthy.' }, elb: { k: 'warn', t: 'Depends on the grace period. With 300 s the app has time to start. With 60 s the instance is marked unhealthy while still booting, and you get a launch-terminate loop.' } },
}

function HealthChecks() {
  const [sc, setSc] = useState('crash')
  const [type, setType] = useState('elb')
  const r = HC[sc][type]
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>EC2 vs ELB health checks</h4>
        <Seg label="Health check type" options={[{ v: 'ec2', l: 'HealthCheckType: EC2' }, { v: 'elb', l: 'HealthCheckType: ELB' }]} value={type} onChange={setType} />
      </div>
      <div className="asg-hc-row">
        <span>What goes wrong?</span>
        <Seg label="Scenario" options={Object.entries(HC).map(([v, x]) => ({ v, l: x.l }))} value={sc} onChange={setSc} />
      </div>
      <motion.p key={sc + type} className={`dp-verdict ${r.k}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>{r.t}</motion.p>
      <table className="tbl asg-tbl">
        <tbody>
          <tr><td><code>EC2</code></td><td>Default. Only the instance status checks: is the VM reachable and the host healthy?</td></tr>
          <tr><td><code>ELB</code></td><td>EC2 checks plus the target group's health checks. Use it whenever the group is behind a load balancer.</td></tr>
          <tr><td><code>HealthCheckGracePeriod</code></td><td>Seconds after an instance goes InService before failed health checks count. The console defaults to 300 s. Set it longer than your boot-to-healthy time.</td></tr>
        </tbody>
      </table>
      <p className="deep-note">Replacement is always <b>terminate first, then launch</b>. During that gap you run one short, so keep some headroom.</p>
    </div>
  )
}

function Termination() {
  return (
    <div className="deep-card">
      <h4>Which instance goes first on scale-in?</h4>
      <ol className="asg-order">
        <li><b>The AZ with the most instances</b> (not protected from scale-in). This keeps AZs balanced.</li>
        <li><b>Allocation strategy</b> for mixed groups: pick the one that keeps the On-Demand / Spot mix right.</li>
        <li><b>Oldest launch template or configuration</b>: instances on an older version go first.</li>
        <li><b>Closest to the next billing hour</b>: a leftover from hourly billing, rarely matters now.</li>
        <li><b>Random</b> among whatever ties remain.</li>
      </ol>
      <p className="deep-note">That is the <code className="asg-ic">Default</code> policy. You can list others instead: <code className="asg-ic">OldestInstance</code>, <code className="asg-ic">NewestInstance</code>, <code className="asg-ic">OldestLaunchTemplate</code>, <code className="asg-ic">ClosestToNextInstanceHour</code>, <code className="asg-ic">AllocationStrategy</code>, or your own Lambda function. AZ balancing still comes first.</p>
      <p className="deep-note"><b>AZRebalance</b>: if AZs drift out of balance (say an AZ was down), the group launches in the short AZ <i>before</i> terminating in the full one. While doing that it can briefly go above max, by 10% or 1 instance, whichever is larger.</p>
    </div>
  )
}

function Refresh() {
  const [minH, setMinH] = useState(90)
  const total = 10
  const batch = Math.max(1, total - Math.ceil((total * minH) / 100))
  const rounds = Math.ceil(total / batch)
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Instance refresh</h4>
        <Seg label="Minimum healthy percentage" options={[{ v: 90, l: 'min healthy 90%' }, { v: 70, l: '70%' }, { v: 50, l: '50%' }]} value={minH} onChange={setMinH} />
      </div>
      <p className="deep-note" style={{ marginTop: 0 }}>You changed the launch template. Existing instances still run the old version. <code className="asg-ic">StartInstanceRefresh</code> replaces them in batches.</p>
      <div className="asg-refresh">
        {Array.from({ length: rounds + 1 }).map((_, r) => (
          <div key={r} className="asg-ref-row">
            <small>{r === 0 ? 'start' : `batch ${r}`}</small>
            <div>
              {Array.from({ length: total }).map((_, i) => {
                const done = i < r * batch
                const now = !done && i < (r + 1) * batch && r < rounds
                return <span key={i} className={done ? 'new' : now ? 'old now' : 'old'} />
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="deep-note">10 instances, MinHealthyPercentage {minH}% → replace <b>{batch}</b> at a time, <b>{rounds}</b> batches. Each batch waits for the new instances to pass health checks and the warm-up before the next. Lower % = faster, less capacity during the roll.</p>
      <p className="deep-note">Useful options: <b>SkipMatching</b> (don't replace instances already on the new version), <b>checkpoints</b> (pause at 20%, check, continue), <b>auto rollback</b> (go back if the refresh fails or a CloudWatch alarm fires).</p>
    </div>
  )
}

const WARM = [
  ['Stopped', 'EBS only', 'Seconds to a minute to start, user data already ran', 'Default. Cheapest.'],
  ['Running', 'Full instance price', 'Fastest', 'When every second counts.'],
  ['Hibernated', 'EBS + saved RAM', 'Fast, app memory restored', 'Apps with slow in-memory warm-up.'],
]

const TABS = [
  { id: 'health', t: 'Health checks', q: 'Who decides "broken"?', el: <HealthChecks /> },
  { id: 'term', t: 'Termination', q: 'Who leaves first?', el: <Termination /> },
  { id: 'refresh', t: 'Instance refresh', q: 'How do I roll out a new AMI?', el: <Refresh /> },
  { id: 'warm', t: 'Warm pools', q: 'How do I start faster?', el: (
    <div className="deep-card">
      <h4>Warm pools</h4>
      <p className="deep-note" style={{ marginTop: 0 }}>A set of instances that already booted and ran user data, kept outside the group. On scale-out the group takes one from the pool instead of launching from scratch.</p>
      <table className="tbl"><thead><tr><th>Pool state</th><th>You pay</th><th>Speed</th><th>Use when</th></tr></thead>
        <tbody>{WARM.map(([a, b, c, d]) => <tr key={a}><td><code>{a}</code></td><td>{b}</td><td>{c}</td><td className="muted">{d}</td></tr>)}</tbody></table>
      <p className="deep-note">Size it with <b>MinSize</b> and <b>MaxGroupPreparedCapacity</b>. Turn on <b>ReuseOnScaleIn</b> to send scaled-in instances back to the pool instead of terminating them. Lifecycle hooks run when instances enter the pool too, so your setup script must handle both cases.</p>
    </div>) },
  { id: 'spot', t: 'Mixed & Spot', q: 'How do I pay less?', el: (
    <div className="deep-card">
      <h4>Mixed instances and Spot</h4>
      <table className="tbl"><tbody>
        <tr><td><code>OnDemandBaseCapacity</code></td><td>2</td><td className="muted">The first 2 instances are always On-Demand.</td></tr>
        <tr><td><code>OnDemandPercentageAboveBaseCapacity</code></td><td>25</td><td className="muted">Above that, 25% On-Demand, 75% Spot.</td></tr>
        <tr><td><code>SpotAllocationStrategy</code></td><td>price-capacity-optimized</td><td className="muted">Picks pools that are cheap and unlikely to be interrupted.</td></tr>
        <tr><td><code>Overrides</code></td><td>m5.large, m6i.large, m7i.large, m5a.large</td><td className="muted">More types = more Spot pools = fewer launch failures.</td></tr>
        <tr><td><code>CapacityRebalance</code></td><td>true</td><td className="muted">Launch a replacement when AWS signals a Spot instance is at elevated risk, before the 2-minute interruption notice.</td></tr>
      </tbody></table>
    </div>) },
  { id: 'protect', t: 'Scale-in protection', q: 'Can I keep one instance?', el: (
    <div className="deep-card">
      <h4>Scale-in protection</h4>
      <p className="deep-note" style={{ marginTop: 0 }}>Mark an instance <code className="asg-ic">ProtectedFromScaleIn</code> (or set <code className="asg-ic">NewInstancesProtectedFromScaleIn</code> on the group) and scale-in will skip it. Workers that pick up long jobs often protect themselves while busy and remove protection when done.</p>
      <div className="roles">
        <div className="role exec"><b>It does stop</b><ul><li>scale-in by policies</li><li>scale-in from lowering desired</li></ul></div>
        <div className="role task"><b>It does not stop</b><ul><li>replacement after a failed health check</li><li>Spot interruptions</li><li>you terminating it by hand</li><li>an instance refresh</li></ul></div>
      </div>
      <p className="deep-note">If every instance is protected, the group can't scale in at all. Desired drops, but instances stay.</p>
    </div>) },
]

const DEBUG = [
  { s: 'Instances launch, then get terminated in a loop', c: 'ELB health checks fail before the app is ready: grace period too short, wrong health check path or port, or the instance security group doesn\'t allow the ALB.', f: 'Check the target group\'s health reason. Raise HealthCheckGracePeriod above boot time. Allow the app port from alb-sg.', who: ['tg', 'asg', 'sg'] },
  { s: 'CPU is at 95% but the group doesn\'t scale out', c: 'Desired is already at MaxSize, or the alarm is in INSUFFICIENT_DATA, or scale-out is waiting for warming instances.', f: 'Compare desired with max. Check the policy\'s alarm state. Read Activity history for "at max" messages.', who: ['asg', 'policy', 'alarm'] },
  { s: 'Launch fails: InsufficientInstanceCapacity / type not supported in this AZ', c: 'AWS has no spare capacity for that one instance type in that AZ, or the type doesn\'t exist there.', f: 'Use a mixed instances policy with several types, and more subnets/AZs.', who: ['lt', 'subnets'] },
  { s: 'New instances sit in Pending:Wait for about an hour', c: 'A launch lifecycle hook is waiting for a CompleteLifecycleAction that never comes. Your script failed or never got the event.', f: 'Fix the EventBridge rule or the script. Lower HeartbeatTimeout. Check DefaultResult: ABANDON terminates the instance.', who: ['hook', 'eb'] },
  { s: 'The group scales out, then in, then out again', c: 'Step scaling thresholds too close, two policies fighting, or warm-up too short so boot-time CPU spikes trigger more scaling.', f: 'Prefer one target tracking policy. Set DefaultInstanceWarmup to your real warm-up time.', who: ['policy', 'alarm', 'asg'] },
  { s: 'New instances still run the old code', c: 'The group points at a fixed template version or $Default, or the old instances were never replaced.', f: 'Point at $Latest (or bump the version) and run an instance refresh.', who: ['lt', 'asg'] },
  { s: 'App on new instances gets AccessDenied', c: 'The launch template has no instance profile, or the role lacks the permission.', f: 'Set IamInstanceProfile in the template and add the permission to that role.', who: ['profile', 'lt'] },
]

const QUIZ = [
  { q: 'HealthCheckType is EC2. Your app process crashes, but the VM is fine. What does the group do?', o: ['Replaces the instance', 'Nothing. It still looks healthy', 'Moves it to Standby'], a: 1, why: 'EC2 health checks only look at the VM. Use HealthCheckType ELB so failed target group checks count.', ch: 'deep' },
  { q: 'min 2, desired 8, max 8. CPU is at 95%. What happens?', o: ['Nothing. The group is at max', 'Desired goes to 9', 'The group replaces slow instances'], a: 0, why: 'Desired can never go above max. Raise MaxSize, or make each instance do more.', ch: 'play' },
  { q: 'Why does target tracking scale in more slowly than it scales out?', o: ['It is a bug', 'Scale-in needs manual approval', 'Its low alarm needs about 15 minutes of low values, so it doesn\'t remove capacity you still need'], a: 2, why: 'Removing capacity too early hurts users. Adding a bit too much only costs money for a while.', ch: 'play' },
  { q: 'A launch hook times out after 3600 s with DefaultResult ABANDON. What happens to the instance?', o: ['It goes InService anyway', 'It is terminated', 'It goes to Standby'], a: 1, why: 'ABANDON on a launch hook means "don\'t use this instance". The group terminates it and may launch another.', ch: 'life' },
  { q: 'Which config decides which AMI new instances boot from?', o: ['ImageId in the launch template the group points at', 'The ASG\'s VPCZoneIdentifier', 'The target group'], a: 0, why: 'The group only points at a launch template version. The template holds the AMI, type, security groups and role.', ch: 'links' },
]

const CHAIN = WHY.map((w, i) => ({ t: w.t, c: w.c, why: w.n, join: ['used by an', 'that runs', 'and a', 'driven by a', '· traffic via a'][i] }))

export default function ModuleBody({ after }) {
  return (
    <Module chapters={META.chapters} after={after}>
      <div className="tldr">
        <span className="tldr-k">The 30-second version</span>
        <div className="tldr-chain">
          {CHAIN.map((w, i) => (
            <span key={i} className="tldr-step">
              <button style={{ '--c': w.c }} onClick={() => flash(`why-${w.why}`)}>{w.t}</button>
              {w.join && <i>{w.join}</i>}
            </span>
          ))}
        </div>
        <p>A <b>launch template</b> describes one instance. The <b>Auto Scaling Group</b> keeps <b>desired</b> copies of it running between <b>min</b> and <b>max</b>, replaces any that fail <b>health checks</b>, and lets a <b>scaling policy</b> move desired up and down.</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Shop" /></Chapter>
      <Chapter id="life"><Lifecycle /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="asg" /></Chapter>
      <Chapter id="scale"><Stepper lanes={LANES} steps={STEPS} statuses={STATUSES} statusNote="new instance state" /></Chapter>
      <Chapter id="play">
        <Safe title="The load simulator could not start."><Playground /></Safe>
        <p className="asg-maplink">Want to see which config field each of these knobs is? <button onClick={() => focusMap('asg')}>Open the group in the map →</button></p>
      </Chapter>
      <Chapter id="deep"><Tabs tabs={TABS} label="ASG production settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
