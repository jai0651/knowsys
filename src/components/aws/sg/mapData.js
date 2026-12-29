// SG vs NACL resource map: which firewall is attached to what, and the field that does it.

export const COLS = [
  { x: 115, t: 'Network' },
  { x: 405, t: 'Subnet firewall (NACL)' },
  { x: 695, t: 'Network cards (ENI)' },
  { x: 985, t: 'Instance firewall (SG)' },
]

export const N = {
  vpc: { x: 115, y: 100, name: 'VPC', sub: 'vpc-0a1b · 10.0.0.0/16', c: '#38bdf8' },
  subPub: { x: 115, y: 240, name: 'Subnet public-a', sub: '10.0.1.0/24', c: '#22c55e' },
  subApp: { x: 115, y: 370, name: 'Subnet private-app-a', sub: '10.0.11.0/24', c: '#3b82f6' },
  subDb: { x: 115, y: 500, name: 'Subnet private-db-a', sub: '10.0.21.0/24', c: '#a855f7' },
  flow: { x: 405, y: 100, name: 'Flow logs', sub: 'ACCEPT / REJECT records', c: '#94a3b8' },
  naclPub: { x: 405, y: 240, name: 'NACL nacl-public', sub: 'acl-01 · stateless', c: '#facc15' },
  naclApp: { x: 405, y: 370, name: 'NACL nacl-app', sub: 'acl-02 · stateless', c: '#facc15' },
  naclDb: { x: 405, y: 500, name: 'NACL nacl-db', sub: 'acl-03 · stateless', c: '#facc15' },
  igw: { x: 695, y: 100, name: 'Internet gateway', sub: 'igw-0c3d', c: '#0ea5e9' },
  eniAlb: { x: 695, y: 240, name: 'ENI (ALB)', sub: 'eni-0a1 · 10.0.1.25', c: '#7dd3fc' },
  eniApp: { x: 695, y: 370, name: 'ENI (app)', sub: 'eni-0b2 · 10.0.11.23', c: '#7dd3fc' },
  eniDb: { x: 695, y: 500, name: 'ENI (RDS)', sub: 'eni-0c3 · 10.0.21.40', c: '#7dd3fc' },
  inet: { x: 985, y: 100, name: 'The internet', sub: '0.0.0.0/0', c: '#cbd5e1' },
  sgAlb: { x: 985, y: 240, name: 'SG alb-sg', sub: 'sg-0alb · stateful', c: '#f87171' },
  sgApp: { x: 985, y: 370, name: 'SG app-sg', sub: 'sg-0app · stateful', c: '#f87171' },
  sgDb: { x: 985, y: 500, name: 'SG db-sg', sub: 'sg-0db · stateful', c: '#f87171' },
}

export const E = [
  ['subPub', 'vpc', 'VpcId'],
  ['subApp', 'vpc', 'VpcId'],
  ['subDb', 'vpc', 'VpcId'],
  ['igw', 'vpc', 'Attachments[].VpcId'],
  ['flow', 'vpc', 'ResourceId: vpc-0a1b'],
  ['naclPub', 'subPub', 'Associations[].SubnetId'],
  ['naclApp', 'subApp', 'Associations[].SubnetId'],
  ['naclDb', 'subDb', 'Associations[].SubnetId'],
  ['naclPub', 'inet', 'rule 100: allow 443'],
  ['eniAlb', 'subPub', 'SubnetId'],
  ['eniApp', 'subApp', 'SubnetId'],
  ['eniDb', 'subDb', 'SubnetId'],
  ['eniAlb', 'sgAlb', 'Groups[].GroupId'],
  ['eniApp', 'sgApp', 'Groups[].GroupId'],
  ['eniDb', 'sgDb', 'Groups[].GroupId'],
  ['sgAlb', 'inet', 'inbound TCP 443 from 0.0.0.0/0'],
  ['sgApp', 'sgAlb', 'inbound TCP 8080 from sg-0alb'],
  ['sgDb', 'sgApp', 'inbound TCP 5432 from sg-0app'],
]

export const INFO = {
  vpc: {
    who: 'You create it. Everything else lives inside it.',
    what: 'Your private network. It comes with a default NACL and a default security group, which new subnets and ENIs use unless you pick others.',
    fields: [['CidrBlock', '10.0.0.0/16'], ['default NACL', 'acl-00 (allows all in and out)'], ['default SG', 'sg-0def (members can talk to each other)'], ['flow logs', 'optional, per VPC, subnet or ENI']],
  },
  subPub: {
    who: 'You create it in one AZ.',
    what: 'A slice of the VPC. Every subnet is associated with exactly one NACL. Traffic is checked by that NACL when it crosses the subnet boundary, in or out.',
    fields: [['CidrBlock', '10.0.1.0/24'], ['AvailabilityZone', 'ap-south-1a'], ['NACL', 'nacl-public'], ['route table', '0.0.0.0/0 → igw-0c3d (that is what makes it "public")']],
  },
  subApp: {
    who: 'You create it in one AZ.',
    what: 'Private app tier. Its own NACL guards it, so traffic from the public subnet passes two NACLs: out of public-a, then into private-app-a.',
    fields: [['CidrBlock', '10.0.11.0/24'], ['NACL', 'nacl-app'], ['route table', '0.0.0.0/0 → NAT gateway']],
  },
  subDb: {
    who: 'You create it in one AZ.',
    what: 'Database tier. Usually the tightest NACL, but in practice most teams keep NACLs simple and do the fine-grained work in security groups.',
    fields: [['CidrBlock', '10.0.21.0/24'], ['NACL', 'nacl-db'], ['route table', 'local only, no internet route']],
  },
  flow: {
    who: 'You turn them on. They write to CloudWatch Logs or S3.',
    what: 'One record per flow per capture window, with the final decision: ACCEPT or REJECT. They do not say which rule decided, but the pattern tells you a lot.',
    fields: [['ResourceType', 'VPC, Subnet or NetworkInterface'], ['TrafficType', 'ACCEPT, REJECT or ALL'], ['format (v2)', '… srcaddr dstaddr srcport dstport protocol … action'], ['tip', 'inbound ACCEPT + outbound REJECT ⇒ a NACL']],
  },
  naclPub: {
    who: 'You create it and associate it with subnets.',
    what: 'A stateless firewall at the subnet edge. Rules are numbered and checked lowest first. The first match decides. Inbound and outbound are separate lists, so replies need their own rule.',
    fields: [['inbound 100', 'allow TCP 443 from 0.0.0.0/0'], ['inbound 120', 'allow TCP 1024-65535 from 10.0.11.0/24'], ['outbound 110', 'allow TCP 8080 to 10.0.11.0/24'], ['outbound 130', 'allow TCP 1024-65535 to 0.0.0.0/0'], ['last rule', '* deny all (cannot be removed)']],
  },
  naclApp: {
    who: 'You create it and associate it with subnets.',
    what: 'Guards private-app-a. It sees the ALB → app request inbound and the app → ALB reply outbound, so it needs both directions.',
    fields: [['inbound 100', 'allow TCP 8080 from 10.0.1.0/24'], ['inbound 110', 'allow TCP 1024-65535 from 0.0.0.0/0 (replies to app\'s outbound calls)'], ['outbound 100', 'allow TCP 1024-65535 to 10.0.1.0/24'], ['outbound 110', 'allow TCP 443 to 0.0.0.0/0, 5432 to 10.0.21.0/24']],
  },
  naclDb: {
    who: 'You create it and associate it with subnets.',
    what: 'Guards the database subnet. Allows 5432 in from the app subnet and replies back out on ephemeral ports.',
    fields: [['inbound 100', 'allow TCP 5432 from 10.0.11.0/24'], ['outbound 100', 'allow TCP 1024-65535 to 10.0.11.0/24'], ['last rule', '* deny all']],
  },
  igw: {
    who: 'You create it and attach it to one VPC.',
    what: 'The door to the internet. It also translates between an ENI\'s public IP and its private IP. It is not a firewall: it has no rules.',
    fields: [['Attachments', 'vpc-0a1b'], ['rules', 'none. Filtering is done by NACLs and SGs']],
  },
  eniAlb: {
    who: 'Created by the load balancer, one per AZ.',
    what: 'A virtual network card. Security groups attach here, not to subnets. Every ALB node\'s ENI carries alb-sg.',
    fields: [['PrivateIpAddress', '10.0.1.25'], ['SubnetId', 'public-a'], ['Groups', 'sg-0alb'], ['RequesterManaged', 'true (owned by ELB)']],
  },
  eniApp: {
    who: 'Created with the instance or ECS task.',
    what: 'The app\'s network card. The SG on it is checked for every packet in or out, even between two ENIs in the same subnet.',
    fields: [['PrivateIpAddress', '10.0.11.23'], ['Groups', 'sg-0app (up to 5 by default)'], ['SourceDestCheck', 'true']],
  },
  eniDb: {
    who: 'Created by RDS.',
    what: 'The database\'s network card. You choose its SGs in the DB instance settings.',
    fields: [['PrivateIpAddress', '10.0.21.40'], ['Groups', 'sg-0db'], ['port', '5432 (PostgreSQL)']],
  },
  inet: {
    who: 'Everyone else.',
    what: 'In rules, "anywhere" is written 0.0.0.0/0 (and ::/0 for IPv6). Clients use a random ephemeral source port, which is why reply rules need port ranges.',
    fields: [['example client', '203.0.113.7:51544'], ['Linux client ports', '32768-60999'], ['Windows client ports', '49152-65535']],
  },
  sgAlb: {
    who: 'You create it. Attached to the ALB.',
    what: 'A stateful firewall on the ENI. Allow rules only. It remembers each connection, so the reply to an allowed request goes out without any outbound rule.',
    fields: [['inbound', 'TCP 443 from 0.0.0.0/0'], ['outbound', 'all traffic (the default for a new SG)'], ['referenced by', 'app-sg inbound rule']],
  },
  sgApp: {
    who: 'You create it. Attached to every app instance or task.',
    what: 'Allows 8080 only from ENIs that carry alb-sg. No IPs in the rule, so it keeps working as ALB nodes and instances come and go.',
    fields: [['inbound', 'TCP 8080 from sg-0alb'], ['outbound', 'all traffic'], ['referenced by', 'db-sg inbound rule']],
  },
  sgDb: {
    who: 'You create it. Attached to the RDS instance.',
    what: 'Allows PostgreSQL only from members of app-sg. A new app instance can connect the moment it has app-sg attached.',
    fields: [['inbound', 'TCP 5432 from sg-0app'], ['outbound', 'none needed (replies are tracked)']],
  },
}

export const TOURS = [
  { id: 'in', t: 'Internet → load balancer', steps: [
    ['igw', 'vpc', 'A user\'s packet arrives at the internet gateway attached to vpc-0a1b. The IGW has no rules. It only forwards.'],
    ['naclPub', 'subPub', 'The packet crosses into subnet public-a, so that subnet\'s NACL checks it first.'],
    ['naclPub', 'inet', 'nacl-public rule 100 matches: allow TCP 443 from 0.0.0.0/0. First match wins, so checking stops here.'],
    ['eniAlb', 'subPub', 'The destination is the ALB\'s ENI, which lives in public-a.'],
    ['eniAlb', 'sgAlb', 'That ENI carries alb-sg. Now the security group checks the packet.'],
    ['sgAlb', 'inet', 'alb-sg allows 443 from anywhere. The connection is tracked, so the reply leaves without an outbound rule. The NACL still checks the reply.'],
  ] },
  { id: 'chain', t: 'SG chaining: ALB → app → DB', steps: [
    ['eniAlb', 'sgAlb', 'The ALB opens a new connection to an app target. Its ENI carries alb-sg.'],
    ['sgApp', 'sgAlb', 'app-sg allows 8080 from sg-0alb. Any ENI wearing alb-sg qualifies, whatever its IP.'],
    ['eniApp', 'sgApp', 'The app\'s ENI carries app-sg, so the request is accepted.'],
    ['naclApp', 'subApp', 'On the way in it also crossed into private-app-a, so nacl-app had to allow 8080 from 10.0.1.0/24 and ephemeral ports back out.'],
    ['sgDb', 'sgApp', 'The app calls the database. db-sg allows 5432 from sg-0app.'],
    ['eniDb', 'sgDb', 'The RDS ENI carries db-sg. No IP addresses appear anywhere in the SG rules.'],
  ] },
  { id: 'where', t: 'One NACL per subnet', steps: [
    ['subPub', 'vpc', 'Three subnets in one VPC.'],
    ['naclPub', 'subPub', 'Each subnet is associated with exactly one NACL. public-a uses nacl-public.'],
    ['subApp', 'vpc', 'private-app-a is a different subnet…'],
    ['naclApp', 'subApp', '…so it has its own NACL. One NACL can serve many subnets, but a subnet has only one.'],
    ['subDb', 'vpc', 'Same for the database subnet.'],
    ['naclDb', 'subDb', 'nacl-db. Traffic between two ENIs in the same subnet never crosses a subnet edge, so no NACL sees it. Only the SGs do.'],
  ] },
]
