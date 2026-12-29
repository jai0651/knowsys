'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Seg } from '../kit'

// The request being judged: app-role (account 111…) calls s3:GetObject on arn:aws:s3:::invoices/42.pdf.
// Order follows AWS's evaluation flow: explicit deny → SCP/RCP → resource policy → boundary → session → identity.

const DEFAULT = { cross: false, deny: 'none', scp: 'allow', res: 'none', bound: 'none', sess: 'none', id: 'allow' }

const PRESETS = [
  { l: 'Typical app', s: { ...DEFAULT } },
  { l: 'Bucket policy only', s: { ...DEFAULT, res: 'allow', id: 'none' } },
  { l: 'Cross-account, one side', s: { ...DEFAULT, cross: true } },
  { l: 'Cross-account, both sides', s: { ...DEFAULT, cross: true, res: 'allow' } },
  { l: 'Boundary blocks it', s: { ...DEFAULT, bound: 'dynamo' } },
  { l: 'Deny wins', s: { ...DEFAULT, res: 'allow', deny: 'vpce' } },
]

const CONTROLS = [
  { k: 'cross', t: 'Where is the bucket?', o: [{ v: false, l: 'same account (111…)' }, { v: true, l: 'account B (222…)' }],
    code: (v) => v ? 'arn:aws:s3:::invoices  →  owned by 222233334444' : 'arn:aws:s3:::invoices  →  owned by 111122223333' },
  { k: 'deny', t: 'Explicit Deny', o: [{ v: 'none', l: 'none' }, { v: 'vpce', l: 'bucket: VPC endpoint only' }, { v: 'id', l: 'identity: Deny s3:*' }],
    code: (v) => v === 'none' ? '// no Deny statements match' : v === 'vpce'
      ? '{ "Effect": "Deny", "Principal": "*", "Action": "s3:*",\n  "Condition": { "StringNotEquals": { "aws:SourceVpce": "vpce-0a1b" } } }\n// this request came from the internet, not vpce-0a1b'
      : '{ "Effect": "Deny", "Action": "s3:*", "Resource": "arn:aws:s3:::invoices/*" }' },
  { k: 'scp', t: 'SCP / RCP (Organizations)', o: [{ v: 'allow', l: 'FullAWSAccess' }, { v: 'block', l: 'no Allow for S3' }],
    code: (v) => v === 'allow' ? '{ "Effect": "Allow", "Action": "*", "Resource": "*" }   // FullAWSAccess' : '// FullAWSAccess replaced by an allow-list without s3:*' },
  { k: 'res', t: 'Bucket policy', o: [{ v: 'none', l: 'nothing for this role' }, { v: 'allow', l: 'allows app-role' }],
    code: (v) => v === 'none' ? '// no statement names app-role' : '{ "Effect": "Allow",\n  "Principal": { "AWS": "arn:aws:iam::111122223333:role/app-role" },\n  "Action": "s3:GetObject", "Resource": "arn:aws:s3:::invoices/*" }' },
  { k: 'bound', t: 'Permission boundary', o: [{ v: 'none', l: 'none' }, { v: 's3', l: 'allows s3:*' }, { v: 'dynamo', l: 'only dynamodb:*' }],
    code: (v) => v === 'none' ? '// no boundary on app-role' : `{ "Effect": "Allow", "Action": "${v === 's3' ? 's3:*' : 'dynamodb:*'}", "Resource": "*" }` },
  { k: 'sess', t: 'Session policy', o: [{ v: 'none', l: 'none' }, { v: 's3', l: 'allows s3:Get*' }, { v: 'list', l: 'only s3:ListBucket' }],
    code: (v) => v === 'none' ? '// AssumeRole called without Policy' : `// passed in AssumeRole --policy\n{ "Effect": "Allow", "Action": "${v === 's3' ? 's3:Get*' : 's3:ListBucket'}", "Resource": "*" }` },
  { k: 'id', t: 'Identity policy (app-role)', o: [{ v: 'allow', l: 'allows s3:GetObject' }, { v: 'none', l: 'nothing for S3' }],
    code: (v) => v === 'allow' ? '{ "Effect": "Allow", "Action": "s3:GetObject",\n  "Resource": "arn:aws:s3:::invoices/*" }' : '// only dynamodb:* and logs:* statements' },
]

function evaluate(s) {
  const steps = []
  const push = (k, q, res, note) => steps.push({ k, q, res, note })
  const end = (kind, why) => ({ steps, kind, why })
  const resAllow = s.res === 'allow'
  const idAllow = s.id === 'allow'

  if (s.deny !== 'none') {
    push('deny', 'Any explicit Deny?', 'deny', s.deny === 'vpce'
      ? 'The bucket policy denies s3:* unless the request comes through vpce-0a1b. This one came over the internet.'
      : 'app-role\'s own policy has "Effect": "Deny" on s3:* for invoices/*.')
    return end('explicit', 'A matching Deny ends evaluation. No Allow anywhere, in any policy, can override it.')
  }
  push('deny', 'Any explicit Deny?', 'pass', 'No statement with "Effect": "Deny" matches this request.')

  if (s.scp === 'block') {
    push('scp', 'Do SCPs / RCPs allow it?', 'fail', 'The SCP on this account has no Allow for s3:GetObject.')
    return end('implicit', 'Organization guardrails don\'t allow S3 here. They only ever take away, so nothing inside the account can fix this.')
  }
  push('scp', 'Do SCPs / RCPs allow it?', 'pass', 'FullAWSAccess is attached. Guardrails never grant. They just don\'t get in the way.')

  if (s.cross) {
    push('res', 'Does the bucket policy allow it?', resAllow ? 'pass' : 'fail', resAllow
      ? 'Account B\'s bucket policy names arn:aws:iam::111…:role/app-role. That is B\'s half of the yes.'
      : 'Cross-account: the bucket owner (222…) must allow this role in the bucket policy. It doesn\'t.')
    if (!resAllow) return end('implicit', 'Cross-account access needs a yes from both accounts. Account B, the bucket owner, never said yes.')
  } else {
    push('res', 'Does the bucket policy allow it?', resAllow ? 'pass' : 'skip', resAllow
      ? 'It allows the role ARN. In the same account that counts as an Allow on its own, but the boundary and session policy still apply.'
      : 'No statement for this role. Same account, so an identity-policy Allow can still be enough. Keep going.')
  }

  if (s.bound === 'none') push('bound', 'Does the permission boundary allow it?', 'skip', 'No boundary set on app-role. Nothing to cap.')
  else if (s.bound === 's3') push('bound', 'Does the permission boundary allow it?', 'pass', 'The boundary allows s3:*.')
  else {
    push('bound', 'Does the permission boundary allow it?', 'fail', 'The boundary only allows dynamodb:*. The role can never go beyond that.')
    return end('implicit', 'The permission boundary is a ceiling, and S3 is outside it. It doesn\'t matter what the role\'s policies say.')
  }

  if (s.sess === 'none') push('sess', 'Does the session policy allow it?', 'skip', 'The session was created without a session policy.')
  else if (s.sess === 's3') push('sess', 'Does the session policy allow it?', 'pass', 'The session policy allows s3:Get*.')
  else {
    push('sess', 'Does the session policy allow it?', 'fail', 'This session was narrowed to s3:ListBucket when it was created.')
    return end('implicit', 'Session policies narrow one session. This one was handed out for listing only.')
  }

  if (s.cross) {
    push('id', 'Does the identity policy allow it?', idAllow ? 'pass' : 'fail', idAllow
      ? 'app-role\'s policy allows s3:GetObject on arn:aws:s3:::invoices/*. That is A\'s half of the yes.'
      : 'Cross-account: the caller\'s own account must allow it too. app-role has no such Allow.')
    return idAllow
      ? end('allow', 'Both accounts said yes, nothing denies it, and every cap allows it.')
      : end('implicit', 'Account A never said yes. A bucket policy in B cannot grant permissions that A\'s IAM doesn\'t give its own role.')
  }
  if (idAllow) {
    push('id', 'Does the identity policy allow it?', 'pass', 'app-role\'s policy allows s3:GetObject on invoices/*.')
    return end('allow', resAllow ? 'Allowed twice over: by the identity policy and by the bucket policy.' : 'The identity policy allows it, and nothing caps or denies it.')
  }
  push('id', 'Does the identity policy allow it?', resAllow ? 'skip' : 'fail', resAllow
    ? 'No identity Allow. In the same account the bucket policy\'s Allow is enough.'
    : 'No identity Allow either.')
  return resAllow
    ? end('allow', 'Same account: the bucket policy\'s Allow is enough on its own. (Not true for KMS keys or cross-account.)')
    : end('implicit', 'Nothing said yes. Every request starts as denied.')
}

const VERDICT = { allow: 'ALLOW', implicit: 'IMPLICIT DENY', explicit: 'EXPLICIT DENY' }
const MARK = { pass: '✓', fail: '✕', deny: '⛔', skip: '–' }

export default function Playground() {
  const [s, setS] = useState(DEFAULT)
  const r = evaluate(s)
  const key = JSON.stringify(s)
  const set = (k, v) => setS({ ...s, [k]: v })
  const total = 6

  return (
    <div className="iamm-play">
      <div className="iamm-presets">
        <span>Try a scenario</span>
        {PRESETS.map((p) => (
          <button key={p.l} className={JSON.stringify(p.s) === key ? 'on' : ''} onClick={() => setS(p.s)}>{p.l}</button>
        ))}
      </div>

      <div className="iamm-req">
        <b>The request</b>
        <code>arn:aws:sts::111122223333:assumed-role/app-role/9f2c  →  s3:GetObject  →  arn:aws:s3:::invoices/42.pdf</code>
      </div>

      <div className="iamm-play-grid">
        <div className="iamm-ctrls">
          {CONTROLS.map((c) => (
            <div key={c.k} className={`iamm-ctrl ${r.steps.find((x) => x.k === c.k)?.res ?? (c.k === 'cross' ? '' : 'unreached')}`}>
              <div className="iamm-ctrl-top">
                <b>{c.t}</b>
                <Seg options={c.o} value={s[c.k]} onChange={(v) => set(c.k, v)} label={c.t} />
              </div>
              <pre>{c.code(s[c.k])}</pre>
            </div>
          ))}
        </div>

        <div className="iamm-path" aria-live="polite">
          <div className="iamm-path-head">Decision path <small>top to bottom, stops at the first answer</small></div>
          {r.steps.map((st, i) => (
            <motion.div key={key + st.k} className={`iamm-check ${st.res}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.16 }}>
              <span className="iamm-mark">{MARK[st.res]}</span>
              <div><b>{st.q}</b><p>{st.note}</p></div>
            </motion.div>
          ))}
          {r.steps.length < total && (
            <motion.div key={key + 'stop'} className="iamm-stopped" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: r.steps.length * 0.16 }}>
              {total - r.steps.length} later check{total - r.steps.length > 1 ? 's' : ''} never run
            </motion.div>
          )}
          <motion.div key={key + 'v'} className={`iamm-verdict ${r.kind}`} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: r.steps.length * 0.16 + 0.1 }}>
            <strong>{VERDICT[r.kind]}</strong>
            <p>{r.why}</p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
