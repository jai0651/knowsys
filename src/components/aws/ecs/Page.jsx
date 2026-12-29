'use client'

import { Suspense, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { LayoutGroup, motion } from 'framer-motion'
import { Chapter, Debug, Module, Quiz, Safe, Tabs, WhyGrid, focusMap, flash } from '../kit'
import '../aws.css'
import META from '../../../../content/aws/ecs.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import { COLS, E, INFO, N, TOURS } from './mapData'
import { LANES, STATUSES, STEPS } from './launchData'

const EcsSim = dynamic(() => import('./EcsSim'), { ssr: false, loading: () => <div className='stage-loading'>Loading the 3D view…</div> })


const WHY = [
  { n: '1', node: 'image', t: 'Container image', c: '#94a3b8', is: 'Your code plus its runtime and libraries, frozen into one file.', why: '"Works on my machine" goes away. It runs the same everywhere.', like: 'A sealed meal kit' },
  { n: '2', node: 'taskdef', t: 'Task definition', c: '#f59e0b', is: 'A versioned recipe: image, CPU/memory, ports, env, secrets, IAM roles, logging.', why: 'AWS needs exact instructions to start your app the same way 1,000 times.', like: 'The recipe card' },
  { n: '3', node: 'task', t: 'Task', c: '#fb923c', is: 'One running instance of a recipe: 1 or more containers sharing a network and a lifetime.', why: 'This is the thing doing the work. It can die at any second.', like: 'One cook, cooking' },
  { n: '4', node: 'ec2', t: 'EC2 instance', c: '#a5b4fc', is: 'A virtual machine with CPU and RAM, running the ECS agent.', why: 'Containers need real compute from somewhere. (On Fargate, AWS hides this.)', like: 'A kitchen station' },
  { n: '5', node: 'cluster', t: 'Cluster', c: '#22d3ee', is: 'A named pool. Instances join it, and services and tasks are launched into it.', why: 'You think "run 3 of these in prod", not "SSH into server 4".', like: 'The whole kitchen' },
  { n: '6', node: 'service', t: 'Service', c: '#ff9f43', is: 'A controller that keeps N tasks running, wired to the load balancer, and rolls out new versions.', why: 'Tasks crash and machines die. Something must keep fixing it, forever.', like: 'The shift manager' },
]


const HOSTS = [
  { id: 'i-0a1', az: 'AZ-a', tasks: [{ id: 'w1', s: 'web', ip: '10.0.10.21' }, { id: 'k1', s: 'worker', ip: '10.0.10.37' }] },
  { id: 'i-0b2', az: 'AZ-b', tasks: [{ id: 'w2', s: 'web', ip: '10.0.11.23' }, { id: 'w3', s: 'web', ip: '10.0.11.48' }, { id: 'k2', s: 'worker', ip: '10.0.11.52' }] },
]

function Nesting() {
  const [svc, setSvc] = useState(null)
  return (
    <div className="nest-wrap">
      <div className="nest-legend">
        <span>Pick a service to see which tasks it manages →</span>
        {['web', 'worker'].map((s) => (
          <button key={s} aria-pressed={svc === s} className={`svc-chip ${s} ${svc === s ? 'on' : ''}`} onMouseEnter={() => setSvc(s)} onMouseLeave={() => setSvc(null)} onFocus={() => setSvc(s)} onBlur={() => setSvc(null)} onClick={() => setSvc(svc === s ? null : s)}>
            Service: {s} <small>desired {s === 'web' ? 3 : 2}</small>
          </button>
        ))}
      </div>
      <div className="nest-cluster">
        <span className="nest-tag cyan">Cluster "prod"</span>
        <div className="nest-hosts">
          {HOSTS.map((h) => (
            <div key={h.id} className="nest-host">
              <span className="nest-tag indigo">EC2 {h.id} · {h.az}<em>ECS agent</em></span>
              <div className="nest-tasks">
                {h.tasks.map((t) => (
                  <motion.div key={t.id} className={`nest-task ${t.s} ${svc && svc !== t.s ? 'dim' : ''} ${svc === t.s ? 'hl' : ''}`} animate={{ y: svc === t.s ? -4 : 0 }}>
                    <span className="nest-tag small">Task {t.s}-{t.id}</span>
                    <div className="nest-ctrs">
                      <span className="ctr">{t.s === 'web' ? 'app :8080' : 'worker'}</span>
                      {t.s === 'web' && <span className="ctr side">log-router</span>}
                    </div>
                    <span className="nest-eni">ENI {t.ip}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="nest-notes">
        <div><b>Physically</b> (what runs inside what): Cluster ⊃ EC2 instances ⊃ Tasks ⊃ Containers.</div>
        <div><b>Logically</b> (who manages whom): a Service owns tasks <i>across</i> instances and AZs. It doesn't care which machine they're on.</div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 6: production settings (tabs)                               */
/* ------------------------------------------------------------------ */

const PLACE = {
  spread: { label: 'spread (AZ)', map: { t1: 'h1', t2: 'h2', t3: 'h3', t4: 'h2' }, note: 'Spread tasks evenly across AZs (then instances). Survives an AZ outage. Default for services.' },
  binpack: { label: 'binpack (memory)', map: { t1: 'h1', t2: 'h1', t3: 'h1', t4: 'h1' }, note: 'Fill the fullest instance first. Fewer instances = cheaper, but one host failure hurts more.' },
  distinct: { label: 'distinctInstance', map: { t1: 'h1', t2: 'h2', t3: 'h3', t4: null }, note: 'Constraint: never two tasks on the same host. With 3 hosts, task 4 cannot be placed and waits.' },
}

function Placement() {
  const [mode, setMode] = useState('spread')
  const p = PLACE[mode]
  const hosts = [{ id: 'h1', n: 'i-0a1', az: 'a' }, { id: 'h2', n: 'i-0b2', az: 'b' }, { id: 'h3', n: 'i-0c3', az: 'a' }]
  const tasks = ['t1', 't2', 't3', 't4']
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Where does each task land?</h4>
        <div className="seg" role="radiogroup" aria-label="Placement strategy">
          {Object.entries(PLACE).map(([k, v]) => <button key={k} role="radio" aria-checked={mode === k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{v.label}</button>)}
        </div>
      </div>
      <LayoutGroup>
        <div className="pl-row">
          {hosts.map((h) => (
            <div key={h.id} className="pl-host">
              <div className="pl-name">{h.n} <span>AZ-{h.az}</span></div>
              <div className="pl-slots">
                {tasks.filter((t) => p.map[t] === h.id).map((t) => (
                  <motion.div key={t} layoutId={t} className="pl-task" transition={{ type: 'spring', stiffness: 300, damping: 26 }}>{t}</motion.div>
                ))}
              </div>
            </div>
          ))}
          <div className="pl-host waiting">
            <div className="pl-name">unplaced</div>
            <div className="pl-slots">
              {tasks.filter((t) => p.map[t] === null).map((t) => (
                <motion.div key={t} layoutId={t} className="pl-task warn">{t}</motion.div>
              ))}
            </div>
          </div>
        </div>
      </LayoutGroup>
      <p className="deep-note">{p.note}</p>
      <code className="deep-code">placementStrategy: [{'{'} type: "spread", field: "attribute:ecs.availability-zone" {'}'}, {'{'} type: "binpack", field: "memory" {'}'}]</code>
    </div>
  )
}

// Rolling deploy, one round at a time: stop what min% allows, start what max% allows.
function deployPlan(desired, minP, maxP) {
  const minH = Math.ceil((desired * minP) / 100)
  const maxR = Math.floor((desired * maxP) / 100)
  let old = desired, nw = 0
  const steps = [{ label: 'start', old, nw }]
  let lowest = desired, peak = desired
  for (let round = 0; old > 0 && round < 10; round++) {
    const stop = Math.max(0, Math.min(old, old + nw - minH))
    if (stop) { old -= stop; steps.push({ label: `stop ${stop} old`, old, nw }); lowest = Math.min(lowest, old + nw) }
    const start = Math.max(0, Math.min(desired - nw, maxR - (old + nw)))
    if (start) { nw += start; steps.push({ label: `start ${start} new`, old, nw }); peak = Math.max(peak, old + nw) }
    if (!stop && !start) return { steps, stuck: true, minH, maxR, lowest, peak }
  }
  return { steps, stuck: false, minH, maxR, lowest, peak }
}

function Deploy() {
  const desired = 4
  const [minP, setMinP] = useState(100)
  const [maxP, setMaxP] = useState(200)
  const plan = useMemo(() => deployPlan(desired, minP, maxP), [minP, maxP])
  const verdict = plan.stuck
    ? { k: 'bad', t: `Stuck. ECS can't stop an old task (that would drop below ${plan.minH} healthy) and can't start a new one (that would go above ${plan.maxR} running).` }
    : plan.lowest === 0
      ? { k: 'bad', t: 'Downtime. Every old task is stopped before any new one is healthy.' }
      : plan.lowest < desired
        ? { k: 'warn', t: `Works, but capacity drops to ${plan.lowest} of ${desired} during the deploy. Cheaper, riskier under load.` }
        : { k: 'good', t: `Never fewer than ${desired} healthy. Peaks at ${plan.peak} running, so you briefly pay for ${plan.peak - desired} extra.` }
  const opt = (vals, v, set, name) => (
    <div className="seg" role="radiogroup" aria-label={name}>
      {vals.map((x) => <button key={x} role="radio" aria-checked={v === x} className={v === x ? 'on' : ''} onClick={() => set(x)}>{x}%</button>)}
    </div>
  )
  return (
    <div className="deep-card">
      <div className="deep-head"><h4>Rolling deploy math <small>desiredCount {desired}</small></h4></div>
      <div className="dp-knobs">
        <label><span>minimumHealthyPercent</span>{opt([0, 50, 100], minP, setMinP, 'minimum healthy percent')}</label>
        <label><span>maximumPercent</span>{opt([100, 150, 200], maxP, setMaxP, 'maximum percent')}</label>
      </div>
      <div className="dp-bars">
        {plan.steps.map((s, i) => (
          <div key={i} className="dp-col">
            <div className="dp-stack">
              {Array.from({ length: s.old }).map((_, k) => <motion.span layout key={'o' + k} className="old" />)}
              {Array.from({ length: s.nw }).map((_, k) => <motion.span layout key={'n' + k} className="new" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />)}
            </div>
            <small>{s.label}</small>
          </div>
        ))}
        {plan.stuck && <div className="dp-col stuck"><div className="dp-stack"><b>⛔</b></div><small>no move allowed</small></div>}
      </div>
      <div className="dp-legend"><span className="old" /> old revision <span className="new" /> new revision <em>· assumes new tasks pass health checks</em></div>
      <p className={`dp-verdict ${verdict.k}`}>{verdict.t}</p>
      <p className="deep-note">With the <b>deployment circuit breaker</b> on, if new tasks keep failing ECS rolls back to the last good revision instead of hanging.</p>
    </div>
  )
}

function Roles() {
  return (
    <div className="deep-card">
      <h4>Two roles people mix up</h4>
      <div className="roles">
        <button className="role exec" onClick={() => focusMap('execrole')}>
          <b>Execution role</b>
          <small>used by ECS / the agent, before your app starts</small>
          <ul><li>pull image from ECR</li><li>send logs to CloudWatch</li><li>read secrets for env vars</li></ul>
          <em>Wrong? → task never reaches RUNNING</em>
        </button>
        <button className="role task" onClick={() => focusMap('taskrole')}>
          <b>Task role</b>
          <small>used by your code, while it runs</small>
          <ul><li>read/write S3</li><li>query DynamoDB</li><li>send to SQS</li></ul>
          <em>Wrong? → app runs, gets AccessDenied</em>
        </button>
      </div>
      <p className="deep-note">There's also a third, the <b>instance role</b> (ecsInstanceRole), used by the EC2 host's agent to register with the cluster. EC2 launch type only. Click a role to see it in the map.</p>
    </div>
  )
}

const NET = [
  ['awsvpc', 'Each task gets its own ENI, private IP and security group.', 'Default. Required on Fargate. Limited by the instance\'s ENI count (use ENI trunking).'],
  ['bridge', 'Tasks share the host\'s IP. Docker maps container port → random host port.', 'Older EC2 setups. ALB targets are instance:port. Security groups apply per host, not per task.'],
  ['host', 'Container binds straight to the host\'s network.', 'Fastest, but one task per port per host.'],
]

const VS = [
  ['Who manages servers', 'You (AMI, patching, ASG, scaling)', 'AWS'],
  ['You pay for', 'EC2 instances, even when half empty', 'vCPU + memory per task, per second'],
  ['Isolation', 'Tasks share a host kernel', 'Each task in its own micro-VM'],
  ['Good for', 'Steady heavy load, GPUs, daemons, max cost control', 'Most web apps and jobs. Start here.'],
  ['Scaling', 'Tasks AND instances (two layers)', 'Only tasks'],
]


const TABS = [
  { id: 'deploy', t: 'Deploys', q: 'How fast and how safe?', el: <Deploy /> },
  { id: 'place', t: 'Placement', q: 'Which machine gets the task?', el: <Placement /> },
  { id: 'roles', t: 'IAM roles', q: 'Who is allowed to do what?', el: <Roles /> },
  { id: 'net', t: 'Network modes', q: 'How does a task get an IP?', el: (
    <div className="deep-card"><h4>Network modes</h4>
      <table className="tbl"><tbody>{NET.map(([m, a, b]) => <tr key={m}><td><code>{m}</code></td><td>{a}</td><td className="muted">{b}</td></tr>)}</tbody></table>
    </div>) },
  { id: 'fargate', t: 'EC2 vs Fargate', q: 'Who runs the servers?', el: (
    <div className="deep-card"><h4>EC2 vs Fargate</h4>
      <table className="tbl"><thead><tr><th /><th>EC2 launch type</th><th>Fargate</th></tr></thead>
        <tbody>{VS.map(([k, a, b]) => <tr key={k}><td className="muted">{k}</td><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
    </div>) },
]


const DEBUG = [
  { s: 'Task stuck in PROVISIONING / PENDING', c: 'No instance has enough CPU/memory/ENIs, or the ASG is at max.', f: 'Check the service events tab: "unable to place a task…". Raise ASG max, use bigger instances, or enable ENI trunking.', who: ['ec2', 'asg', 'cp'] },
  { s: 'STOPPED: CannotPullContainerError', c: 'Can\'t reach ECR: private subnet with no NAT or VPC endpoints, or the execution role lacks ECR permissions.', f: 'Add a NAT Gateway or ECR/S3 VPC endpoints. Check the execution role.', who: ['execrole', 'image', 'subnet'] },
  { s: 'Tasks start, then get killed every ~2 min', c: 'ALB health checks fail: wrong path/port, or app-sg doesn\'t allow alb-sg.', f: 'Check target group health reason. Allow port 8080 from alb-sg. Raise healthCheckGracePeriodSeconds.', who: ['tg', 'subnet', 'service'] },
  { s: 'App gets AccessDenied calling S3', c: 'Missing or wrong task role (often the permission was put on the execution role).', f: 'Put app permissions on taskRoleArn, not executionRoleArn.', who: ['taskrole', 'taskdef'] },
  { s: 'Deploy "stuck" at 50%', c: 'New revision can\'t become healthy, and min 100% blocks stopping old tasks.', f: 'Look at stopped task reasons. Enable the circuit breaker to auto-rollback.', who: ['service', 'taskdef'] },
  { s: 'ResourceInitializationError: unable to pull secrets', c: 'The execution role can\'t read the secret, or the task can\'t reach Secrets Manager / SSM from its subnet.', f: 'Add secretsmanager:GetSecretValue (and kms:Decrypt for a custom key) to the execution role. Add a NAT or a Secrets Manager endpoint.', who: ['execrole', 'subnet'] },
]

const QUIZ = [
  { q: 'Your task is RUNNING, but the app gets AccessDenied when it reads from S3. Which role is wrong?', o: ['Execution role', 'Task role', 'Instance role'], a: 1, why: 'The task role is what your code uses at runtime. The execution role is only used by ECS to start the task, so if it were wrong the task would never reach RUNNING.', ch: 'deep' },
  { q: 'A web task crashes. What does ECS do with that task?', o: ['Restarts the same task in place', 'Leaves it stopped. The service starts a brand-new task', 'The EC2 instance reboots it'], a: 1, why: 'Tasks are disposable and never restarted. The service sees running < desired and creates a new task with a new ID.', ch: 'why' },
  { q: 'Which field decides which code a task runs?', o: ['containerDefinitions[].image in the task definition', 'taskRoleArn', 'The cluster name'], a: 0, why: 'The task definition names the image. The service points at one revision of the task definition, and the revision points at the image.', ch: 'links' },
  { q: 'New tasks sit in PROVISIONING and never start. Most likely cause?', o: ['The task role is missing', 'No instance has room (CPU, memory or ENIs)', 'The ALB health check path is wrong'], a: 1, why: 'Placement can\'t find a host. Health checks only matter after the task is RUNNING, and the task role only matters to your code.', ch: 'debug' },
  { q: 'desiredCount 4, minimumHealthyPercent 100, maximumPercent 100. What does a deploy do?', o: ['Replaces tasks one at a time', 'Gets stuck: it can neither stop nor start a task', 'Stops all 4, then starts 4 new ones'], a: 1, why: 'Stopping any old task would drop below 100% healthy, and starting a new one would exceed 100% running. Try it in the Deploys tab.', ch: 'deep' },
]


const CHAIN = WHY.map((w, i) => ({ t: w.t, c: w.c, why: w.n, join: ['described by a', 'run as a', 'on an', 'in a', 'kept at N by a'][i] }))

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
        <p>Your <b>image</b> is described by a <b>task definition</b>. A <b>service</b> keeps N <b>tasks</b> of it running on <b>EC2 instances</b> (or Fargate) inside a <b>cluster</b>, replacing any that die.</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Kitchen" /></Chapter>
      <Chapter id="nest"><Nesting /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="service" /></Chapter>
      <Chapter id="launch"><Stepper lanes={LANES} steps={STEPS} statuses={STATUSES} statusNote="task lastStatus" /></Chapter>
      <Chapter id="sim">
        <Safe title="The 3D cluster simulator could not start.">
          <Suspense fallback={<div className="stage-loading" style={{ position: 'relative', height: 500 }}>Booting the cluster…</div>}>
            <EcsSim />
          </Suspense>
        </Safe>
      </Chapter>
      <Chapter id="deep"><Tabs tabs={TABS} label="Production settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
