'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Chapter, Debug, Module, Quiz, Seg, Tabs, WhyGrid, flash } from '../kit'
import '../aws.css'
import './sg.css'
import META from '../../../../content/aws/security-groups-vs-nacls.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import Playground from './Playground'
import { COLS, E, INFO, N, TOURS } from './mapData'


const WHY = [
  { n: '1', node: 'vpc', t: 'VPC', c: '#38bdf8', is: 'Your private network, e.g. 10.0.0.0/16. It ships with a default NACL and a default security group.', why: 'Nothing gets in or out unless you add a door (an internet gateway) and allow it.', like: 'The office building' },
  { n: '2', node: 'subPub', t: 'Subnet', c: '#22c55e', is: 'A slice of the VPC in one AZ, e.g. 10.0.1.0/24. It is associated with exactly one NACL.', why: 'You want tiers (public, app, data) with different rules and routes.', like: 'One floor' },
  { n: '3', node: 'naclPub', t: 'Network ACL', c: '#facc15', is: 'A stateless firewall at the subnet edge. Numbered allow and deny rules, checked lowest first. The first match wins.', why: 'A coarse guard for a whole subnet, and the only place in the VPC where you can write a deny.', like: 'Security desk at the floor entrance, checks everyone both ways' },
  { n: '4', node: 'eniApp', t: 'ENI', c: '#7dd3fc', is: 'A virtual network card with a private IP. Instances, ECS tasks, ALBs, RDS and Lambda in a VPC all have one.', why: 'Security groups attach to ENIs. That is what "attached to an instance" really means.', like: 'An office door' },
  { n: '5', node: 'sgApp', t: 'Security group', c: '#f87171', is: 'A stateful firewall on an ENI. Allow rules only. Rules can name another security group as the source.', why: 'Per-resource control that follows the resource, whatever its IP.', like: 'The guest list on that door. Once you are in, you can walk back out' },
  { n: '6', node: 'flow', t: 'Flow logs', c: '#94a3b8', is: 'Records of traffic on a VPC, subnet or ENI, each marked ACCEPT or REJECT.', why: 'Dropped packets make no noise. This is how you find out something was blocked.', like: 'The visitor log' },
]

/* ------------------------------------------------------------------ */
/* Chapter 2: where each check happens                                 */
/* ------------------------------------------------------------------ */

const PATHS = {
  in: { l: 'Internet → ALB', steps: [['nacl-pub', 'nacl-public inbound: allow 443 from 0.0.0.0/0'], ['sg-alb', 'alb-sg inbound: allow 443 from 0.0.0.0/0'], ['nacl-pub', 'reply: nacl-public outbound must allow 1024-65535 to 0.0.0.0/0']], note: 'Two firewalls on the way in. The reply skips the SG (tracked) but crosses the NACL again.' },
  app: { l: 'ALB → app', steps: [['sg-alb', 'alb-sg outbound: all allowed (default)'], ['nacl-pub', 'nacl-public outbound: allow 8080 to 10.0.11.0/24'], ['nacl-app', 'nacl-app inbound: allow 8080 from 10.0.1.0/24'], ['sg-app1', 'app-sg inbound: allow 8080 from sg-0alb']], note: 'Crossing between subnets means two NACLs: out of one, into the other. Plus the SG on each end.' },
  same: { l: 'app-1 → app-2 (same subnet)', steps: [['sg-app1', 'app-sg outbound on app-1: all allowed'], ['sg-app2', 'app-sg inbound on app-2: needs a rule, e.g. from sg-0app itself']], note: 'No subnet edge is crossed, so nacl-app never sees this traffic. Only the security groups decide.' },
  db: { l: 'app → database', steps: [['sg-app1', 'app-sg outbound: all allowed'], ['nacl-app', 'nacl-app outbound: allow 5432 to 10.0.21.0/24'], ['nacl-db', 'nacl-db inbound: allow 5432 from 10.0.11.0/24'], ['sg-db', 'db-sg inbound: allow 5432 from sg-0app']], note: 'Four checks. If any NACL lacks the ephemeral-port rule for the reply, the query hangs.' },
}

function Gate({ order, children, kind }) {
  return (
    <div className={`sg-gate ${kind} ${order.length ? 'on' : ''}`}>
      {children}
      {order.length > 0 && <span className="sg-badge">{order.join(' · ')}</span>}
    </div>
  )
}

function Layers() {
  const [path, setPath] = useState('in')
  const p = PATHS[path]
  const order = (id) => p.steps.map((s, i) => (s[0] === id ? i + 1 : null)).filter(Boolean)
  return (
    <div className="sg-layers">
      <div className="sg-layers-bar">
        <span>Show the path</span>
        <Seg options={Object.entries(PATHS).map(([v, x]) => ({ v, l: x.l }))} value={path} onChange={setPath} label="Path" />
      </div>
      <div className="sg-layers-grid">
        <div className="sg-vpc">
          <span className="sg-tag">VPC 10.0.0.0/16</span>
          <div className={`sg-inet ${path === 'in' ? 'on' : ''}`}>Internet → IGW</div>
          <div className="sg-subnets">
            <div className="sg-subnet">
              <Gate order={order('nacl-pub')} kind="nacl">NACL nacl-public</Gate>
              <span className="sg-sname">public-a · 10.0.1.0/24</span>
              <div className="sg-enis">
                <Gate order={order('sg-alb')} kind="sg"><span className="sg-eni">ALB<small>10.0.1.25</small></span><em>alb-sg</em></Gate>
              </div>
            </div>
            <div className="sg-subnet">
              <Gate order={order('nacl-app')} kind="nacl">NACL nacl-app</Gate>
              <span className="sg-sname">private-app-a · 10.0.11.0/24</span>
              <div className="sg-enis">
                <Gate order={order('sg-app1')} kind="sg"><span className="sg-eni">app-1<small>10.0.11.23</small></span><em>app-sg</em></Gate>
                <Gate order={order('sg-app2')} kind="sg"><span className="sg-eni">app-2<small>10.0.11.48</small></span><em>app-sg</em></Gate>
              </div>
            </div>
            <div className="sg-subnet">
              <Gate order={order('nacl-db')} kind="nacl">NACL nacl-db</Gate>
              <span className="sg-sname">private-db-a · 10.0.21.0/24</span>
              <div className="sg-enis">
                <Gate order={order('sg-db')} kind="sg"><span className="sg-eni">RDS<small>10.0.21.40</small></span><em>db-sg</em></Gate>
              </div>
            </div>
          </div>
        </div>
        <motion.ol key={path} className="sg-checks" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
          {p.steps.map(([id, t], i) => <li key={i} className={id.startsWith('nacl') ? 'nacl' : 'sg'}><span>{i + 1}</span>{t}</li>)}
          <p>{p.note}</p>
        </motion.ol>
      </div>

      <table className="tbl sg-cmp">
        <thead><tr><th /><th>Security group</th><th>Network ACL</th></tr></thead>
        <tbody>
          {[
            ['Attached to', 'ENIs (instances, tasks, ALB, RDS…)', 'Subnets. Exactly one per subnet'],
            ['State', 'Stateful: replies are allowed automatically', 'Stateless: replies need their own rule'],
            ['Rules', 'Allow only', 'Allow and deny'],
            ['Evaluation', 'All rules together. Any allow wins', 'Lowest number first. First match wins'],
            ['Sources', 'CIDRs, prefix lists, or other security groups', 'CIDRs only'],
            ['Default when new', 'No inbound, all outbound', 'Custom: deny all. Default NACL: allow all'],
          ].map(([k, a, b]) => <tr key={k}><td className="muted">{k}</td><td>{a}</td><td>{b}</td></tr>)}
        </tbody>
      </table>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 4: request and reply                                        */
/* ------------------------------------------------------------------ */

const LANES = [
  { id: 'cli', name: 'Client', sub: '203.0.113.7', c: '#cbd5e1' },
  { id: 'igw', name: 'Internet gateway', sub: 'no rules', c: '#0ea5e9' },
  { id: 'np', name: 'nacl-public', sub: 'public-a edge', c: '#facc15' },
  { id: 'alb', name: 'alb-sg · ALB', sub: '10.0.1.25', c: '#f87171' },
  { id: 'na', name: 'nacl-app', sub: 'private-app-a edge', c: '#facc15' },
  { id: 'app', name: 'app-sg · app', sub: '10.0.11.23', c: '#f87171' },
]

const STEPS = [
  { from: 'cli', to: 'igw', label: 'SYN to :443', status: 0, title: 'The request leaves the user', body: 'The browser connects to the ALB\'s public IP. The OS picks a random source port, 51544. The IGW maps the public IP to the ALB\'s private IP. It has no rules of its own.', code: '203.0.113.7:51544 → 10.0.1.25:443  TCP' },
  { from: 'igw', to: 'np', label: 'nacl-public inbound', status: 0, title: 'NACL: entering public-a', body: 'The packet crosses into subnet public-a. nacl-public checks its inbound rules, lowest number first, and stops at the first match.', code: 'rule 100  allow  TCP 443  from 0.0.0.0/0   ← match\nrule *    deny   all' },
  { from: 'np', to: 'alb', label: 'alb-sg inbound', status: 0, title: 'SG: reaching the ALB', body: 'alb-sg is attached to the ALB\'s ENI. All its rules are considered together. One allows 443 from anywhere. The SG now tracks this connection.', code: 'inbound  TCP 443  from 0.0.0.0/0  ✓\nconntrack: 203.0.113.7:51544 ↔ 10.0.1.25:443' },
  { from: 'alb', to: 'np', label: 'new conn to app :8080', status: 0, title: 'ALB opens a second connection', body: 'The ALB ends the client\'s connection and opens a new one to an app target, from its own ephemeral port. alb-sg allows all outbound. Leaving public-a, nacl-public checks its outbound rules.', code: '10.0.1.25:40312 → 10.0.11.23:8080\nnacl-public outbound rule 110  allow TCP 8080 to 10.0.11.0/24 ✓' },
  { from: 'np', to: 'na', label: 'nacl-app inbound', status: 0, title: 'NACL: entering private-app-a', body: 'A different subnet means a different NACL. nacl-app must allow 8080 from the public subnet\'s range.', code: 'rule 100  allow  TCP 8080  from 10.0.1.0/24  ← match' },
  { from: 'na', to: 'app', label: 'app-sg inbound', status: 0, title: 'SG: reaching the app', body: 'app-sg allows 8080 from sg-0alb. The packet came from an ENI that carries alb-sg, so it is allowed. No IP address is involved in that check.', code: 'inbound  TCP 8080  from sg-0alb  ✓  (source ENI eni-0a1 has sg-0alb)' },
  { from: 'app', to: 'na', label: 'reply out: app-sg tracked', status: 1, title: 'The app replies. The SG lets it out', body: 'The reply goes to the ALB\'s ephemeral port 40312. app-sg remembers the connection, so the reply is allowed without looking at outbound rules at all.', code: '10.0.11.23:8080 → 10.0.1.25:40312\nconntrack hit → allowed' },
  { from: 'na', to: 'na', label: 'nacl-app outbound', status: 1, title: 'NACL: leaving private-app-a', body: 'NACLs remember nothing. To nacl-app this is just a packet to port 40312. It needs an outbound rule for the ephemeral range.', code: 'rule 100  allow  TCP 1024-65535  to 10.0.1.0/24  ← match' },
  { from: 'na', to: 'np', label: 'nacl-public inbound', status: 1, title: 'NACL: back into public-a', body: 'Same again on the other side. nacl-public needs an inbound rule for the ephemeral range from the app subnet.', code: 'rule 120  allow  TCP 1024-65535  from 10.0.11.0/24  ← match' },
  { from: 'alb', to: 'np', label: 'reply to client :51544', status: 1, title: 'The ALB answers the user', body: 'alb-sg tracked the client\'s connection, so the reply is allowed. Leaving public-a, nacl-public needs an outbound rule to the client\'s ephemeral port.', code: '10.0.1.25:443 → 203.0.113.7:51544\nrule 130  allow  TCP 1024-65535  to 0.0.0.0/0  ← match' },
  { from: 'np', to: 'cli', label: 'delivered via IGW', status: 1, title: 'Round trip complete', body: 'Count the checks: 2 security groups saw the request, 0 checked a reply against rules. The NACLs checked 6 times, and 3 of those were replies. Remove any one of those rules and the user sees a timeout.', code: 'SG checks:   3 (request)  + 0 (reply)\nNACL checks: 3 (request)  + 3 (reply)' },
]

/* ------------------------------------------------------------------ */
/* Chapter 6: production settings                                      */
/* ------------------------------------------------------------------ */

function Refs() {
  const [mode, setMode] = useState('sg')
  const ips = ['10.0.11.23', '10.0.11.48', '10.0.12.17']
  const later = ['10.0.11.23', '10.0.12.91', '10.0.11.70', '10.0.12.17']
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Reference security groups, not IPs</h4>
        <Seg options={[{ v: 'ip', l: 'source: IP ranges' }, { v: 'sg', l: 'source: sg-0app' }]} value={mode} onChange={setMode} label="Rule source" />
      </div>
      <div className="sg-refs">
        <div>
          <span className="sg-refs-t">db-sg inbound 5432</span>
          <code className="deep-code">{mode === 'ip' ? ips.map((ip) => `from ${ip}/32`).join('\n') : 'from sg-0app'}</code>
        </div>
        <div>
          <span className="sg-refs-t">After the ASG replaces two instances</span>
          <div className="sg-refs-list">
            {later.map((ip) => {
              const ok = mode === 'sg' || ips.includes(ip)
              return <span key={ip} className={ok ? 'ok' : 'bad'}>{ip} {ok ? '✓ can connect' : '✗ timeout'}</span>
            })}
          </div>
        </div>
      </div>
      <p className="deep-note">A rule with an SG as its source allows any ENI that carries that SG, whatever its IP. It also works across peered VPCs in the same Region. A rule whose source is its <b>own</b> SG lets members talk to each other, which is how the default SG works.</p>
    </div>
  )
}

const TABS = [
  { id: 'refs', t: 'SG references', q: 'Why not IPs?', el: <Refs /> },
  { id: 'eph', t: 'Ephemeral ports', q: 'Which range for replies?', el: (
    <div className="deep-card"><h4>Who uses which reply port</h4>
      <table className="tbl"><thead><tr><th>Client</th><th>Source ports it picks</th></tr></thead>
        <tbody>{[['Linux kernels', '32768-60999'], ['Windows Server 2008 and later', '49152-65535'], ['NAT gateway', '1024-65535'], ['Elastic Load Balancing', '1024-65535'], ['AWS Lambda', '1024-65535']].map(([a, b]) => <tr key={a}><td>{a}</td><td><code>{b}</code></td></tr>)}</tbody></table>
      <p className="deep-note">Your NACL can't know which client is on the other end, so allow <code>1024-65535</code> for replies. Security groups never need this: they are stateful.</p>
    </div>) },
  { id: 'defaults', t: 'Defaults', q: 'What you get for free', el: (
    <div className="deep-card"><h4>What exists before you write a rule</h4>
      <table className="tbl"><tbody>{[
        ['Default security group', 'Inbound from members of the same SG only. All outbound. Can\'t be deleted.'],
        ['New security group', 'No inbound rules. All outbound allowed.'],
        ['Default NACL', 'Allows all inbound and outbound. New subnets use it until you change the association.'],
        ['New custom NACL', 'Denies everything in both directions until you add rules.'],
        ['Every NACL', 'Ends with rule * deny all. You can\'t remove it.'],
      ].map(([a, b]) => <tr key={a}><td className="muted">{a}</td><td>{b}</td></tr>)}</tbody></table>
    </div>) },
  { id: 'limits', t: 'Quotas & timing', q: 'Limits and rule changes', el: (
    <div className="deep-card"><h4>Quotas and what happens when you edit</h4>
      <table className="tbl"><tbody>{[
        ['Rules per security group', '60 inbound + 60 outbound (default quota, adjustable)'],
        ['Security groups per ENI', '5 by default, can be raised to 16'],
        ['Rules per NACL', '20 per direction by default, up to 40'],
        ['Editing an SG', 'Applies right away. Connections that are already tracked are not cut when you remove the rule that allowed them.'],
        ['Editing a NACL', 'Applies to the next packets. Stateless, so existing connections are affected too.'],
      ].map(([a, b]) => <tr key={a}><td className="muted">{a}</td><td>{b}</td></tr>)}</tbody></table>
      <p className="deep-note">Want to block one bad IP range? Security groups can't deny. Use a NACL deny rule with a <b>lower number</b> than your allows, or AWS WAF on the ALB.</p>
    </div>) },
  { id: 'see', t: 'Seeing decisions', q: 'Which one blocked it?', el: (
    <div className="deep-card"><h4>Reading flow logs and using Reachability Analyzer</h4>
      <code className="deep-code sg-pre">{'2 123456789012 eni-0b2 203.0.113.7 10.0.11.23 51544 8080 6 4 240 … ACCEPT OK\n2 123456789012 eni-0b2 10.0.11.23 203.0.113.7 8080 51544 6 4 520 … REJECT OK'}</code>
      <table className="tbl"><tbody>{[
        ['Inbound REJECT', 'Either the NACL or the SG refused the request.'],
        ['Inbound ACCEPT, outbound REJECT', 'Must be a NACL. An SG never rejects the reply to a connection it accepted.'],
        ['Nothing logged at all', 'The packet never reached this ENI: check routes, the other side\'s SG, or the subnet you are watching.'],
      ].map(([a, b]) => <tr key={a}><td className="muted">{a}</td><td>{b}</td></tr>)}</tbody></table>
      <p className="deep-note"><b>Reachability Analyzer</b> checks a path between two resources without sending traffic, and names the component that blocks it: a route table, NACL rule or security group.</p>
    </div>) },
]

/* ------------------------------------------------------------------ */
/* Chapters 7-8                                                        */
/* ------------------------------------------------------------------ */

const DEBUG = [
  { s: 'Connection times out (not "connection refused")', c: 'A firewall dropped the packet. SGs and NACLs drop silently. "Refused" would mean the packet arrived and nothing was listening.', f: 'Turn on flow logs for the ENI and look for REJECT. Run Reachability Analyzer from source to destination.', who: ['flow', 'sgApp', 'naclApp'] },
  { s: 'The server logs the request, but the client never gets the reply', c: 'The request got in, so inbound rules are fine. The reply is blocked by a NACL with no outbound rule for the ephemeral range.', f: 'Add a NACL outbound rule: allow TCP 1024-65535 to the client range. Check the NACL on the other end too.', who: ['naclPub', 'naclApp'] },
  { s: 'Trying to block an IP with a security group', c: 'Security groups have no deny rules. Removing an allow only works if no other rule allows that IP.', f: 'Add a NACL deny rule numbered lower than your allow rules, or use AWS WAF on the ALB.', who: ['sgAlb', 'naclPub'] },
  { s: 'Added a NACL deny, but the IP still gets through', c: 'An allow rule with a lower number matched first. Evaluation stops at the first match.', f: 'Renumber the deny so it comes first, e.g. 90 before 100.', who: ['naclPub'] },
  { s: 'App can\'t reach the database after instances were replaced', c: 'db-sg allows old instance IPs. The new instances have new IPs.', f: 'Change db-sg to allow 5432 from sg-0app instead of IP addresses.', who: ['sgDb', 'sgApp'] },
  { s: 'Instances in a private subnet can\'t download packages (yum / apt hangs)', c: 'nacl-app allows 443 out but not ephemeral ports back in, or the subnet has no route to a NAT gateway.', f: 'Allow inbound TCP 1024-65535 from 0.0.0.0/0 on the NACL. Check the route table for 0.0.0.0/0 → NAT.', who: ['naclApp', 'subApp'] },
]

const QUIZ = [
  { q: 'web-sg has no outbound rules at all. It allows 443 inbound. The NACL allows everything. Does the client get its reply?', o: ['Yes. SGs are stateful, so replies are allowed', 'No. It needs outbound 1024-65535', 'Only for the first packet'], a: 0, why: 'The SG tracked the incoming connection, so the reply is allowed without consulting outbound rules. Outbound rules only matter for connections the server starts.', ch: 'play' },
  { q: 'NACL inbound: rule 100 allow all from 0.0.0.0/0, rule 200 deny all from 203.0.113.0/24. Is 203.0.113.7 blocked?', o: ['Yes, deny always wins', 'No, rule 100 matches first and evaluation stops', 'It depends on the security group'], a: 1, why: 'NACL rules are checked lowest number first and the first match decides. Renumber the deny to 90 to make it work. ("Deny wins" is how IAM works, not NACLs.)', ch: 'play' },
  { q: 'Two instances in the same subnet talk to each other. Which firewalls check it?', o: ['The NACL and both SGs', 'Only the security groups', 'Only the NACL'], a: 1, why: 'NACLs only see traffic that crosses the subnet edge. Inside one subnet, only the SGs on each ENI apply.', ch: 'layers' },
  { q: 'Flow logs show the request ACCEPTed inbound and the reply REJECTed outbound. What blocked it?', o: ['The security group\'s outbound rules', 'A NACL with no rule for the ephemeral ports', 'The internet gateway'], a: 1, why: 'An SG never rejects the reply to a connection it accepted. A stateless NACL can.', ch: 'deep' },
  { q: 'The cleanest way to let app instances reach the database while the ASG keeps replacing them?', o: ['List each instance IP in db-sg', 'Allow 5432 from sg-0app in db-sg', 'Only open 5432 in the NACL'], a: 1, why: 'An SG reference allows any ENI that carries app-sg, whatever its IP.', ch: 'links' },
]

const CHAIN = [
          { t: 'Subnet', c: '#22c55e', why: '2', join: 'guarded at its edge by a' },
          { t: 'Network ACL', c: '#facc15', why: '3', join: 'then each' },
          { t: 'ENI', c: '#7dd3fc', why: '4', join: 'checked by its' },
          { t: 'Security group', c: '#f87171', why: '5', join: 'decisions recorded in' },
          { t: 'Flow logs', c: '#94a3b8', why: '6' },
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
        <p>A packet entering a subnet is checked by that subnet's <b>NACL</b>: stateless, numbered rules, can deny. Then by the <b>security groups</b> on the target's <b>ENI</b>: stateful, allow-only. Replies skip the SG rules but must pass every NACL again.</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Office" /></Chapter>
      <Chapter id="layers"><Layers /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="naclPub" /></Chapter>
      <Chapter id="walk"><Stepper lanes={LANES} steps={STEPS} statuses={['REQUEST', 'REPLY']} statusNote="leg" /></Chapter>
      <Chapter id="play"><Playground /></Chapter>
      <Chapter id="deep"><Tabs tabs={TABS} label="SG and NACL settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
