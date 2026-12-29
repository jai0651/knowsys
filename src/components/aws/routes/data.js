// Route tables: resource map, guided tours and the "private instance calls the internet" walkthrough.

export const COLS = [
  { x: 115, t: 'Network & subnets' },
  { x: 405, t: 'Route tables' },
  { x: 695, t: 'Gateways (targets)' },
  { x: 985, t: 'Beyond the VPC' },
]

export const N = {
  vpc: { x: 115, y: 90, name: 'VPC', sub: 'vpc-0abc · 10.0.0.0/16', c: '#38bdf8' },
  subpub: { x: 115, y: 220, name: 'Public subnet', sub: 'public-a · 10.0.1.0/24', c: '#22c55e' },
  subapp: { x: 115, y: 360, name: 'Private subnet', sub: 'app-a · 10.0.11.0/24', c: '#3b82f6' },
  ec2: { x: 115, y: 500, name: 'EC2 instance (ENI)', sub: 'i-0a1 · 10.0.11.23', c: '#a5b4fc' },
  rtbpub: { x: 405, y: 110, name: 'Public route table', sub: 'rtb-pub', c: '#f59e0b' },
  local: { x: 405, y: 250, name: 'Local route', sub: '10.0.0.0/16 → local', c: '#94a3b8' },
  rtbapp: { x: 405, y: 390, name: 'Private route table', sub: 'rtb-app-a', c: '#f59e0b' },
  rtbmain: { x: 405, y: 520, name: 'Main route table', sub: 'rtb-main · default', c: '#fb923c' },
  igw: { x: 695, y: 90, name: 'Internet gateway', sub: 'igw-0f1', c: '#0ea5e9' },
  nat: { x: 695, y: 230, name: 'NAT gateway', sub: 'nat-0a1 · in public-a', c: '#facc15' },
  eip: { x: 695, y: 360, name: 'Elastic IP', sub: '198.51.100.7', c: '#fde047' },
  vpce: { x: 695, y: 490, name: 'S3 gateway endpoint', sub: 'vpce-0c3', c: '#4ade80' },
  internet: { x: 985, y: 90, name: 'Internet', sub: 'api 203.0.113.10', c: '#e2e8f0' },
  pcx: { x: 985, y: 260, name: 'Peering connection', sub: 'pcx-0d4', c: '#c084fc' },
  peer: { x: 985, y: 390, name: 'VPC B (peer)', sub: 'vpc-0b2 · 10.1.0.0/16', c: '#a855f7' },
  s3: { x: 985, y: 520, name: 'Amazon S3', sub: 'prefix list pl-78a54011', c: '#2dd4bf' },
}

export const E = [
  ['vpc', 'subpub', 'CidrBlock 10.0.1.0/24 (inside the VPC)'],
  ['vpc', 'subapp', 'CidrBlock 10.0.11.0/24'],
  ['vpc', 'rtbmain', 'main route table (created with the VPC)'],
  ['ec2', 'subapp', 'SubnetId (of its ENI)'],
  ['subpub', 'rtbpub', 'explicit association'],
  ['subapp', 'rtbapp', 'explicit association'],
  ['rtbpub', 'local', 'route 10.0.0.0/16 → local'],
  ['rtbapp', 'local', 'route 10.0.0.0/16 → local'],
  ['rtbmain', 'local', 'route 10.0.0.0/16 → local'],
  ['rtbpub', 'igw', 'route 0.0.0.0/0 → igw-0f1'],
  ['rtbapp', 'nat', 'route 0.0.0.0/0 → nat-0a1'],
  ['rtbapp', 'vpce', 'route pl-78a54011 → vpce-0c3'],
  ['rtbapp', 'pcx', 'route 10.1.0.0/16 → pcx-0d4'],
  ['nat', 'subpub', 'SubnetId: public-a'],
  ['nat', 'eip', 'AllocationId: eipalloc-07e'],
  ['igw', 'vpc', 'attachment: vpc-0abc'],
  ['igw', 'internet', 'maps private IP ↔ public IP'],
  ['vpce', 's3', 'ServiceName com.amazonaws.ap-south-1.s3'],
  ['pcx', 'peer', 'AccepterVpcInfo 10.1.0.0/16'],
]

export const INFO = {
  vpc: {
    who: 'You create it in one Region.',
    what: 'Your private network. Its CIDR block is the address space every subnet is carved from. Every VPC gets a main route table and an implicit router that reads route tables for every packet.',
    fields: [['CidrBlock', '10.0.0.0/16 (65,536 addresses)'], ['secondary CIDRs', 'up to 4 more by default'], ['main route table', 'rtb-main'], ['EnableDnsHostnames', 'true'], ['can\'t overlap', 'any VPC you want to peer with']],
  },
  subpub: {
    who: 'You create it in one AZ.',
    what: 'A subnet is "public" for one reason only: its route table sends 0.0.0.0/0 to an internet gateway. Instances in it still need a public IP or Elastic IP to be reachable.',
    fields: [['CidrBlock', '10.0.1.0/24 (251 usable, AWS keeps 5)'], ['AvailabilityZone', 'ap-south-1a'], ['route table', 'rtb-pub (explicit)'], ['MapPublicIpOnLaunch', 'true'], ['holds', 'ALB nodes, NAT gateway']],
  },
  subapp: {
    who: 'You create it in one AZ.',
    what: 'Private because its table has no route to an internet gateway. It reaches out through the NAT gateway. Nobody on the internet can start a connection into it.',
    fields: [['CidrBlock', '10.0.11.0/24'], ['AvailabilityZone', 'ap-south-1a'], ['route table', 'rtb-app-a (explicit)'], ['MapPublicIpOnLaunch', 'false']],
  },
  ec2: {
    who: 'Launched into a subnet.',
    what: 'Routing is decided by the subnet of the ENI the packet leaves from. The instance itself has no say: its OS sends everything to the VPC router at the subnet\'s .1 address.',
    fields: [['private IP', '10.0.11.23'], ['default gateway (OS)', '10.0.11.1, the VPC router'], ['public IP', 'none'], ['source/dest check', 'on (turn off only for NAT/firewall instances)']],
  },
  rtbpub: {
    who: 'You create it and associate public subnets with it.',
    what: 'A list of destination → target rules. Any packet from an associated subnet is matched against it. The 0.0.0.0/0 → igw route is what makes these subnets public.',
    fields: [['10.0.0.0/16', 'local'], ['0.0.0.0/0', 'igw-0f1'], ['associations', 'public-a, public-b'], ['route limit', '50 by default (adjustable)']],
  },
  rtbapp: {
    who: 'You create one per AZ for private subnets.',
    what: 'Same idea, different targets. Default traffic goes to the NAT gateway in the same AZ. More specific routes send S3 to the endpoint and VPC B to the peering connection.',
    fields: [['10.0.0.0/16', 'local'], ['10.1.0.0/16', 'pcx-0d4'], ['pl-78a54011 (S3)', 'vpce-0c3'], ['0.0.0.0/0', 'nat-0a1'], ['associations', 'app-a']],
  },
  rtbmain: {
    who: 'Created with the VPC.',
    what: 'Used by every subnet that has no explicit association. Keep it private (local route only), so a forgotten subnet is isolated rather than exposed.',
    fields: [['Main', 'true'], ['10.0.0.0/16', 'local'], ['implicit associations', 'data-a, data-b, any new subnet']],
  },
  local: {
    who: 'Added by AWS to every route table.',
    what: 'Covers the whole VPC CIDR, so every subnet can reach every other subnet. You can\'t delete it. Whether traffic is allowed is up to security groups and NACLs, not routing.',
    fields: [['destination', '10.0.0.0/16 (each VPC CIDR)'], ['target', 'local'], ['delete?', 'not possible'], ['more specific routes', 'allowed only to send subnet traffic through an appliance']],
  },
  igw: {
    who: 'You create it and attach it to one VPC.',
    what: 'The two-way door to the internet. It also does 1:1 address translation: a private IP with a public IP or EIP is mapped to that public address on the way out, and back on the way in.',
    fields: [['attached to', 'vpc-0abc (one VPC at a time)'], ['scaling', 'managed, no bandwidth limit to set'], ['cost', 'free (data transfer is billed)'], ['translates', 'private IP ↔ public IP / EIP']],
  },
  nat: {
    who: 'You create it in a public subnet.',
    what: 'Lets private instances start connections out. It replaces their source IP with its own private IP and remembers the connection so replies find their way back. It never accepts new inbound connections.',
    fields: [['SubnetId', 'public-a (must be public)'], ['ConnectivityType', 'public (private NAT has no EIP)'], ['private IP', '10.0.1.50'], ['Elastic IP', '198.51.100.7'], ['scope', 'one AZ: create one per AZ for resilience'], ['cost', 'per hour + per GB processed']],
  },
  eip: {
    who: 'You allocate it and give it to the NAT gateway.',
    what: 'A static public IPv4 address. The outside world sees all your private instances as this one address. Useful when a partner needs to allow-list you.',
    fields: [['PublicIp', '198.51.100.7'], ['AllocationId', 'eipalloc-07e'], ['associated with', 'NAT gateway ENI 10.0.1.50']],
  },
  vpce: {
    who: 'You create it and pick which route tables get it.',
    what: 'A gateway endpoint adds a route whose destination is a prefix list of S3\'s IP ranges. Because those ranges are more specific than 0.0.0.0/0, S3 traffic skips the NAT gateway. Only S3 and DynamoDB use this kind.',
    fields: [['VpcEndpointType', 'Gateway'], ['ServiceName', 'com.amazonaws.ap-south-1.s3'], ['RouteTableIds', 'rtb-app-a, rtb-app-b'], ['cost', 'free'], ['policy', 'can restrict buckets']],
  },
  internet: {
    who: 'Everyone else.',
    what: 'Sees only public addresses. It can reach instances that have a public IP in a public subnet, if security groups allow. It can never start a connection to a private IP.',
    fields: [['sees your NAT traffic as', '198.51.100.7'], ['can reach', 'ALB, instances with public IPs'], ['can\'t reach', 'anything private']],
  },
  pcx: {
    who: 'Requested by one VPC, accepted by the other.',
    what: 'A private link between exactly two VPCs. It does nothing until both sides add routes to it. It is not transitive: traffic can\'t pass through VPC B to reach a third VPC.',
    fields: [['Requester', 'vpc-0abc 10.0.0.0/16'], ['Accepter', 'vpc-0b2 10.1.0.0/16'], ['routes needed', 'both sides, pointing at pcx-0d4'], ['overlapping CIDRs', 'not allowed'], ['cross-Region', 'supported']],
  },
  peer: {
    who: 'Another team\'s (or account\'s) VPC.',
    what: 'To answer, its own route table needs 10.0.0.0/16 → pcx-0d4. Return traffic is routed too. Missing that route is the classic "works one way" bug.',
    fields: [['CidrBlock', '10.1.0.0/16'], ['needs route', '10.0.0.0/16 → pcx-0d4'], ['security groups', 'can reference peer SGs (same Region)']],
  },
  s3: {
    who: 'AWS-managed service.',
    what: 'Has public IP ranges. Without an endpoint, private instances reach it through the NAT gateway and you pay NAT per-GB processing. The prefix list pl-78a54011 is AWS\'s maintained list of its ranges in the Region.',
    fields: [['prefix list', 'pl-78a54011 (com.amazonaws.ap-south-1.s3)'], ['via gateway endpoint', 'free, stays on AWS network'], ['via NAT', 'works, billed per GB']],
  },
}

export const TOURS = [
  { id: 'out', t: 'A private instance reaches the internet', steps: [
    ['ec2', 'subapp', 'The instance lives in app-a. The subnet of its ENI decides which route table is used.'],
    ['subapp', 'rtbapp', 'app-a is explicitly associated with rtb-app-a.'],
    ['rtbapp', 'nat', 'The destination is a public IP. Only 0.0.0.0/0 matches, and it points to nat-0a1.'],
    ['nat', 'subpub', 'The NAT gateway sits in public-a. After it rewrites the source address, the packet is routed again, using public-a\'s table.'],
    ['subpub', 'rtbpub', 'public-a is associated with rtb-pub.'],
    ['rtbpub', 'igw', 'rtb-pub sends 0.0.0.0/0 to the internet gateway.'],
    ['igw', 'internet', 'The IGW swaps the NAT\'s private IP 10.0.1.50 for its Elastic IP 198.51.100.7 and sends it out.'],
  ] },
  { id: 's3', t: 'Private path to S3', steps: [
    ['ec2', 'subapp', 'Same instance, now calling S3.'],
    ['subapp', 'rtbapp', 'Same table: rtb-app-a.'],
    ['rtbapp', 'vpce', 'Two routes match: 0.0.0.0/0 and the S3 prefix list. The prefix list is more specific, so it wins.'],
    ['vpce', 's3', 'Traffic goes to S3 over the AWS network. No NAT, no NAT processing charge.'],
  ] },
  { id: 'peer', t: 'Talking to another VPC', steps: [
    ['subapp', 'rtbapp', 'A packet for 10.1.4.20 leaves app-a.'],
    ['rtbapp', 'pcx', '10.1.0.0/16 → pcx-0d4 is more specific than 0.0.0.0/0, so it wins.'],
    ['pcx', 'peer', 'It arrives in VPC B. The reply only comes back if VPC B\'s table has 10.0.0.0/16 → pcx-0d4.'],
  ] },
]

/* ------------------------------------------------------------------ */
/* Walkthrough: app instance → api.example.com via NAT and IGW          */
/* ------------------------------------------------------------------ */

export const LANES = [
  { id: 'ec2', name: 'App instance', sub: '10.0.11.23', c: '#a5b4fc' },
  { id: 'rtbapp', name: 'rtb-app-a', sub: 'private table', c: '#f59e0b' },
  { id: 'nat', name: 'NAT gateway', sub: '10.0.1.50', c: '#facc15' },
  { id: 'rtbpub', name: 'rtb-pub', sub: 'public table', c: '#f59e0b' },
  { id: 'igw', name: 'Internet gateway', sub: 'igw-0f1', c: '#0ea5e9' },
  { id: 'api', name: 'Internet API', sub: '203.0.113.10', c: '#e2e8f0' },
]

export const STEPS = [
  { from: 'ec2', to: 'rtbapp', label: 'dst 203.0.113.10: which route?', title: 'Look up the subnet\'s table',
    body: 'The packet leaves the instance for the VPC router. The router uses the table of the source subnet, app-a. It checks every route and keeps the longest one that matches.',
    code: 'src 10.0.11.23:51544 → dst 203.0.113.10:443\n10.0.0.0/16   local     ✗ no match\n0.0.0.0/0     nat-0a1   ✓ match (/0)  ← chosen' },
  { from: 'rtbapp', to: 'nat', label: 'forward to nat-0a1', title: 'Hand it to the NAT gateway',
    body: 'The target is the NAT gateway\'s network interface, 10.0.1.50, in the public subnet of the same AZ. The packet still carries the instance\'s private source IP.',
    code: 'next hop: nat-0a1 (eni 10.0.1.50, subnet public-a)' },
  { from: 'nat', to: 'nat', label: 'rewrite source → 10.0.1.50', title: 'Source NAT',
    body: 'The NAT gateway replaces the source with its own private IP and a new port. It records the mapping so it can send the reply back to the right instance.',
    code: 'before: 10.0.11.23:51544 → 203.0.113.10:443\nafter:  10.0.1.50:1024    → 203.0.113.10:443\nconnection table: 1024 ↔ 10.0.11.23:51544' },
  { from: 'nat', to: 'rtbpub', label: 'route again from public-a', title: 'Now the public table decides',
    body: 'The packet is routed again, this time as traffic from public-a. That subnet uses rtb-pub. The NAT gateway does not have its own route table.',
    code: '10.0.0.0/16   local     ✗\n0.0.0.0/0     igw-0f1   ✓ ← chosen' },
  { from: 'rtbpub', to: 'igw', label: 'forward to igw-0f1', title: 'To the internet gateway',
    body: 'If public-a\'s table had no route to an IGW, the NAT gateway would have nowhere to send this. That is why a public NAT gateway must sit in a public subnet.',
    code: 'next hop: igw-0f1' },
  { from: 'igw', to: 'api', label: 'src 198.51.100.7', title: 'Out to the internet',
    body: 'The IGW maps the NAT gateway\'s private IP to its Elastic IP. The API sees a request from 198.51.100.7. It never sees 10.0.11.23.',
    code: 'on the wire: 198.51.100.7:1024 → 203.0.113.10:443' },
  { from: 'api', to: 'igw', label: 'reply to 198.51.100.7', title: 'The reply comes back',
    body: 'The API answers the address it saw. The internet routes 198.51.100.7 to AWS, and AWS hands it to your IGW.',
    code: '203.0.113.10:443 → 198.51.100.7:1024' },
  { from: 'igw', to: 'nat', label: 'dst → 10.0.1.50 (local)', title: 'IGW maps it back',
    body: 'The IGW translates the Elastic IP back to 10.0.1.50. Inside the VPC, the local route delivers it to the NAT gateway. Return traffic is routed like any other traffic.',
    code: '203.0.113.10:443 → 10.0.1.50:1024\n10.0.0.0/16 local ✓' },
  { from: 'nat', to: 'ec2', label: 'dst → 10.0.11.23 (local)', title: 'NAT un-translates',
    body: 'The NAT gateway looks up port 1024 in its connection table, rewrites the destination to 10.0.11.23:51544, and the local route delivers it.',
    code: '203.0.113.10:443 → 10.0.11.23:51544  ✓ delivered' },
  { from: 'api', to: 'nat', label: 'new connection to 198.51.100.7 ✗', title: 'Why nobody can call in',
    body: 'A stranger sends a brand-new connection to 198.51.100.7. The NAT gateway has no matching entry in its connection table, so it drops it. Private stays private.',
    code: 'SYN 192.0.2.66 → 198.51.100.7:22\nno connection entry → dropped' },
]
