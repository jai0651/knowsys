'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { Html, Line, OrbitControls, RoundedBox, Grid } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import * as THREE from 'three'
import { BEACON, CAP, SVC_COLOR, fargatePos, initState, instPos, reducer, slotOffset } from './ecsSim'

const glow = (hex, k = 2.5) => new THREE.Color(hex).multiplyScalar(k)
const ALIVE = ['waiting', 'pending', 'running']

function taskTarget(t, state) {
  if (t.status === 'waiting') {
    const n = state.tasks.filter((x) => x.status === 'waiting').indexOf(t)
    const b = BEACON[t.svc]
    return [b[0] + (n - 1) * 0.9, b[1] - 1.4, b[2]]
  }
  if (state.mode === 'fargate') return fargatePos(t.slot)
  const inst = state.instances.find((i) => i.id === t.inst)
  if (!inst) return BEACON[t.svc]
  const p = instPos(inst.idx), o = slotOffset(t.slot)
  return [p[0] + o[0], o[1], p[2] + o[2]]
}

function TaskBox({ t, target, fargate, onHover, labelLayer }) {
  const g = useRef()
  const mat = useRef()
  const shell = useRef()
  const start = useMemo(() => new THREE.Vector3(...BEACON[t.svc]), [t.svc])
  const tv = useMemo(() => new THREE.Vector3(), [])
  const red = useMemo(() => new THREE.Color('#ef4444'), [])
  const base = useMemo(() => new THREE.Color(SVC_COLOR[t.svc]), [t.svc])
  const v2 = useMemo(() => new THREE.Color('#ffffff'), [])

  useFrame(({ clock }, dt) => {
    if (!g.current) return
    if (g.current.userData.init !== true) { g.current.position.copy(start); g.current.scale.setScalar(0.2); g.current.userData.init = true }
    tv.set(...target)
    const sink = t.status === 'dead' ? -0.6 : 0
    tv.y += sink
    g.current.position.lerp(tv, 1 - Math.exp(-4 * dt))
    let s = 1
    if (t.status === 'pending') s = 0.85 + 0.08 * Math.sin(clock.elapsedTime * 8)
    if (t.status === 'waiting') s = 0.8
    if (t.status === 'stopping' || t.status === 'dead') s = 0.0001
    const cur = g.current.scale.x
    g.current.scale.setScalar(THREE.MathUtils.damp(cur, s, t.status === 'dead' ? 2 : 6, dt))
    const want = t.status === 'dead' || t.status === 'waiting' ? red : t.ver > 1 ? base.clone().lerp(v2, 0.35) : base
    mat.current.color.lerp(want, 0.15)
    mat.current.emissive.lerp(want, 0.15)
    mat.current.emissiveIntensity = t.status === 'running' ? 0.35 : t.status === 'waiting' ? 0.6 + 0.4 * Math.sin(clock.elapsedTime * 6) : 0.15
    mat.current.opacity = t.status === 'pending' ? 0.55 : 1
    if (shell.current) shell.current.material.opacity = fargate ? 0.18 : 0
  })

  return (
    <group ref={g} onPointerOver={(e) => { e.stopPropagation(); onHover(t) }} onPointerOut={() => onHover(null)}>
      <RoundedBox args={[0.78, 0.55, 0.66]} radius={0.07} castShadow>
        <meshStandardMaterial ref={mat} color={SVC_COLOR[t.svc]} emissive={SVC_COLOR[t.svc]} transparent metalness={0.2} roughness={0.4} />
      </RoundedBox>
      {t.ver > 1 && (
        <mesh position={[0, 0.29, 0]}>
          <boxGeometry args={[0.5, 0.02, 0.08]} />
          <meshBasicMaterial color={glow('#ffffff', 2)} toneMapped={false} />
        </mesh>
      )}
      {fargate && (
        <mesh ref={shell} position={[0, 0.05, 0]}>
          <boxGeometry args={[1.25, 0.95, 1.1]} />
          <meshBasicMaterial color="#a5b4fc" transparent opacity={0} depthWrite={false} wireframe />
        </mesh>
      )}
      {t.status === 'waiting' && (
        <Html portal={labelLayer} center position={[0, 0.65, 0]} distanceFactor={12} style={{ pointerEvents: 'none' }}>
          <div className="sim-tag warn">no room</div>
        </Html>
      )}
    </group>
  )
}

function Instance({ inst, count, labelLayer }) {
  const g = useRef()
  const mat = useRef()
  const p = instPos(inst.idx)
  const dead = inst.status === 'failing' || inst.status === 'terminating'
  useFrame((_, dt) => {
    if (g.current.userData.init !== true) { g.current.position.set(p[0], inst.status === 'launching' ? -1.2 : 0, p[2]); g.current.userData.init = true }
    const ty = inst.status === 'launching' ? -0.25 : dead ? -1.4 : 0
    g.current.position.x = THREE.MathUtils.damp(g.current.position.x, p[0], 4, dt)
    g.current.position.z = THREE.MathUtils.damp(g.current.position.z, p[2], 4, dt)
    g.current.position.y = THREE.MathUtils.damp(g.current.position.y, ty, inst.status === 'launching' ? 1.5 : 2, dt)
    const c = inst.status === 'failing' ? '#7f1d1d' : inst.status === 'terminating' ? '#1f2937' : inst.status === 'launching' ? '#1e3a5f' : '#334155'
    mat.current.color.lerp(new THREE.Color(c), 0.1)
  })
  return (
    <group ref={g}>
      <RoundedBox args={[2.3, 0.5, 2.0]} radius={0.08} position={[0, 0.25, 0]} castShadow receiveShadow>
        <meshStandardMaterial ref={mat} color="#334155" metalness={0.6} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.27, 1.01]}>
        <boxGeometry args={[1.8, 0.05, 0.01]} />
        <meshBasicMaterial color={glow(inst.status === 'failing' ? '#ef4444' : '#22d3ee', 2)} toneMapped={false} />
      </mesh>
      {/* slot outlines */}
      {[0, 1, 2, 3].map((s) => {
        const o = slotOffset(s)
        return <Line key={s} points={[[-0.4, 0, -0.34], [0.4, 0, -0.34], [0.4, 0, 0.34], [-0.4, 0, 0.34], [-0.4, 0, -0.34]]} position={[o[0], 0.52, o[2]]} color="#475569" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
      })}
      <Html portal={labelLayer} center position={[0, -0.05, 1.35]} distanceFactor={12} style={{ pointerEvents: 'none' }}>
        <div className={`sim-tag inst ${inst.status}`}>
          {inst.id} · {count}/{CAP}
          {inst.status !== 'running' && <em> {inst.status}</em>}
        </div>
      </Html>
    </group>
  )
}

function Beacon({ svc, state, labelLayer }) {
  const r = useRef()
  useFrame((_, dt) => { r.current.rotation.z += dt * 0.8 })
  const pos = BEACON[svc]
  const alive = state.tasks.filter((t) => t.svc === svc && ALIVE.includes(t.status))
  const running = alive.filter((t) => t.status === 'running').length
  return (
    <group>
      <group position={pos}>
        <mesh ref={r} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.07, 16, 64]} />
          <meshBasicMaterial color={glow(SVC_COLOR[svc], 2.2)} toneMapped={false} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.28]} />
          <meshStandardMaterial color={SVC_COLOR[svc]} emissive={SVC_COLOR[svc]} emissiveIntensity={0.8} />
        </mesh>
        <Html portal={labelLayer} center position={[0, 0.95, 0]} distanceFactor={12} style={{ pointerEvents: 'none' }}>
          <div className="sim-tag svc" style={{ '--c': SVC_COLOR[svc] }}>
            Service <b>{svc}</b> · {running}/{state.desired[svc]} running
          </div>
        </Html>
      </group>
      {alive.filter((t) => t.status !== 'waiting').map((t) => (
        <Line key={t.id} points={[pos, taskTarget(t, state)]} color={glow(SVC_COLOR[svc], 1.2)} lineWidth={1} transparent opacity={0.35} dashed dashSize={0.15} gapSize={0.12} toneMapped={false} />
      ))}
    </group>
  )
}

function Scene({ state, onHover, labelLayer }) {
  const fargate = state.mode === 'fargate'
  return (
    <>
      <color attach="background" args={['#050b16']} />
      <ambientLight intensity={0.4} />
      <hemisphereLight args={['#7dd3fc', '#0b1220', 0.5]} />
      <directionalLight position={[8, 14, 10]} intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} />
      <Grid position={[0, -1.5, 0]} infiniteGrid cellSize={1} sectionSize={5} cellColor="#0f2033" sectionColor="#16334f" fadeDistance={40} />

      {/* cluster floor */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[14, 0.1, 8]} />
        <meshStandardMaterial color="#0b2236" transparent opacity={0.9} />
      </mesh>
      <Line points={[[-7, 0.01, -4], [7, 0.01, -4], [7, 0.01, 4], [-7, 0.01, 4], [-7, 0.01, -4]]} color={glow('#22d3ee', 1.4)} lineWidth={1.6} toneMapped={false} />
      <Line points={[[-7, 0.02, 0], [7, 0.02, 0]]} color="#475569" lineWidth={1} dashed dashSize={0.25} gapSize={0.18} />
      <Html portal={labelLayer} position={[-7, 0.1, 4.2]} distanceFactor={12} style={{ pointerEvents: 'none' }}>
        <div className="sim-tag cluster">Cluster: prod {fargate ? '· Fargate' : '· EC2 capacity'}</div>
      </Html>
      <Html portal={labelLayer} position={[7.3, 0.1, -2]} center distanceFactor={12} style={{ pointerEvents: 'none' }}><div className="sim-tag az">AZ-a</div></Html>
      <Html portal={labelLayer} position={[7.3, 0.1, 2]} center distanceFactor={12} style={{ pointerEvents: 'none' }}><div className="sim-tag az">AZ-b</div></Html>

      {!fargate && state.instances.map((i) => (
        <Instance key={i.id} inst={i} labelLayer={labelLayer} count={state.tasks.filter((t) => t.inst === i.id && t.status !== 'dead').length} />
      ))}
      {state.tasks.map((t) => (
        <TaskBox key={t.id} t={t} target={taskTarget(t, state)} fargate={fargate} onHover={onHover} labelLayer={labelLayer} />
      ))}
      <Beacon svc="web" state={state} labelLayer={labelLayer} />
      <Beacon svc="worker" state={state} labelLayer={labelLayer} />

      <OrbitControls makeDefault target={[0, 1, 0.5]} enableDamping minDistance={8} maxDistance={30} maxPolarAngle={Math.PI / 2.15} />
      <EffectComposer multisampling={4}>
        <Bloom intensity={0.8} luminanceThreshold={0.85} mipmapBlur />
      </EffectComposer>
    </>
  )
}

const WHO_COLOR = { SERVICE: '#ff9f43', SCHEDULER: '#f59e0b', TASK: '#fb923c', ASG: '#22d3ee', CAPACITY: '#67e8f9', EC2: '#f87171', YOU: '#a3e635', ECS: '#94a3b8' }

export default function EcsSim() {
  const wrap = useRef(null)
  const labelLayer = useRef(null)
  const inView = useInView(wrap, { amount: 0.3 })
  const [state, dispatch] = useReducer(reducer, 'ec2', initState)
  const [hover, setHover] = useState(null)
  const ec2 = state.mode === 'ec2'

  useEffect(() => {
    if (!inView) return
    const t = setInterval(() => dispatch({ type: 'tick' }), 750)
    return () => clearInterval(t)
  }, [inView])

  const hv = hover && state.tasks.find((t) => t.id === hover.id)
  const hvInst = hv && state.instances.find((i) => i.id === hv.inst)
  const count = (svc) => state.tasks.filter((t) => t.svc === svc && t.status === 'running').length

  return (
    <div className="sim" ref={wrap}>
      <div className="sim-stage">
        <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 10.5, 13], fov: 40 }}>
          <Scene state={state} onHover={setHover} labelLayer={labelLayer} />
        </Canvas>
        <div ref={labelLayer} className="label-layer" />

        <div className="sim-mode">
          {['ec2', 'fargate'].map((m) => (
            <button key={m} className={state.mode === m ? 'on' : ''} onClick={() => dispatch({ type: 'mode', mode: m })}>
              {m === 'ec2' ? 'EC2 launch type' : 'Fargate'}
            </button>
          ))}
        </div>

        <AnimatePresence>
          {hv && (
            <motion.div className="sim-hover" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <strong>Task {hv.id}</strong>
              <div><span>task definition</span><code>{hv.svc}:{hv.ver + 6}</code></div>
              <div><span>image</span><code>{hv.svc}:v{hv.ver}</code></div>
              <div><span>status</span><code>{hv.status.toUpperCase()}</code></div>
              <div><span>runs on</span><code>{state.mode === 'fargate' ? 'Fargate (hidden VM)' : hvInst ? `${hvInst.id} · AZ-${hvInst.az}` : 'nowhere yet'}</code></div>
              <div><span>started by</span><code>service:{hv.svc}</code></div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="sim-counters">
          <span style={{ '--c': SVC_COLOR.web }}>web {count('web')}/{state.desired.web}</span>
          <span style={{ '--c': SVC_COLOR.worker }}>worker {count('worker')}/{state.desired.worker}</span>
          {ec2 && <span style={{ '--c': '#22d3ee' }}>EC2 {state.instances.filter((i) => i.status === 'running').length} (ASG desired {state.asgDesired})</span>}
        </div>
      </div>

      <div className="sim-panel">
        <div className="sim-actions">
          <div className="sim-ptitle">Break it, change it</div>
          <button onClick={() => dispatch({ type: 'kill' })}><b>💥 Crash a web task</b><small>Who notices, and who fixes it?</small></button>
          <button disabled={!ec2} onClick={() => dispatch({ type: 'failInstance' })}><b>🔥 Kill an EC2 instance</b><small>{ec2 ? 'Tasks die with it. Two systems react.' : 'Not possible in Fargate: no instances.'}</small></button>
          <button onClick={() => dispatch({ type: 'scale', svc: 'web', n: state.desired.web >= 7 ? 3 : 7 })}>
            <b>📈 Scale web to {state.desired.web >= 7 ? 3 : 7}</b><small>{ec2 ? 'Not enough slots, so watch the ASG add instances.' : 'Fargate just adds micro-VMs.'}</small>
          </button>
          <button disabled={state.deploying} onClick={() => dispatch({ type: 'deploy' })}><b>🚀 {state.deploying ? `Deploying web v${state.version.web}…` : `Deploy web v${state.version.web + 1}`}</b><small>Rolling update: start new, then drain old.</small></button>
          <button className="ghost" onClick={() => dispatch({ type: 'reset' })}>↺ Reset</button>
        </div>
        <div className="sim-log">
          <div className="sim-ptitle">What each component did</div>
          <div>
            {state.log.map((l) => (
              <motion.div key={l.id} className="log-row" initial={{ opacity: 0, x: -10, backgroundColor: 'rgba(56,189,248,0.12)' }} animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(56,189,248,0)' }} transition={{ duration: 0.6 }}>
                <span className="log-who" style={{ '--c': WHO_COLOR[l.who] }}>{l.who}</span>
                <span>{l.msg}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
