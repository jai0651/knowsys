'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Html, Line, Grid, RoundedBox, Float, Sparkles } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { AZ_X, POS } from './data'

const Ctx = createContext({ focus: null, setHover: () => {}, hover: null, labelLayer: null })
const isActive = (focus, id) => !focus || focus.includes(id)

/* ---------- helpers ---------- */
const rect = (w, d, y = 0) => [
  [-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2], [-w / 2, y, -d / 2],
]
const glow = (hex, k = 2.5) => new THREE.Color(hex).multiplyScalar(k)

function forEachMaterial(root, fn) {
  root.traverse((o) => {
    if (!o.material) return
    ;(Array.isArray(o.material) ? o.material : [o.material]).forEach(fn)
  })
}

/** A selectable, fade-able piece of infrastructure. Dims when not in focus. */
function Part({ id, children, hideWhenDim = false, hoverable = true, ...rest }) {
  const ref = useRef()
  const { focus, setHover, hover } = useContext(Ctx)
  // security groups etc. only appear when a step explicitly focuses them
  const active = hideWhenDim ? !!focus?.includes(id) : isActive(focus, id)
  const hovered = hover === id

  useLayoutEffect(() => {
    forEachMaterial(ref.current, (m) => {
      if (m.userData.base === undefined) {
        m.userData.base = m.opacity ?? 1
        if (hideWhenDim) m.opacity = 0
      }
      m.transparent = true
    })
  })

  useFrame((_, dt) => {
    const k = active ? 1 : hideWhenDim ? 0 : 0.12
    forEachMaterial(ref.current, (m) => {
      m.opacity = THREE.MathUtils.damp(m.opacity, m.userData.base * k, 6, dt)
    })
    const s = hovered && hoverable ? 1.04 : 1
    ref.current.scale.x = ref.current.scale.y = ref.current.scale.z = THREE.MathUtils.damp(ref.current.scale.x, s, 10, dt)
  })

  const handlers = hoverable
    ? {
        onPointerOver: (e) => { e.stopPropagation(); setHover(id); document.body.style.cursor = 'pointer' },
        onPointerOut: () => { setHover(null); document.body.style.cursor = '' },
      }
    : {}

  return (
    <group ref={ref} {...handlers} {...rest}>
      {children}
    </group>
  )
}

function Label({ id, position, children, kind = '' }) {
  const { focus, hover, labelLayer } = useContext(Ctx)
  const active = isActive(focus, id)
  return (
    <Html portal={labelLayer} position={position} center distanceFactor={11} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div className={`scene-label ${kind} ${active ? '' : 'dim'} ${hover === id ? 'hot' : ''}`}>{children}</div>
    </Html>
  )
}

/* ---------- infrastructure pieces ---------- */
function Subnet({ position, w, d, color }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[w, 0.08, d]} />
        <meshStandardMaterial color={color} transparent opacity={0.22} roughness={0.6} />
      </mesh>
      <Line points={rect(w, d, 0.1)} color={glow(color, 1.6)} lineWidth={1.6} transparent opacity={0.9} toneMapped={false} />
    </group>
  )
}

function Tier({ id, z, d, color }) {
  return (
    <Part id={id}>
      <Subnet position={[-AZ_X, 0, z]} w={6.1} d={d} color={color} />
      <Subnet position={[AZ_X, 0, z]} w={6.1} d={d} color={color} />
    </Part>
  )
}

function VpcShell() {
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(14.6, 2.8, 10.4)), [])
  return (
    <Part id="vpc" hoverable={false}>
      <mesh position={[0, -0.02, 0.15]} receiveShadow>
        <boxGeometry args={[14.6, 0.04, 10.4]} />
        <meshStandardMaterial color="#0b2236" transparent opacity={0.85} roughness={0.9} />
      </mesh>
      <lineSegments geometry={edges} position={[0, 1.4, 0.15]}>
        <lineBasicMaterial color={glow('#38bdf8', 1.3)} transparent opacity={0.35} toneMapped={false} />
      </lineSegments>
      {/* AZ dashed outlines */}
      {[-AZ_X, AZ_X].map((x) => (
        <Line key={x} points={rect(6.6, 10, 0.12)} position={[x, 0, 0.15]} color="#94a3b8" dashed dashSize={0.25} gapSize={0.18} lineWidth={1} transparent opacity={0.5} />
      ))}
    </Part>
  )
}

function Igw() {
  const m = <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={0.9} metalness={0.4} roughness={0.3} />
  return (
    <Part id="igw" position={POS.igw}>
      <mesh position={[-0.85, 0.85, 0]} castShadow><boxGeometry args={[0.22, 1.7, 0.35]} />{m}</mesh>
      <mesh position={[0.85, 0.85, 0]} castShadow><boxGeometry args={[0.22, 1.7, 0.35]} />{m}</mesh>
      <mesh position={[0, 1.78, 0]} castShadow><boxGeometry args={[1.95, 0.22, 0.35]} />{m}</mesh>
      <mesh position={[0, 0.85, 0]}>
        <planeGeometry args={[1.48, 1.6]} />
        <meshBasicMaterial color={glow('#38bdf8', 1.2)} transparent opacity={0.12} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </Part>
  )
}

function Alb() {
  return (
    <Part id="alb" position={POS.alb}>
      <RoundedBox args={[8.8, 0.32, 0.75]} radius={0.12} castShadow>
        <meshStandardMaterial color="#1e3a5f" metalness={0.5} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.17, 0]}>
        <boxGeometry args={[8.4, 0.02, 0.12]} />
        <meshBasicMaterial color={glow('#ff9f43', 2)} toneMapped={false} />
      </mesh>
      {[-AZ_X, 0, AZ_X].map((x) => (
        <mesh key={x} position={[x, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.38, 0.28, 32]} />
          <meshStandardMaterial color="#ff9f43" emissive="#ff7a00" emissiveIntensity={0.6} metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
    </Part>
  )
}

function Nat() {
  return (
    <Part id="nat" position={POS.nat}>
      <RoundedBox args={[1.1, 0.7, 1.0]} radius={0.12} position={[0, 0.35, 0]} castShadow>
        <meshStandardMaterial color="#a16207" emissive="#facc15" emissiveIntensity={0.35} metalness={0.4} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.95, 0]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshBasicMaterial color={glow('#facc15', 3)} toneMapped={false} />
      </mesh>
    </Part>
  )
}

function Instance({ id, position, visible = true }) {
  const g = useRef()
  useFrame((_, dt) => {
    const s = visible ? 1 : 0.0001
    const cur = g.current.scale.x
    const n = THREE.MathUtils.damp(cur, s, visible ? 4 : 10, dt)
    g.current.scale.setScalar(n)
  })
  return (
    <group ref={g} position={position} scale={visible ? 1 : 0.0001}>
      <Part id={id}>
        <RoundedBox args={[1.7, 0.5, 1.5]} radius={0.08} castShadow receiveShadow>
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0.02, 0.76]}>
          <boxGeometry args={[1.3, 0.06, 0.01]} />
          <meshBasicMaterial color={glow('#22d3ee', 2)} toneMapped={false} />
        </mesh>
        {/* ECS tasks = containers on the host */}
        {[-0.42, 0.42].map((x) => (
          <RoundedBox key={x} args={[0.62, 0.5, 0.9]} radius={0.06} position={[x, 0.52, 0]} castShadow>
            <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.25} metalness={0.2} roughness={0.45} />
          </RoundedBox>
        ))}
      </Part>
    </group>
  )
}

function Database({ id, position, standby = false }) {
  const color = standby ? '#6d28d9' : '#8b5cf6'
  return (
    <Part id={id} position={position}>
      {[0.2, 0.62, 1.04].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.36, 48]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={standby ? 0.12 : 0.3} metalness={0.5} roughness={0.3} />
        </mesh>
      ))}
    </Part>
  )
}

function SecurityGroup({ id, position, size }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)), [size])
  return (
    <Part id={id} hideWhenDim hoverable={false} position={position}>
      <mesh>
        <boxGeometry args={size} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.06} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={glow('#f87171', 2)} transparent opacity={0.9} toneMapped={false} />
      </lineSegments>
    </Part>
  )
}

function Laptop() {
  return (
    <Float speed={2} rotationIntensity={0.15} floatIntensity={0.4}>
      <Part id="user" position={POS.user}>
        <RoundedBox args={[1.5, 0.08, 1]} radius={0.03} castShadow>
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
        </RoundedBox>
        <group position={[0, 0.5, -0.5]} rotation={[-0.25, 0, 0]}>
          <RoundedBox args={[1.5, 1, 0.05]} radius={0.03}>
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
          </RoundedBox>
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[1.36, 0.86]} />
            <meshBasicMaterial color={glow('#38bdf8', 0.9)} toneMapped={false} />
          </mesh>
        </group>
      </Part>
    </Float>
  )
}

function Route53() {
  const r = useRef()
  useFrame((_, dt) => (r.current.rotation.y += dt * 0.4))
  return (
    <Part id="r53" position={POS.r53}>
      <mesh ref={r} castShadow>
        <cylinderGeometry args={[0.7, 0.7, 0.5, 6]} />
        <meshStandardMaterial color="#7c3aed" emissive="#8b5cf6" emissiveIntensity={0.6} metalness={0.5} roughness={0.3} />
      </mesh>
    </Part>
  )
}

function ExternalApi() {
  const r = useRef()
  useFrame((_, dt) => { r.current.rotation.y += dt * 0.3; r.current.rotation.x += dt * 0.1 })
  return (
    <Part id="ext" position={POS.ext}>
      <mesh ref={r}>
        <icosahedronGeometry args={[0.75, 1]} />
        <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.5} wireframe />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.35, 24, 24]} />
        <meshBasicMaterial color={glow('#fde047', 1.5)} toneMapped={false} />
      </mesh>
    </Part>
  )
}

/* ---------- motion ---------- */
function FlowPath({ pts, color, delay = 0 }) {
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'),
    [pts],
  )
  const linePts = useMemo(() => curve.getPoints(120), [curve])
  const packet = useRef()
  const halo = useRef()
  const line = useRef()
  const start = useRef(null)
  const dur = Math.max(1.4, curve.getLength() / 6.5)

  useFrame(({ clock }, dt) => {
    if (start.current === null) start.current = clock.elapsedTime
    const cycle = dur + 0.7
    const local = clock.elapsedTime - start.current - delay
    const raw = local < 0 ? 0 : (local % cycle) / dur
    const t = Math.min(raw, 1)
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    curve.getPointAt(e, packet.current.position)
    halo.current.position.copy(packet.current.position)
    const pulse = raw > 1 ? 1 + (raw - 1) * 3 : 1
    halo.current.scale.setScalar(pulse)
    halo.current.material.opacity = raw > 1 ? Math.max(0, 0.6 - (raw - 1) * 1.2) : 0.35
    if (line.current) line.current.material.dashOffset -= dt * 1.2
  })

  return (
    <group>
      <Line ref={line} points={linePts} color={glow(color, 1.4)} lineWidth={2} dashed dashSize={0.3} gapSize={0.2} transparent opacity={0.7} toneMapped={false} />
      <mesh ref={packet}>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshBasicMaterial color={glow(color, 4)} toneMapped={false} />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.34, 24, 24]} />
        <meshBasicMaterial color={glow(color, 2)} transparent opacity={0.35} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

function CameraRig({ cam, target }) {
  const { camera, controls } = useThree()
  const since = useRef(0)
  const vp = useMemo(() => new THREE.Vector3(), [])
  const vt = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => { since.current = 0 }, [cam, target])
  useFrame((_, dt) => {
    since.current += dt
    if (!controls || since.current > 2.2) return
    const a = 1 - Math.exp(-3 * dt)
    camera.position.lerp(vp.set(...cam), a)
    controls.target.lerp(vt.set(...target), a)
    controls.update()
  })
  return null
}

/* ---------- scene ---------- */
function World({ step }) {
  const scaled = step.id === 'scale'
  return (
    <>
      <VpcShell />
      <Tier id="pub" z={3.0} d={2.6} color="#22c55e" />
      <Tier id="app" z={0} d={2.4} color="#3b82f6" />
      <Tier id="data" z={-3.25} d={2.2} color="#a855f7" />

      <Part id="asg" hoverable={false}>
        <Line points={rect(13.2, 2.9, 0.16)} position={[0, 0, 0]} color={glow('#22d3ee', 1.5)} dashed dashSize={0.35} gapSize={0.2} lineWidth={1.6} toneMapped={false} />
      </Part>

      <Igw />
      <Alb />
      <Nat />
      <Instance id="instA1" position={POS.instA1} />
      <Instance id="instB1" position={POS.instB1} />
      <Instance id="instA2" position={POS.instA2} visible={scaled} />
      <Instance id="instB2" position={POS.instB2} visible={scaled} />
      <Database id="rds" position={POS.rds} />
      <Database id="rds" position={POS.rdsStandby} standby />
      <Part id="rds" hoverable={false}>
        <Line points={[[-AZ_X + 0.7, 0.6, -3.25], [AZ_X - 0.7, 0.6, -3.25]]} color={glow('#c084fc', 1.5)} dashed dashSize={0.15} gapSize={0.12} lineWidth={1.5} toneMapped={false} />
      </Part>

      <SecurityGroup id="sg-alb" position={[0, 0.6, 3.5]} size={[9.4, 1.0, 1.3]} />
      <SecurityGroup id="sg-app" position={[0, 0.6, 0]} size={[12.6, 1.3, 2.1]} />
      <SecurityGroup id="sg-db" position={[0, 0.65, -3.25]} size={[12.6, 1.5, 1.8]} />

      <Laptop />
      <Route53 />
      <ExternalApi />

      {/* labels */}
      <Label id="vpc" position={[-7.3, 3.0, -5]} kind="big">VPC · 10.0.0.0/16</Label>
      <Label id="vpc" position={[-AZ_X, 0.2, -5.6]} kind="muted">Availability Zone a</Label>
      <Label id="vpc" position={[AZ_X, 0.2, -5.6]} kind="muted">Availability Zone b</Label>
      <Label id="pub" position={[-7.9, 0.3, 3.0]} kind="green">Public</Label>
      <Label id="app" position={[-7.9, 0.3, 0]} kind="blue">Private · app</Label>
      <Label id="data" position={[-7.9, 0.3, -3.25]} kind="violet">Private · data</Label>
      <Label id="igw" position={[0, 2.4, 5.2]}>Internet Gateway</Label>
      <Label id="alb" position={[1.6, 1.25, 3.5]}>Application Load Balancer</Label>
      <Label id="nat" position={[-5.3, 1.55, 2.2]}>NAT Gateway</Label>
      <Label id="instB1" position={[4.3, 1.55, 0]}>EC2 + ECS tasks</Label>
      <Label id="asg" position={[0, 0.4, 1.7]} kind="cyan">Auto Scaling Group</Label>
      <Label id="rds" position={[-AZ_X, 1.75, -3.25]}>RDS primary</Label>
      <Label id="rds" position={[AZ_X, 1.75, -3.25]} kind="muted">RDS standby</Label>
      <Label id="user" position={[0, 2.2, 12.5]}>You</Label>
      <Label id="r53" position={[-5.5, 2.1, 11]}>Route 53</Label>
      <Label id="ext" position={[6.5, 2.5, 11.5]}>Third-party API</Label>
      <Label id="sg-alb" position={[4.9, 1.3, 4.3]} kind="red">alb-sg</Label>
      <Label id="sg-app" position={[6.5, 1.4, 1.1]} kind="red">app-sg</Label>
      <Label id="sg-db" position={[6.5, 1.5, -2.4]} kind="red">db-sg</Label>

      {step.path && <FlowPath key={step.id} {...step.path} />}
      {step.extraPaths?.map((p, i) => <FlowPath key={step.id + i} {...p} delay={0.35 * (i + 1)} />)}
    </>
  )
}

export default function VpcScene({ step, hover, setHover, labelLayer }) {
  const ctx = useMemo(() => ({ focus: step.focus, hover, setHover, labelLayer }), [step.focus, hover, setHover, labelLayer])
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: step.cam, fov: 38, near: 0.1, far: 200 }} gl={{ antialias: true }}>
      <color attach="background" args={['#050b16']} />
      <fog attach="fog" args={['#050b16', 30, 70]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[10, 18, 12]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} />
      <pointLight position={[-10, 6, -8]} intensity={40} color="#6366f1" />
      <hemisphereLight args={["#7dd3fc", "#0b1220", 0.6]} />

      <Grid position={[0, -0.05, 0]} infiniteGrid cellSize={1} sectionSize={5} cellColor="#0f2033" sectionColor="#16334f" fadeDistance={55} fadeStrength={1.5} />
      <Sparkles count={80} scale={[40, 10, 40]} size={2} speed={0.2} color="#38bdf8" opacity={0.4} />

      <Ctx.Provider value={ctx}>
        <World step={step} />
      </Ctx.Provider>

      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={6} maxDistance={45} maxPolarAngle={Math.PI / 2.1} />
      <CameraRig cam={step.cam} target={step.target} />

      <EffectComposer multisampling={4}>
        <Bloom intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.25} darkness={0.7} />
      </EffectComposer>
    </Canvas>
  )
}
