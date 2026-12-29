'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Chapter, Debug, Module, Quiz, Seg, Tabs, WhyGrid, focusMap, flash } from '../kit'
import '../aws.css'
import './iam.css'
import META from '../../../../content/aws/iam-roles-and-policies.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import { COLS, E, INFO, LANES, N, STATUSES, STEPS, TOURS } from './data'
import Playground from './Playground'


const WHY = [
  { n: '1', node: 'user', t: 'Principal', c: '#a3e635', is: 'Anything that can make a signed request: an IAM user, a role session, a federated user or an AWS service.', why: 'Every request must say who is asking before AWS can decide anything.', like: 'A person at the door' },
  { n: '2', node: 'role', t: 'Role', c: '#34d399', is: 'An identity with permissions but no password and no long-term keys. Someone assumes it and gets a session.', why: 'Long-lived keys leak. Roles let code and people borrow permissions for an hour, then they expire.', like: 'A visitor badge' },
  { n: '3', node: 'trust', t: 'Trust policy', c: '#fbbf24', is: 'The policy on a role that lists who may assume it (Principal) and under which conditions.', why: 'Without it, anyone who knew the role\'s name could use it.', like: 'The list at reception' },
  { n: '4', node: 'creds', t: 'Temporary credentials', c: '#38bdf8', is: 'An access key (ASIA…), a secret and a session token from STS. Valid from 15 minutes to 12 hours.', why: 'If they leak, they stop working on their own.', like: 'A badge that stops working at 6pm' },
  { n: '5', node: 'idpol', t: 'Identity policy', c: '#a78bfa', is: 'JSON attached to a user, group or role: which actions, on which resources, under which conditions.', why: 'It says what this principal may do, wherever it goes.', like: 'Which floors the badge opens' },
  { n: '6', node: 'respol', t: 'Resource policy', c: '#f472b6', is: 'JSON attached to the resource itself (a bucket, key or queue). It names which principals may do what to it.', why: 'It lets a resource owner say yes to other accounts without touching their IAM.', like: 'A lock on one room' },
]

/* ------------------------------------------------------------------ */
/* Chapter 2: where policies attach                                    */
/* ------------------------------------------------------------------ */

const PRINCIPALS = [
  ['IAM user', 'arn:aws:iam::111…:user/ci-bot'],
  ['Role session', 'arn:aws:sts::111…:assumed-role/app-role/9f2c'],
  ['AWS service', 'ecs-tasks.amazonaws.com'],
  ['Federated user', 'SAML / OIDC → role session'],
  ['Whole account', 'arn:aws:iam::222…:root'],
  ['Anyone', '"Principal": "*" (use with conditions)'],
]

const POL = {
  scp: { t: 'SCP', c: '#f87171', at: 'Organization root, an OU or an account', grants: false, caps: 'What every IAM user and role in member accounts can do. Not the management account. Not service-linked roles.',
    json: '{ "Effect": "Deny", "Action": "*", "Resource": "*",\n  "Condition": { "StringNotEquals":\n    { "aws:RequestedRegion": ["ap-south-1"] } } }' },
  rcp: { t: 'RCP', c: '#fb7185', at: 'Organization root, an OU or an account', grants: false, caps: 'What anyone, inside or outside the org, can do to resources in member accounts (S3, STS, KMS, SQS, Secrets Manager).',
    json: '{ "Effect": "Deny", "Principal": "*", "Action": "s3:*", "Resource": "*",\n  "Condition": { "StringNotEqualsIfExists":\n    { "aws:PrincipalOrgID": "o-a1b2c3" } } }' },
  boundary: { t: 'Permission boundary', c: '#c4b5fd', at: 'One IAM user or role', grants: false, caps: 'The most that identity policies can ever give this principal.',
    json: '// set as PermissionsBoundary on app-role\n{ "Effect": "Allow",\n  "Action": ["s3:*", "dynamodb:*", "logs:*"],\n  "Resource": "*" }' },
  identity: { t: 'Identity policy', c: '#a78bfa', at: 'A user, a group or a role', grants: true, caps: 'Nothing. It grants.',
    json: '{ "Effect": "Allow", "Action": "s3:GetObject",\n  "Resource": "arn:aws:s3:::invoices/*" }' },
  resource: { t: 'Resource policy', c: '#f472b6', at: 'The resource: bucket, KMS key, queue, topic, a role\'s trust policy', grants: true, caps: 'Nothing. It grants, including to other accounts.',
    json: '{ "Effect": "Allow",\n  "Principal": { "AWS": "arn:aws:iam::222233334444:role/Auditor" },\n  "Action": "s3:GetObject",\n  "Resource": "arn:aws:s3:::invoices/*" }' },
  session: { t: 'Session policy', c: '#93c5fd', at: 'Passed in the AssumeRole or federation call. Lives only as long as that session.', grants: false, caps: 'One session, below what the role allows.',
    json: '// aws sts assume-role … --policy file://p.json\n{ "Effect": "Allow", "Action": "s3:GetObject",\n  "Resource": "arn:aws:s3:::invoices/tenant-42/*" }' },
}

function Layers() {
  const [p, setP] = useState('identity')
  const on = (k) => (p === k ? 'on' : 'dim')
  const cur = POL[p]
  return (
    <div className="iamm-layers">
      <div className="iamm-principals">
        <span className="iamm-k">Who can be a principal</span>
        <div>{PRINCIPALS.map(([t, s]) => <span key={t} className="iamm-pchip"><b>{t}</b><code>{s}</code></span>)}</div>
      </div>

      <div className="iamm-pick">
        <span className="iamm-k">Pick a policy type</span>
        <div className="iamm-pick-row">
          {Object.entries(POL).map(([k, v]) => (
            <button key={k} className={p === k ? 'on' : ''} style={{ '--c': v.c }} onClick={() => setP(k)}>
              {v.t}<small>{v.grants ? 'grants' : 'caps only'}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="iamm-layers-grid">
        <div className={`iamm-org ${p === 'scp' || p === 'rcp' ? 'on' : ''}`} style={{ '--c': POL[p === 'rcp' ? 'rcp' : 'scp'].c }}>
          <span className="iamm-tag">AWS Organization · <em className={p === 'scp' ? 'hl' : ''}>SCPs</em> + <em className={p === 'rcp' ? 'hl' : ''}>RCPs</em> on root / OU / account</span>
          <div className="iamm-acct">
            <span className="iamm-tag plain">Account 111122223333</span>
            <div className="iamm-acct-row">
              <div className="iamm-principal">
                <span className="iamm-tag plain">Principal · role app-role</span>
                <div className={`iamm-boundary ${on('boundary')}`} style={{ '--c': POL.boundary.c }}>
                  <span className="iamm-tag">Permission boundary (ceiling)</span>
                  <div className={`iamm-box ${on('identity')}`} style={{ '--c': POL.identity.c }}>Identity policies<small>invoices-read, logs-write</small></div>
                </div>
                <div className={`iamm-box ${on('session')}`} style={{ '--c': POL.session.c }}>Session policy<small>only while this session lives</small></div>
              </div>
              <div className="iamm-resource">
                <span className="iamm-tag plain">Resources</span>
                <div className={`iamm-box ${on('resource')}`} style={{ '--c': POL.resource.c }}>Bucket policy<small>on s3://invoices</small></div>
                <div className={`iamm-box ${on('resource')}`} style={{ '--c': POL.resource.c }}>Key policy<small>on KMS key inv-key</small></div>
                <div className={`iamm-box ${on('resource')}`} style={{ '--c': POL.resource.c }}>Trust policy<small>on app-role itself</small></div>
              </div>
            </div>
          </div>
        </div>

        <motion.div key={p} className="iamm-polcard" style={{ '--c': cur.c }} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
          <h3>{cur.t}</h3>
          <div className="lm-field"><span>attaches to</span><code>{cur.at}</code></div>
          <div className="lm-field"><span>can it grant?</span><code className={cur.grants ? 'iamm-yes' : 'iamm-no'}>{cur.grants ? 'Yes' : 'No, never'}</code></div>
          <div className="lm-field"><span>what it limits</span><code>{cur.caps}</code></div>
          <pre>{cur.json}</pre>
        </motion.div>
      </div>

      <div className="iamm-formula">
        <b>Effective permissions</b>
        <code>(identity <i>or</i> resource<sup>*</sup>) <i>and</i> boundary <i>and</i> session <i>and</i> SCP/RCP, <i>minus</i> any explicit Deny</code>
        <small>* same account. Across accounts it is identity <i>and</i> resource.</small>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 6: production settings                                      */
/* ------------------------------------------------------------------ */

function LeastPriv() {
  return (
    <div className="deep-card">
      <h4>Least privilege, in practice</h4>
      <div className="iamm-before">
        <div><span className="iamm-no">Before</span><pre>{'{ "Effect": "Allow",\n  "Action": "s3:*",\n  "Resource": "*" }'}</pre><small>Any action on every bucket in the account, including deleting them.</small></div>
        <div><span className="iamm-yes">After</span><pre>{'{ "Effect": "Allow",\n  "Action": ["s3:GetObject", "s3:PutObject"],\n  "Resource": "arn:aws:s3:::invoices/app/*" }'}</pre><small>Two actions, one prefix. Add ListBucket on the bucket ARN only if the code lists.</small></div>
      </div>
      <p className="deep-note">Start with AWS managed policies while you explore, then let <b>IAM Access Analyzer policy generation</b> build a policy from 90 days of CloudTrail activity. <b>Last accessed</b> information on each role shows which services it never touches. Remove those.</p>
    </div>
  )
}

const COND = {
  'aws:SourceVpce': { use: 'Only allow access to a bucket through your VPC endpoint.', json: '"Condition": { "StringEquals":\n  { "aws:SourceVpce": "vpce-0a1b2c3d" } }', note: 'Put it in a Deny with StringNotEquals to make it a hard rule.' },
  'aws:PrincipalOrgID': { use: 'Let every account in your organization in, and nobody else, without listing account IDs.', json: '"Condition": { "StringEquals":\n  { "aws:PrincipalOrgID": "o-a1b2c3" } }', note: 'Common in bucket policies and RCPs.' },
  'aws:SourceIp': { use: 'Limit calls to an office or NAT IP range.', json: '"Condition": { "IpAddress":\n  { "aws:SourceIp": "203.0.113.0/24" } }', note: 'Doesn\'t match calls through a VPC endpoint (those have a private source). Use aws:SourceVpce there.' },
  'aws:SecureTransport': { use: 'Refuse plain HTTP.', json: '"Effect": "Deny",\n"Condition": { "Bool":\n  { "aws:SecureTransport": "false" } }', note: 'A standard bucket policy guard.' },
  'aws:MultiFactorAuthPresent': { use: 'Require MFA for dangerous actions by humans.', json: '"Condition": { "Bool":\n  { "aws:MultiFactorAuthPresent": "true" } }', note: 'Role sessions created with MFA carry it. Plain access keys never do.' },
  'sts:ExternalId': { use: 'Protect a role a third party assumes (the confused-deputy problem).', json: '"Condition": { "StringEquals":\n  { "sts:ExternalId": "x7f3-unique-per-customer" } }', note: 'Goes in the role\'s trust policy.' },
}

function Conditions() {
  const [k, setK] = useState('aws:SourceVpce')
  const c = COND[k]
  return (
    <div className="deep-card">
      <div className="deep-head"><h4>Condition keys you will actually use</h4></div>
      <div className="iamm-cond-keys">
        {Object.keys(COND).map((x) => <button key={x} className={k === x ? 'on' : ''} onClick={() => setK(x)}>{x}</button>)}
      </div>
      <p className="deep-note"><b>Use it to:</b> {c.use}</p>
      <pre className="iamm-pre">{c.json}</pre>
      <p className="deep-note">{c.note}</p>
    </div>
  )
}

function Analyzer() {
  const rows = [
    ['External access', 'Which buckets, keys, roles and queues can be reached from outside your account or organization.', 'A bucket policy with "Principal": "*" shows up within minutes.'],
    ['Unused access', 'Roles, keys, passwords and permissions nobody has used in N days.', 'Delete them. Unused access is pure risk.'],
    ['Policy validation', 'Checks a policy for errors and risky patterns as you write it.', 'Runs in the console editor and in CI via the API.'],
    ['Custom policy checks', 'Fails a pull request if a policy grants new access or a listed action.', 'e.g. block any change that allows iam:PassRole on "*".'],
  ]
  return (
    <div className="deep-card">
      <h4>IAM Access Analyzer</h4>
      <table className="tbl"><tbody>{rows.map(([a, b, c]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td><td className="muted">{c}</td></tr>)}</tbody></table>
    </div>
  )
}

function Abac() {
  const [pt, setPt] = useState('payments')
  const [rt, setRt] = useState('payments')
  const ok = pt === rt
  return (
    <div className="deep-card">
      <h4>Tag-based access (ABAC)</h4>
      <p className="deep-note">One policy for every team. Access depends on whether the caller's tag matches the resource's tag.</p>
      <pre className="iamm-pre">{'{ "Effect": "Allow", "Action": ["ec2:StartInstances", "ec2:StopInstances"],\n  "Resource": "*",\n  "Condition": { "StringEquals":\n    { "aws:ResourceTag/team": "${aws:PrincipalTag/team}" } } }'}</pre>
      <div className="dp-knobs">
        <label><span>role tag team =</span><Seg options={['payments', 'search']} value={pt} onChange={setPt} label="principal tag" /></label>
        <label><span>instance tag team =</span><Seg options={['payments', 'search']} value={rt} onChange={setRt} label="resource tag" /></label>
      </div>
      <p className={`dp-verdict ${ok ? 'good' : 'bad'}`}>{ok ? `Allowed. ${pt} = ${rt}.` : `Implicit deny. The role is tagged ${pt}, the instance ${rt}.`} A new team just needs tags, not a new policy.</p>
    </div>
  )
}

const LIFE = [
  ['IAM user access key (AKIA…)', 'Never expires', 'Rotate or, better, replace with a role.'],
  ['AssumeRole session', '1 h default · 15 min to MaxSessionDuration (≤ 12 h)', 'Set MaxSessionDuration on the role.'],
  ['Role chaining (role → role)', 'Max 1 h, whatever you ask for', 'Long jobs: assume once from a non-role source, or refresh.'],
  ['Identity Center permission set', '1 h default, up to 12 h', 'The CLI refreshes via aws sso login.'],
  ['EC2 instance profile / ECS task role', 'Hours, rotated automatically', 'The SDK refreshes before expiry. Nothing to do.'],
  ['GetSessionToken (user + MFA)', '12 h default, up to 36 h', 'For scripts that need MFA-backed keys.'],
]

const TABS = [
  { id: 'least', t: 'Least privilege', q: 'How narrow is narrow?', el: <LeastPriv /> },
  { id: 'cond', t: 'Conditions', q: 'Allow, but only if…', el: <Conditions /> },
  { id: 'analyzer', t: 'Access Analyzer', q: 'What is exposed or unused?', el: <Analyzer /> },
  { id: 'abac', t: 'ABAC tags', q: 'One policy for every team', el: <Abac /> },
  { id: 'life', t: 'Credential lifetime', q: 'How long does a key live?', el: (
    <div className="deep-card"><h4>How long credentials live</h4>
      <table className="tbl"><thead><tr><th>Credential</th><th>Lifetime</th><th>Note</th></tr></thead>
        <tbody>{LIFE.map(([a, b, c]) => <tr key={a}><td>{a}</td><td><code>{b}</code></td><td className="muted">{c}</td></tr>)}</tbody></table>
    </div>) },
]

/* ------------------------------------------------------------------ */
/* Chapter 7 & 8                                                       */
/* ------------------------------------------------------------------ */

const DEBUG = [
  { s: 'is not authorized to perform: sts:AssumeRole on resource: arn:aws:iam::222…:role/Auditor', c: 'The target role\'s trust policy doesn\'t name you, a condition failed (ExternalId, MFA, PrincipalOrgID), or, cross-account, your own policy lacks sts:AssumeRole on that ARN.', f: 'Compare the trust policy Principal with your exact ARN (aws sts get-caller-identity). Then check your own identity policy.', who: ['trust', 'sts', 'xrole'] },
  { s: 'not authorized to perform: s3:GetObject … because no identity-based policy allows the s3:GetObject action', c: 'Nothing grants it. Often the Resource is the bucket ARN (arn:aws:s3:::invoices) when it should be the objects (arn:aws:s3:::invoices/*).', f: 'Add the action on the right ARN. Object actions need /*, ListBucket needs the bucket ARN.', who: ['idpol', 'role'] },
  { s: '… with an explicit deny in a service control policy', c: 'An SCP in AWS Organizations blocks it, for example a region lock or a ban on certain services.', f: 'You can\'t fix this inside the account. Ask whoever owns the organization\'s SCPs, or use an allowed region/service.', who: ['scp'] },
  { s: '… with an explicit deny in a resource-based policy', c: 'The bucket (or key, or queue) policy has a Deny that matches: commonly aws:SourceVpce, aws:SecureTransport or aws:PrincipalOrgID.', f: 'Read the Deny\'s Condition and make the request match it, e.g. call through the VPC endpoint.', who: ['respol', 's3'] },
  { s: 'AccessDenied reading an S3 object, though every IAM policy allows it', c: 'The object is SSE-KMS encrypted and kms:Decrypt isn\'t allowed, or the key policy doesn\'t enable IAM policies for your account.', f: 'Allow kms:Decrypt on the key in your policy, and check the key policy (cross-account needs both).', who: ['kms', 's3'] },
  { s: 'ExpiredToken: The security token included in the request is expired', c: 'Temporary credentials passed their Expiration. Common with role chaining (capped at 1 h) or credentials copied into env vars.', f: 'Let the SDK refresh credentials from a provider instead of pasting them. Avoid chaining for long jobs, or raise MaxSessionDuration.', who: ['creds', 'sts'] },
  { s: 'Works in our account, AccessDenied from the partner account', c: 'Cross-account needs a yes from both sides. The bucket policy alone is not enough if the partner\'s own IAM doesn\'t allow it, and vice versa.', f: 'Bucket policy in your account naming their role, plus an identity policy in their account allowing the action on your ARN.', who: ['respol', 'idpol', 'kms'] },
]

const QUIZ = [
  { q: 'An SCP allows s3:*, but the role has no IAM policies and the bucket has no policy. Can the role read S3?', o: ['Yes, the SCP allows it', 'No. SCPs only cap, they never grant', 'Only in the management account'], a: 1, why: 'SCPs set the maximum. Something else, an identity or resource policy, still has to grant the action.', ch: 'shape' },
  { q: 'The role\'s policy allows s3:GetObject. The bucket policy denies any request not coming through vpce-0a1b. You call from your laptop. Result?', o: ['Allowed, the identity policy wins', 'Explicit deny', 'Implicit deny'], a: 1, why: 'The Deny matches (wrong source), and an explicit Deny beats every Allow.', ch: 'play' },
  { q: 'Same account. The bucket policy allows your role. Your role has no identity policies and no boundary. Result?', o: ['Allowed', 'Implicit deny: no identity Allow', 'Explicit deny'], a: 0, why: 'Within one account, an Allow in either the identity policy or the resource policy is enough.', ch: 'play' },
  { q: 'A role in account A needs objects from a bucket in account B. What is required?', o: ['A bucket policy in B naming the role', 'An identity policy in A allowing it', 'Both'], a: 2, why: 'Cross-account access needs both accounts to say yes. (Or assume a role in B instead.)', ch: 'links' },
  { q: 'A script assumes role X, then from that session assumes role Y with DurationSeconds 14400. Y\'s MaxSessionDuration is 12 h. What happens?', o: ['It gets 4 hours', 'The call fails: role chaining is limited to 1 hour', 'It gets 12 hours'], a: 1, why: 'Role chaining caps sessions at 1 hour. Asking for more than 3600 seconds fails.', ch: 'deep' },
]

const CHAIN = [
          { t: 'Principal', c: WHY[0].c, why: '1', join: 'assumes a' },
          { t: 'Role', c: WHY[1].c, why: '2', join: 'if its' },
          { t: 'Trust policy', c: WHY[2].c, why: '3', join: 'agrees, and gets' },
          { t: 'Temporary credentials', c: WHY[3].c, why: '4', join: 'checked against' },
          { t: 'Identity policy', c: WHY[4].c, why: '5', join: 'and' },
          { t: 'Resource policy', c: WHY[5].c, why: '6' },
        ]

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
        <p>A <b>principal</b> assumes a <b>role</b> if the role's <b>trust policy</b> allows it, and gets <b>temporary credentials</b>. Each request signed with them is allowed only if an <b>identity</b> or <b>resource policy</b> says yes and nothing says no.</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Office" /></Chapter>
      <Chapter id="shape"><Layers /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="role" /></Chapter>
      <Chapter id="assume"><Stepper lanes={LANES} steps={STEPS} statuses={STATUSES} statusNote="caller state" /></Chapter>
      <Chapter id="play">
        <Playground />
        <p className="iamm-foot">Simplified to one request and one principal type (a role session). Real gotchas it leaves out: KMS key policies must enable IAM, and a bucket policy that names the session ARN itself isn't limited by the boundary. <button onClick={() => focusMap('kms')}>See KMS in the map →</button></p>
      </Chapter>
      <Chapter id="deep"><Tabs tabs={TABS} label="IAM production settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
