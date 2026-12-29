'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'

const STAGES = [
  { id: 'task', icon: '▣', name: 'ECS task', sub: 'needs to read from S3' },
  { id: 'sts', icon: '⇄', name: 'STS AssumeRole', sub: 'trust policy checked' },
  { id: 'creds', icon: '⚿', name: 'Temporary keys', sub: 'expire in ~6 hours' },
  { id: 'call', icon: '✉', name: 'S3 GetObject', sub: 'signed with SigV4' },
]

const CHECKS = [
  { id: 'deny', q: 'Any explicit Deny?', where: 'all policies' },
  { id: 'scp', q: 'Org SCP allows it?', where: 'AWS Organizations' },
  { id: 'boundary', q: 'Permission boundary allows it?', where: 'if one is set' },
  { id: 'allow', q: 'Identity or resource policy allows it?', where: 'role + bucket policy' },
]

const SCENARIOS = {
  allow: {
    label: 'Allowed',
    results: ['pass', 'pass', 'pass', 'pass'],
    verdict: { ok: true, text: 'ALLOW', why: 'Nothing denies it, and the role policy grants it.' },
    policy: [
      '{',
      '  "Effect": "Allow",',
      '  "Action": "s3:GetObject",',
      '  "Resource": "arn:aws:s3:::invoices/*"',
      '}',
    ],
    hl: [1, 2, 3],
  },
  implicit: {
    label: 'No matching Allow',
    results: ['pass', 'pass', 'pass', 'fail'],
    verdict: { ok: false, text: 'IMPLICIT DENY', why: 'Nobody said no, but nobody said yes either. The default is no.' },
    policy: [
      '{',
      '  "Effect": "Allow",',
      '  "Action": "s3:ListBucket",',
      '  "Resource": "arn:aws:s3:::invoices"',
      '}',
    ],
    hl: [2],
  },
  explicit: {
    label: 'Explicit Deny',
    results: ['fail'],
    verdict: { ok: false, text: 'EXPLICIT DENY', why: 'A Deny always wins, whatever any Allow says.' },
    policy: [
      '// bucket policy on "invoices"',
      '{',
      '  "Effect": "Deny",',
      '  "Principal": "*",',
      '  "Action": "s3:*",',
      '  "Condition": { "StringNotEquals":',
      '    { "aws:SourceVpce": "vpce-0a1b" } }',
      '}',
    ],
    hl: [2, 5, 6],
  },
}

const TICK = 750

export default function Iam() {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.35 })
  const [scenario, setScenario] = useState('allow')
  const [phase, setPhase] = useState(0)
  const sc = SCENARIOS[scenario]
  const total = STAGES.length + sc.results.length + 1 // stages, checks, verdict

  useEffect(() => { setPhase(0) }, [scenario])
  useEffect(() => {
    if (!inView) return
    const delay = phase >= total ? 3200 : TICK
    const t = setTimeout(() => setPhase((p) => (p >= total ? 0 : p + 1)), delay)
    return () => clearTimeout(t)
  }, [inView, phase, total])

  const checkPhase = (i) => phase - STAGES.length - i // >0 means evaluated
  const showVerdict = phase >= total

  return (
    <section id="iam" className="iam" ref={ref}>
      <div className="section-head">
        <span className="eyebrow">Identity</span>
        <h2>How IAM decides yes or no</h2>
        <p>Your container never stores passwords. It borrows short-lived keys through a role, and every API call is checked again, in order.</p>
      </div>

      <div className="scenario-tabs">
        {Object.entries(SCENARIOS).map(([k, v]) => (
          <button key={k} className={`tab ${scenario === k ? 'on' : ''}`} onClick={() => setScenario(k)}>
            {scenario === k && <motion.span layoutId="tabpill" className="tab-pill" />}
            <span>{v.label}</span>
          </button>
        ))}
      </div>

      <div className="iam-grid">
        <div className="iam-flow">
          <div className="pipeline">
            {STAGES.map((s, i) => (
              <div key={s.id} className="pipe-item">
                <motion.div className={`stage-node ${phase > i ? 'lit' : ''}`} animate={{ scale: phase === i + 1 ? 1.08 : 1 }}>
                  <span className="stage-icon">{s.icon}</span>
                  <strong>{s.name}</strong>
                  <small>{s.sub}</small>
                </motion.div>
                {i < STAGES.length - 1 && (
                  <div className="connector">
                    <motion.div className="connector-fill" animate={{ scaleX: phase > i + 1 ? 1 : 0 }} transition={{ duration: 0.5 }} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="ladder">
            <div className="ladder-title">Policy evaluation</div>
            {CHECKS.map((c, i) => {
              const res = sc.results[i]
              const done = res && checkPhase(i) > 0
              const skipped = !res
              return (
                <motion.div key={c.id} className={`check ${done ? res : ''} ${skipped ? 'skipped' : ''}`} animate={{ x: checkPhase(i) === 1 ? 6 : 0 }}>
                  <span className="check-n">{i + 1}</span>
                  <div className="check-q">
                    <strong>{c.q}</strong>
                    <small>{c.where}</small>
                  </div>
                  <span className="check-mark">
                    {done && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }}>
                        {c.id === 'deny' ? (res === 'pass' ? 'none' : 'yes ✗') : res === 'pass' ? '✓' : '✗'}
                      </motion.span>
                    )}
                    {skipped && phase > STAGES.length + 1 && <small>skipped</small>}
                  </span>
                </motion.div>
              )
            })}
            <AnimatePresence>
              {showVerdict && (
                <motion.div
                  className={`verdict ${sc.verdict.ok ? 'ok' : 'no'}`}
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <strong>{sc.verdict.text}</strong>
                  <span>{sc.verdict.why}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="iam-side">
          <div className="code-card">
            <div className="code-head">
              <span className="dot r" /><span className="dot y" /><span className="dot g" />
              <span>{scenario === 'explicit' ? 'bucket-policy.json' : 'ecs-task-role.json'}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.pre key={scenario} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {sc.policy.map((l, i) => (
                  <div key={i} className={`code-line ${sc.hl.includes(i) ? 'hl' : ''}`}>{l}</div>
                ))}
              </motion.pre>
            </AnimatePresence>
          </div>
          <Arn />
        </div>
      </div>
    </section>
  )
}

const ARNS = {
  role: ['arn', 'aws', 'iam', '', '123456789012', 'role/ecs-task-role'],
  bucket: ['arn', 'aws', 's3', '', '', 'invoices/2026/*'],
  alb: ['arn', 'aws', 'elasticloadbalancing', 'ap-south-1', '123456789012', 'loadbalancer/app/web/50dc6c'],
}
const ARN_PARTS = [
  { k: 'Prefix', d: 'Every ARN starts with this.' },
  { k: 'Partition', d: 'aws, aws-cn (China) or aws-us-gov.' },
  { k: 'Service', d: 'Which AWS service owns the resource.' },
  { k: 'Region', d: 'Empty for global services like IAM and S3.' },
  { k: 'Account', d: '12-digit account ID. S3 bucket ARNs leave it out because bucket names are globally unique.' },
  { k: 'Resource', d: 'Type/name. Wildcards (*) are allowed in policies.' },
]

function Arn() {
  const [which, setWhich] = useState('role')
  const [sel, setSel] = useState(5)
  const parts = ARNS[which]
  return (
    <div className="arn-card">
      <div className="arn-top">
        <strong>Anatomy of an ARN</strong>
        <div className="arn-switch">
          {Object.keys(ARNS).map((k) => (
            <button key={k} className={which === k ? 'on' : ''} onClick={() => setWhich(k)}>{k}</button>
          ))}
        </div>
      </div>
      <div className="arn-string">
        {parts.map((p, i) => (
          <span key={i}>
            <span className={`arn-seg s${i} ${sel === i ? 'sel' : ''} ${p === '' ? 'empty' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => setSel(i)}>
              {p === '' ? '∅' : p}
            </span>
            {i < parts.length - 1 && <span className="arn-colon">:</span>}
          </span>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={sel} className={`arn-explain s${sel}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <strong>{ARN_PARTS[sel].k}</strong> {ARN_PARTS[sel].d}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
