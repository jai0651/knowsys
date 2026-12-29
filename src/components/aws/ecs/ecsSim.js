// A tiny, deterministic-ish model of how ECS + an Auto Scaling Group behave.
// Each "tick" every controller looks at the world and nudges it toward what was asked for.

export const CAP = 4 // task slots per EC2 instance
export const MAX_INST = 6
export const MIN_INST = 2
const ALIVE = ['waiting', 'pending', 'running']

const hex = (n) => n.toString(16).padStart(3, '0')

function log(s, who, msg) {
  s.log = [{ id: s.logSeq++, who, msg }, ...s.log].slice(0, 9)
}

function freeIdx(s) {
  for (let i = 0; i < MAX_INST; i++) if (!s.instances.some((x) => x.idx === i)) return i
  return -1
}

function launchInstance(s, status = 'launching') {
  const idx = freeIdx(s)
  if (idx < 0) return null
  const inst = { id: `i-0${hex(0xa3 + s.instSeq++ * 37)}`, idx, az: idx % 2 === 0 ? 'a' : 'b', status, age: 0, idle: 0 }
  s.instances.push(inst)
  return inst
}

const tasksOn = (s, inst) => s.tasks.filter((t) => t.inst === inst.id && t.status !== 'dead')

function place(s, svc) {
  if (s.mode === 'fargate') {
    for (let i = 0; i < 14; i++) if (!s.tasks.some((t) => t.slot === i && t.status !== 'dead')) return { inst: null, slot: i }
    return null
  }
  const cands = s.instances
    .filter((i) => i.status === 'running' && tasksOn(s, i).length < CAP)
    .map((i) => {
      const sameSvcInAz = s.tasks.filter((t) => t.svc === svc && ALIVE.includes(t.status) && s.instances.find((x) => x.id === t.inst)?.az === i.az).length
      return { i, score: sameSvcInAz * 10 + tasksOn(s, i).length }
    })
    .sort((a, b) => a.score - b.score)
  if (!cands.length) return null
  const inst = cands[0].i
  const used = tasksOn(s, inst).map((t) => t.slot)
  const slot = [0, 1, 2, 3].find((n) => !used.includes(n))
  return { inst: inst.id, slot }
}

function startTask(s, svc, { instant = false, ver } = {}) {
  const t = { id: `${svc}-${s.seq++}`, svc, ver: ver ?? s.version[svc], status: 'pending', age: 0, inst: null, slot: null }
  const p = place(s, svc)
  if (p) {
    Object.assign(t, p)
    if (instant) t.status = 'running'
  } else {
    t.status = 'waiting'
  }
  s.tasks.push(t)
  return t
}

export function initState(mode = 'ec2') {
  const s = {
    mode, seq: 1, instSeq: 1, logSeq: 1, log: [], tasks: [], instances: [],
    desired: { web: 3, worker: 2 }, version: { web: 1, worker: 1 },
    asgDesired: mode === 'ec2' ? MIN_INST : 0, deploying: false,
  }
  if (mode === 'ec2') { launchInstance(s, 'running'); launchInstance(s, 'running') }
  ;['web', 'worker', 'web', 'worker', 'web'].forEach((svc) => startTask(s, svc, { instant: true }))
  log(s, 'ECS', mode === 'ec2'
    ? 'Cluster "prod" has 2 EC2 instances. Services: web (3 tasks), worker (2 tasks).'
    : 'Fargate mode: no instances to manage. AWS runs a hidden micro-VM for every task.')
  return s
}

function tick(s) {
  s.instances.forEach((i) => i.age++)
  s.tasks.forEach((t) => t.age++)

  // 1. Instances finish launching / disappear
  for (const i of [...s.instances]) {
    if (i.status === 'launching' && i.age >= 3) {
      i.status = 'running'; i.age = 0
      log(s, 'ASG', `${i.id} is up in AZ-${i.az}. Its ECS agent joined cluster "prod".`)
    }
    if ((i.status === 'failing' || i.status === 'terminating') && i.age >= 3) s.instances = s.instances.filter((x) => x !== i)
  }

  // 2. Task lifecycle
  for (const t of [...s.tasks]) {
    if (t.status === 'pending' && t.age >= 2) {
      t.status = 'running'; t.age = 0
      log(s, 'TASK', `${t.id} RUNNING (image ${t.svc}:v${t.ver})${t.svc === 'web' ? ', registered with the ALB' : ''}.`)
    } else if ((t.status === 'stopping' || t.status === 'dead') && t.age >= 2) {
      s.tasks = s.tasks.filter((x) => x !== t)
    } else if (t.status === 'waiting') {
      const p = place(s, t.svc)
      if (p) {
        Object.assign(t, p, { status: 'pending', age: 0 })
        log(s, 'SCHEDULER', `Found room: placed ${t.id} on ${t.inst ?? 'Fargate'}.`)
      }
    }
  }

  // 3. Service controllers
  for (const svc of ['web', 'worker']) {
    const alive = s.tasks.filter((t) => t.svc === svc && ALIVE.includes(t.status))
    const want = s.desired[svc]

    if (svc === 'web' && s.deploying) {
      const old = alive.filter((t) => t.ver < s.version.web)
      if (old.length) {
        const newStarting = alive.some((t) => t.ver === s.version.web && t.status !== 'running')
        if (!newStarting) {
          if (alive.length <= want) {
            const t = startTask(s, 'web')
            log(s, 'SERVICE', `Rolling deploy: starting ${t.id} on v${t.ver}. Old tasks keep serving.`)
          } else {
            const victim = old.find((t) => t.status === 'running') ?? old[0]
            victim.status = 'stopping'; victim.age = 0
            log(s, 'SERVICE', `New task is healthy, so ALB drains old ${victim.id} (v${victim.ver}).`)
          }
        }
        continue
      }
      s.deploying = false
      log(s, 'SERVICE', `Deployment done: all web tasks run v${s.version.web}. Zero downtime.`)
    }

    if (alive.length < want) {
      const t = startTask(s, svc)
      log(s, 'SERVICE', `${svc}: ${alive.length} running, ${want} wanted. Starting ${t.id}.`)
      if (t.status === 'waiting') log(s, 'SCHEDULER', `No instance has a free slot for ${t.id}. It waits.`)
      else log(s, 'SCHEDULER', `Placed ${t.id} on ${t.inst ?? 'its own Fargate micro-VM'}${t.inst ? ` (spread across AZs)` : ''}.`)
    } else if (alive.length > want) {
      const victim = [...alive].sort((a, b) => (a.status === 'waiting' ? -1 : b.status === 'waiting' ? 1 : 0))[0]
      victim.status = 'stopping'; victim.age = 0
      log(s, 'SERVICE', `${svc}: ${alive.length} running, ${want} wanted. Stopping ${victim.id}.`)
    }
  }

  // 4. Auto Scaling Group (EC2 mode only)
  if (s.mode === 'ec2') {
    const waiting = s.tasks.filter((t) => t.status === 'waiting')
    const launching = s.instances.some((i) => i.status === 'launching')
    if (waiting.length && !launching && s.asgDesired < MAX_INST) {
      s.asgDesired++
      log(s, 'CAPACITY', `${waiting.length} task(s) can't fit. Telling the ASG: ${s.asgDesired - 1} → ${s.asgDesired} instances.`)
    }
    const active = s.instances.filter((i) => i.status === 'running' || i.status === 'launching')
    if (active.length < s.asgDesired) {
      const i = launchInstance(s)
      if (i) log(s, 'ASG', `Launching ${i.id} in AZ-${i.az} from the launch template…`)
    }
    // scale in idle instances
    for (const i of s.instances) i.idle = i.status === 'running' && tasksOn(s, i).length === 0 ? i.idle + 1 : 0
    const idle = s.instances.find((i) => i.idle >= 5)
    if (idle && !waiting.length && active.length > MIN_INST) {
      s.asgDesired = Math.max(MIN_INST, active.length - 1)
      idle.status = 'terminating'; idle.age = 0
      log(s, 'ASG', `${idle.id} has had no tasks for a while. Scaling in to ${s.asgDesired}.`)
    }
  }
  return s
}

export function reducer(prev, action) {
  if (action.type === 'mode') return initState(action.mode)
  if (action.type === 'reset') return initState(prev.mode)
  const s = structuredClone(prev)
  switch (action.type) {
    case 'tick':
      return tick(s)
    case 'kill': {
      const running = s.tasks.filter((t) => t.svc === 'web' && t.status === 'running')
      const t = running[Math.floor(Math.random() * running.length)]
      if (!t) return prev
      t.status = 'dead'; t.age = 0
      log(s, 'TASK', `${t.id} crashed (exit 137: out of memory). The ALB stops sending it traffic.`)
      return s
    }
    case 'scale': {
      log(s, 'YOU', `Set ${action.svc} desired count ${s.desired[action.svc]} → ${action.n}.`)
      s.desired[action.svc] = action.n
      return s
    }
    case 'failInstance': {
      const cands = s.instances.filter((i) => i.status === 'running')
      const i = cands.sort((a, b) => tasksOn(s, b).length - tasksOn(s, a).length)[0]
      if (!i) return prev
      const lost = tasksOn(s, i)
      i.status = 'failing'; i.age = 0
      lost.forEach((t) => { t.status = 'dead'; t.age = 0 })
      log(s, 'EC2', `${i.id} died (hardware fault). Its ${lost.length} task(s) died with it.`)
      return s
    }
    case 'deploy': {
      if (s.deploying) return prev
      s.version.web++
      s.deploying = true
      log(s, 'YOU', `Pushed image web:v${s.version.web}, new task definition revision, updated the service.`)
      return s
    }
    default:
      return prev
  }
}

export const instPos = (idx) => [(Math.floor(idx / 2) - 1) * 4.3, 0, idx % 2 === 0 ? -1.9 : 1.9]
export const slotOffset = (slot) => [((slot % 2) - 0.5) * 0.95, 0.8, (Math.floor(slot / 2) - 0.5) * 0.85]
export const fargatePos = (slot) => [((slot % 7) - 3) * 1.75, 0.45, slot < 7 ? -1.9 : 1.9]
export const BEACON = { web: [-3.6, 4.4, 0], worker: [3.6, 4.4, 0] }
export const SVC_COLOR = { web: '#ff9f43', worker: '#2dd4bf' }
