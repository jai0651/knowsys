'use client'

import { Chapter, Debug, Module, Quiz, Tabs, WhyGrid, flash } from '../kit'
import '../aws.css'
import './routes.css'
import META from '../../../../content/aws/route-tables.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import { COLS, E, INFO, LANES, N, STEPS, TOURS } from './data'
import { Associations, NatPerAz, RouteLab, Transit } from './Lab'


const WHY = [
  { n: '1', node: 'vpc', t: 'VPC CIDR', c: '#38bdf8', is: 'The private address range of your network, e.g. 10.0.0.0/16.', why: 'Every resource needs an address, and peered networks must not overlap. Pick it carefully; it is hard to change.', like: 'The street map of a town' },
  { n: '2', node: 'subpub', t: 'Subnet', c: '#22c55e', is: 'A slice of the VPC range in one Availability Zone, e.g. 10.0.1.0/24.', why: 'You need to place things in specific AZs and give groups of them different routes.', like: 'One neighbourhood' },
  { n: '3', node: 'rtbapp', t: 'Route table', c: '#f59e0b', is: 'A list of "destination → target" rules, attached to one or more subnets.', why: 'The VPC router needs to know, for every packet, where to send it next.', like: 'Road signs at the exit' },
  { n: '4', node: 'local', t: 'Local route', c: '#94a3b8', is: 'The route 10.0.0.0/16 → local, in every table, that you can\'t delete.', why: 'Subnets in one VPC must always be able to reach each other. Firewalls decide if they may.', like: 'Local streets are always open' },
  { n: '5', node: 'igw', t: 'Internet gateway', c: '#0ea5e9', is: 'The VPC\'s door to the internet. Translates private IPs to their public IPs.', why: 'Private addresses mean nothing on the internet. Something has to swap them and carry the traffic.', like: 'The town gate' },
  { n: '6', node: 'nat', t: 'NAT gateway', c: '#facc15', is: 'Sits in a public subnet and lets private instances start connections out.', why: 'Private servers still need updates and APIs, without being reachable from outside.', like: 'A mail room: letters out, no visitors in' },
]

const DEEP_TABS = [
  { id: 'nat', t: 'NAT per AZ', q: 'What if an AZ fails?', el: <NatPerAz /> },
  { id: 'vpce', t: 'Endpoints', q: 'Reach AWS without NAT', el: (
    <div className="deep-card">
      <h4>Gateway endpoint vs interface endpoint</h4>
      <table className="tbl">
        <thead><tr><th /><th>Gateway endpoint</th><th>Interface endpoint (PrivateLink)</th></tr></thead>
        <tbody>
          <tr><td className="muted">Services</td><td>S3 and DynamoDB only</td><td>Most AWS services (ECR, Secrets Manager, STS, SQS…) and your own</td></tr>
          <tr><td className="muted">How traffic gets there</td><td>A <b>route</b>: prefix list → vpce-… in the tables you pick</td><td>An <b>ENI</b> with private IPs in your subnets. No route is added</td></tr>
          <tr><td className="muted">How clients find it</td><td>Same public DNS name; the route catches it</td><td>Private DNS: the service name resolves to the ENI IPs</td></tr>
          <tr><td className="muted">Security</td><td>Endpoint policy</td><td>Endpoint policy + a security group on the ENI</td></tr>
          <tr><td className="muted">Cost</td><td>Free</td><td>Per hour per AZ + per GB</td></tr>
        </tbody>
      </table>
      <p className="deep-note">Private subnets that pull images from ECR need interface endpoints for ECR (api + dkr) <i>and</i> the S3 gateway endpoint, because image layers come from S3. Without them, that traffic goes through the NAT gateway.</p>
    </div>) },
  { id: 'tgw', t: 'Peering vs TGW', q: 'Connecting many VPCs', el: <Transit /> },
  { id: 'rules', t: 'Table rules', q: 'What the router actually does', el: (
    <div className="deep-card">
      <h4>Rules worth knowing by heart</h4>
      <table className="tbl">
        <tbody>
          <tr><td><code>longest prefix</code></td><td>The most specific matching route wins. Order in the table is irrelevant.</td></tr>
          <tr><td><code>same prefix</code></td><td>A static route beats one propagated from a virtual private gateway.</td></tr>
          <tr><td><code>local</code></td><td>Always present for each VPC CIDR, can't be deleted. More specific routes inside the VPC are allowed only to send traffic through an appliance (firewall, GWLB endpoint).</td></tr>
          <tr><td><code>one per subnet</code></td><td>A subnet has exactly one route table. A table can serve many subnets.</td></tr>
          <tr><td><code>main</code></td><td>Used by every subnet with no explicit association, including new ones. Keep it private.</td></tr>
          <tr><td><code>blackhole</code></td><td>If a route's target is deleted (NAT, peering, ENI), the route stays and drops traffic until you fix it.</td></tr>
          <tr><td><code>return path</code></td><td>Replies are routed too, by the tables on the other side. Routing is not "stateful".</td></tr>
          <tr><td><code>limits</code></td><td>50 routes per table by default (adjustable). A prefix list counts as its max entries.</td></tr>
        </tbody>
      </table>
    </div>) },
]

const DEBUG = [
  { s: 'Instance in a "public" subnet has no internet', c: 'The subnet\'s table has no 0.0.0.0/0 → igw route, or the instance has no public IP / Elastic IP, so the IGW has nothing to translate it to.', f: 'Check the subnet\'s associated table (not the main table by habit). Assign an Elastic IP or enable auto-assign public IP. Then check SG and NACL.', who: ['rtbpub', 'igw', 'subpub'] },
  { s: 'Private instances suddenly time out on the internet', c: 'The NAT gateway was deleted or replaced. The 0.0.0.0/0 route still points at the old nat-… and shows status "blackhole".', f: 'Point 0.0.0.0/0 at the new NAT gateway. Manage NAT and routes in the same IaC stack so they change together.', who: ['rtbapp', 'nat'] },
  { s: 'AZ-b loses internet when AZ-a has a problem', c: 'Both private tables point at one NAT gateway in AZ-a.', f: 'Create a NAT gateway in each AZ and give each AZ\'s private subnets their own table pointing at the local NAT.', who: ['nat', 'rtbapp'] },
  { s: 'NAT gateway bill is huge, mostly S3 or ECR traffic', c: 'No S3 gateway endpoint (and no ECR interface endpoints), so that traffic is processed by the NAT per GB.', f: 'Add the S3 gateway endpoint to the private route tables (free). Add ECR api/dkr interface endpoints if image pulls are heavy.', who: ['vpce', 'rtbapp', 's3'] },
  { s: 'Peered VPC: requests time out, or only work one way', c: 'Only one side has a route to pcx-…, or you expected traffic to pass through a third VPC (peering is not transitive).', f: 'Add the peer CIDR → pcx route in both VPCs\' tables, then allow it in security groups. Use a transit gateway for hub-and-spoke.', who: ['pcx', 'peer', 'rtbapp'] },
  { s: 'A new subnet is reachable from the internet (or can\'t reach anything)', c: 'It was never explicitly associated, so it uses the main table, which someone edited.', f: 'Explicitly associate every subnet. Keep the main table with only the local route.', who: ['rtbmain', 'vpc'] },
  { s: 'Can\'t create a peering connection: overlapping CIDR', c: 'Both VPCs use the same or overlapping ranges (often the default 10.0.0.0/16).', f: 'Plan non-overlapping CIDRs up front. If it is too late, use PrivateLink for specific services, or re-address one VPC.', who: ['vpc', 'peer'] },
]

const QUIZ = [
  { q: 'rtb-app-a has 0.0.0.0/0 → nat-0a1 and the S3 prefix list → vpce-0c3. An instance calls S3 at 52.219.60.10. Which route is used?', o: ['0.0.0.0/0 → nat-0a1, because it is listed last', 'The S3 prefix list → vpce-0c3, because it is more specific', 'Both, load balanced'], a: 1, why: 'Both match, but the prefix-list entry (a /22) is more specific than /0. Longest prefix wins, and order in the table never matters.', ch: 'lab' },
  { q: 'What makes a subnet public?', o: ['"Auto-assign public IPv4" is turned on', 'Its route table has 0.0.0.0/0 → an internet gateway', 'It was the first subnet created in the VPC'], a: 1, why: 'Public is purely a routing fact. Auto-assign only gives instances a public IP, which they need as well, but without the IGW route nothing gets out.', ch: 'assoc' },
  { q: 'You create a subnet and never associate it with a route table. What does it use?', o: ['Nothing: all traffic is dropped', 'The main route table', 'The table of the other subnet in the same AZ'], a: 1, why: 'Unassociated subnets implicitly use the main table. That is why the main table should only have the local route.', ch: 'assoc' },
  { q: 'VPC A peers with B, and B peers with C. Can A reach C through B?', o: ['Yes, if B has routes to both', 'No. Peering is not transitive; peer A with C directly or use a transit gateway', 'Only if B has a NAT gateway'], a: 1, why: 'A peering connection only carries traffic between its own two VPCs. B will never forward between them.', ch: 'deep' },
  { q: 'The NAT gateway was deleted. What happens to the 0.0.0.0/0 → nat-… route?', o: ['It switches to the internet gateway automatically', 'It stays, shows "blackhole", and drops matching traffic', 'It is removed and the main table takes over'], a: 1, why: 'Routes don\'t clean themselves up. A route to a deleted target becomes a blackhole, and because it still matches, traffic is dropped rather than falling back.', ch: 'debug' },
]

const CHAIN = WHY.map((w, i) => ({ t: w.t, c: w.c, why: w.n, join: ['sliced into a', 'which uses a', 'which always has a', 'and may point to an', 'or a'][i] }))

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
        <p>Your <b>VPC</b> is an address range cut into <b>subnets</b>. Each subnet uses one <b>route table</b>. The <b>local route</b> keeps the VPC connected, and the default route goes to an <b>internet gateway</b> (public) or a <b>NAT gateway</b> (private).</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Town" /></Chapter>
      <Chapter id="assoc"><Associations /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="rtbapp" /></Chapter>
      <Chapter id="walk"><Stepper lanes={LANES} steps={STEPS} /></Chapter>
      <Chapter id="lab"><RouteLab /></Chapter>
      <Chapter id="deep"><Tabs tabs={DEEP_TABS} label="Route table settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
