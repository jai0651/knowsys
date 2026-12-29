// Edge module data: the resource map, guided tours and the first-request walkthrough.

export const COLS = [
  { x: 115, t: 'Names (DNS)' },
  { x: 405, t: 'Distribution config' },
  { x: 695, t: 'Edge network' },
  { x: 985, t: 'Origins' },
]

export const N = {
  resolver: { x: 115, y: 110, name: 'Recursive resolver', sub: 'ISP or 8.8.8.8', c: '#94a3b8' },
  zone: { x: 115, y: 230, name: 'Hosted zone', sub: 'example.com · 4 NS', c: '#60a5fa' },
  record: { x: 115, y: 350, name: 'Alias record', sub: 'app.example.com A', c: '#60a5fa' },
  health: { x: 115, y: 470, name: 'Health check', sub: 'HTTPS /health · 30s', c: '#93c5fd' },
  dist: { x: 405, y: 110, name: 'Distribution', sub: 'd111abcdef8.cloudfront.net', c: '#a78bfa' },
  cert: { x: 405, y: 230, name: 'ACM certificate', sub: 'us-east-1 · *.example.com', c: '#f87171' },
  behavior: { x: 405, y: 350, name: 'Cache behavior', sub: '/img/* and default (*)', c: '#c4b5fd' },
  policy: { x: 405, y: 470, name: 'Cache policy', sub: 'CachingOptimized', c: '#c4b5fd' },
  pop: { x: 695, y: 110, name: 'Edge location', sub: 'BOM78 · Mumbai', c: '#38bdf8' },
  rec: { x: 695, y: 230, name: 'Regional edge cache', sub: 'ap-south-1', c: '#22d3ee' },
  func: { x: 695, y: 350, name: 'CloudFront Function', sub: 'viewer-request', c: '#fbbf24' },
  waf: { x: 695, y: 470, name: 'AWS WAF web ACL', sub: 'rate limit 2000/5min', c: '#f87171' },
  s3: { x: 985, y: 110, name: 'S3 bucket', sub: 'assets-prod (private)', c: '#4ade80' },
  oac: { x: 985, y: 230, name: 'Origin access control', sub: 'SigV4 signing', c: '#86efac' },
  alb: { x: 985, y: 350, name: 'ALB origin', sub: 'alb-app · us-east-1', c: '#ff9f43' },
  bucketpol: { x: 985, y: 470, name: 'Bucket policy', sub: 'allow this distribution', c: '#86efac' },
}

export const E = [
  ['resolver', 'zone', 'asks the zone\'s NS: ns-123.awsdns-15.com'],
  ['zone', 'record', 'record in the zone'],
  ['record', 'dist', 'AliasTarget: d111abcdef8.cloudfront.net'],
  ['record', 'health', 'HealthCheckId (optional)'],
  ['dist', 'cert', 'ViewerCertificate.ACMCertificateArn'],
  ['dist', 'behavior', 'CacheBehaviors[].PathPattern'],
  ['dist', 'waf', 'WebACLId'],
  ['dist', 'pop', 'PriceClass: where it is served'],
  ['dist', 'oac', 'Origins[].OriginAccessControlId'],
  ['behavior', 'policy', 'CachePolicyId'],
  ['behavior', 'func', 'FunctionAssociations (viewer-request)'],
  ['behavior', 's3', 'TargetOriginId: s3-assets'],
  ['behavior', 'alb', 'default (*) TargetOriginId: alb-app'],
  ['pop', 'rec', 'cache miss → regional edge cache'],
  ['pop', 'alb', 'POST / dynamic: straight to origin'],
  ['rec', 's3', 'cache miss → origin fetch'],
  ['oac', 's3', 'signs origin requests (SigV4)'],
  ['s3', 'bucketpol', 'bucket policy'],
  ['bucketpol', 'dist', 'Condition AWS:SourceArn = distribution ARN'],
]

export const INFO = {
  resolver: {
    who: 'Run by your ISP, your company, or a public service (8.8.8.8, 1.1.1.1).',
    what: 'Does the legwork of a lookup: asks the root, then .com, then your zone\'s name servers. Caches every answer for its TTL, so most lookups never reach Route 53.',
    fields: [['caches answers for', 'the record\'s TTL'], ['asks first', 'root servers (a-m.root-servers.net)'], ['then', '.com TLD servers (Verisign)'], ['finally', 'your zone\'s 4 Route 53 name servers']],
  },
  zone: {
    who: 'You create it. Route 53 gives it 4 name servers.',
    what: 'The authoritative list of records for one domain. Public zones answer the internet. Private zones answer only inside VPCs you attach.',
    fields: [['name', 'example.com'], ['NS (example)', 'ns-123.awsdns-15.com + 3 more'], ['registrar must point to', 'those same 4 NS'], ['cost', '$0.50 / zone / month + queries']],
  },
  record: {
    who: 'You create it in the hosted zone.',
    what: 'An alias is a Route 53 feature: it points at an AWS resource by name and Route 53 answers with that resource\'s IPs directly. It works at the zone apex, where a CNAME is not allowed, and queries to AWS targets are free.',
    fields: [['name / type', 'app.example.com A (and AAAA)'], ['AliasTarget.DNSName', 'd111abcdef8.cloudfront.net'], ['HostedZoneId (CloudFront)', 'Z2FDTNDATAQYW2'], ['TTL', 'not settable: uses the target\'s'], ['EvaluateTargetHealth', 'false for CloudFront']],
  },
  health: {
    who: 'You create it. Checkers in several regions probe the endpoint.',
    what: 'Lets routing policies (failover, latency, weighted) skip unhealthy endpoints. Simple routing ignores health checks.',
    fields: [['protocol / path', 'HTTPS /health'], ['interval', '30 s (or 10 s, extra cost)'], ['failure threshold', '3'], ['used by', 'failover, weighted, latency, geo records']],
  },
  dist: {
    who: 'You create it. It gets a d…cloudfront.net name.',
    what: 'One CloudFront configuration: which names it answers for, which certificate, which origins, and the behaviors that route paths to origins. It is deployed to every edge location in its price class.',
    fields: [['domain', 'd111abcdef8.cloudfront.net'], ['Aliases (alternate names)', 'app.example.com, example.com'], ['PriceClass', 'PriceClass_All'], ['HTTP versions', 'HTTP/2, HTTP/3'], ['DefaultRootObject', 'index.html']],
  },
  cert: {
    who: 'Issued by ACM. Must live in us-east-1 for CloudFront.',
    what: 'Proves to browsers that the edge may serve app.example.com. Every alternate domain name on the distribution must be covered by it.',
    fields: [['region', 'us-east-1 (N. Virginia), always'], ['names', 'example.com, *.example.com'], ['validation', 'DNS (CNAME in the hosted zone)'], ['SSL support', 'SNI only (no extra cost)']],
  },
  behavior: {
    who: 'You define them in the distribution, in order.',
    what: 'Path patterns, checked top to bottom. The first match decides the origin, the cache policy, the allowed methods and any edge functions. The default (*) catches everything else.',
    fields: [['/img/*', '→ s3-assets, CachingOptimized'], ['default (*)', '→ alb-app, CachingDisabled'], ['ViewerProtocolPolicy', 'redirect-to-https'], ['AllowedMethods on default (*)', 'all 7 (so POST reaches the ALB)']],
  },
  policy: {
    who: 'Managed by AWS, or one you create.',
    what: 'Decides the cache key (which query strings, headers and cookies make two requests "different") and the TTLs. Everything in the key is also sent to the origin.',
    fields: [['name', 'CachingOptimized (managed)'], ['TTL min / default / max', '1 s / 86400 s / 31536000 s'], ['query strings / headers / cookies', 'none / none / none'], ['compression', 'gzip + brotli']],
  },
  pop: {
    who: 'Run by AWS. Hundreds of them, in cities worldwide.',
    what: 'Where viewers connect. It ends TLS, runs CloudFront Functions and WAF, and answers from its cache if it can.',
    fields: [['chosen by', 'CloudFront DNS, by latency from the resolver'], ['response header', 'X-Amz-Cf-Pop: BOM78-P1'], ['cache hit', 'X-Cache: Hit from cloudfront'], ['cache miss', 'X-Cache: Miss from cloudfront']],
  },
  rec: {
    who: 'Run by AWS. Fewer, bigger caches between edge locations and origins.',
    what: 'A second cache shared by many edge locations. Objects evicted from a busy edge often still live here, which saves trips to your origin. Proxy methods (POST, PUT…) and dynamic requests skip it.',
    fields: [['sits between', 'edge locations and your origin'], ['you configure', 'nothing: it is automatic'], ['skipped by', 'PUT, POST, PATCH, OPTIONS, DELETE, dynamic requests']],
  },
  func: {
    who: 'You write it (JavaScript) and attach it to a behavior.',
    what: 'Tiny code that runs at the edge location on every viewer request or response. Good for redirects, header rewrites, URL normalising and simple auth checks.',
    fields: [['events', 'viewer-request, viewer-response'], ['runtime', 'cloudfront-js-2.0'], ['run time', 'sub-millisecond, no network access'], ['example', 'add index.html to /docs/ paths']],
  },
  waf: {
    who: 'You create it in us-east-1 (scope CLOUDFRONT).',
    what: 'Firewall rules evaluated at the edge before the cache: rate limits, managed rule groups, IP and geo blocks.',
    fields: [['scope', 'CLOUDFRONT (in us-east-1)'], ['rule', 'rate-based: 2000 req / 5 min / IP'], ['managed group', 'AWSManagedRulesCommonRuleSet'], ['blocked response', '403']],
  },
  s3: {
    who: 'You create it. It stays private.',
    what: 'Holds the static files. With OAC, the bucket blocks all public access and only accepts signed requests from your distribution.',
    fields: [['name', 'assets-prod'], ['Block Public Access', 'on (all four)'], ['origin domain', 'assets-prod.s3.us-east-1.amazonaws.com'], ['Cache-Control on objects', 'max-age=31536000 for hashed files']],
  },
  oac: {
    who: 'You create it and attach it to the S3 origin.',
    what: 'Makes CloudFront sign its requests to S3 with SigV4, so the bucket can tell they really come from your distribution. It replaces the older origin access identity (OAI).',
    fields: [['signing', 'sigv4, always'], ['origin type', 's3'], ['works with', 'SSE-KMS buckets, all regions'], ['replaces', 'OAI (legacy)']],
  },
  alb: {
    who: 'You create it. CloudFront connects to it over HTTPS.',
    what: 'The dynamic part of the app. Requests the cache can\'t answer, and all writes, end up here.',
    fields: [['origin domain', 'origin.example.com (cert must match)'], ['protocol', 'HTTPS only, port 443'], ['response timeout', '30 s (default)'], ['security group', 'allow CloudFront origin-facing prefix list']],
  },
  bucketpol: {
    who: 'You attach it to the bucket.',
    what: 'The other half of OAC: allows the CloudFront service to read objects, but only when the request comes from your distribution\'s ARN.',
    fields: [['Principal', 'Service: cloudfront.amazonaws.com'], ['Action', 's3:GetObject'], ['Condition', 'AWS:SourceArn = …:distribution/E2ABC…'], ['without it', '403 AccessDenied from S3']],
  },
}

export const TOURS = [
  { id: 'first', t: 'First visit to app.example.com', steps: [
    ['resolver', 'zone', 'The browser\'s resolver walks root → .com → and lands on your zone\'s Route 53 name servers.'],
    ['zone', 'record', 'The zone has an alias record for app.example.com.'],
    ['record', 'dist', 'The alias points at the distribution. Route 53 answers with CloudFront IPs directly, no second lookup.'],
    ['dist', 'cert', 'The browser connects to an edge location. TLS uses the ACM certificate from us-east-1.'],
    ['dist', 'behavior', 'CloudFront matches the path. "/" falls through to the default (*) behavior.'],
    ['behavior', 'alb', 'The default behavior targets the ALB origin, with caching disabled.'],
    ['pop', 'alb', 'So the edge location forwards the request straight to the ALB and streams the answer back.'],
  ] },
  { id: 'hit', t: 'An image request that hits the cache', steps: [
    ['dist', 'pop', 'The distribution is deployed to every edge location in its price class.'],
    ['dist', 'behavior', 'GET /img/logo.png matches the /img/* behavior.'],
    ['behavior', 'policy', 'Its cache policy builds the key: just the path, nothing else.'],
    ['pop', 'rec', 'If this edge location doesn\'t have it, the regional edge cache probably does.'],
    ['rec', 's3', 'Only when both miss does CloudFront fetch from S3. The answer is then cached at both tiers.'],
  ] },
  { id: 'oac', t: 'Lock the S3 origin with OAC', steps: [
    ['behavior', 's3', 'The /img/* behavior sends misses to the S3 origin.'],
    ['dist', 'oac', 'The S3 origin has an origin access control attached.'],
    ['oac', 's3', 'So every request CloudFront makes to S3 is signed with SigV4.'],
    ['s3', 'bucketpol', 'The bucket is private. Its policy is the only way in.'],
    ['bucketpol', 'dist', 'And the policy only allows cloudfront.amazonaws.com when the source ARN is this distribution.'],
  ] },
]

/* ---------------- first request, step by step ---------------- */

export const LANES = [
  { id: 'browser', name: 'Browser + OS', sub: 'stub resolver', c: '#e2e8f0' },
  { id: 'recursive', name: 'Recursive resolver', sub: 'ISP / 8.8.8.8', c: '#94a3b8' },
  { id: 'root', name: 'Root servers', sub: 'a-m.root-servers.net', c: '#64748b' },
  { id: 'tld', name: '.com TLD', sub: 'Verisign', c: '#64748b' },
  { id: 'r53', name: 'Route 53', sub: 'authoritative', c: '#60a5fa' },
  { id: 'pop', name: 'Edge location', sub: 'BOM78', c: '#38bdf8' },
  { id: 'rec', name: 'Regional cache', sub: 'ap-south-1', c: '#22d3ee' },
  { id: 'origin', name: 'Origin', sub: 'S3 assets-prod', c: '#4ade80' },
]

export const STATUSES = ['DNS LOOKUP', 'TLS', 'CACHE LOOKUP', 'ORIGIN FETCH', 'SERVED']

export const STEPS = [
  { from: 'browser', to: 'browser', label: 'local caches: empty', status: 0, title: 'Check what we already know', body: 'The browser and the OS each keep a small DNS cache. This is the first visit, so neither has app.example.com.', code: 'chrome://net-internals/#dns   (no entry)' },
  { from: 'browser', to: 'recursive', label: 'app.example.com A?', status: 0, title: 'Ask the resolver', body: 'The OS sends the question to its configured recursive resolver. That resolver will do all the work and cache the result.', code: 'query: app.example.com  type A  →  8.8.8.8' },
  { from: 'recursive', to: 'root', label: 'who runs .com?', status: 0, title: 'Root: "ask .com"', body: 'The root servers don\'t know your name. They answer with a referral to the .com name servers. Resolvers cache this for days, so this hop is rare.', code: 'com.  172800  NS  a.gtld-servers.net.  (+12 more)' },
  { from: 'recursive', to: 'tld', label: 'who runs example.com?', status: 0, title: '.com: "ask Route 53"', body: 'The .com servers answer with the 4 name servers you set at your registrar. These must match your hosted zone\'s NS record.', code: 'example.com.  172800  NS  ns-123.awsdns-15.com.\n              NS  ns-842.awsdns-41.net.  (+2)' },
  { from: 'recursive', to: 'r53', label: 'app.example.com A?', status: 0, title: 'Route 53 resolves the alias', body: 'Route 53 finds the alias record and answers with the CloudFront IPs itself. A CNAME would have sent the resolver on another lookup. Alias queries to AWS targets are free.', code: 'app.example.com.  60  A  18.160.41.12\n                       A  18.160.41.88  (+2)' },
  { from: 'recursive', to: 'browser', label: 'IPs of a nearby edge', status: 0, title: 'The answer comes back', body: 'CloudFront\'s DNS picks edge IPs with low latency for the resolver\'s location. The resolver caches the answer for 60 seconds, the TTL of the alias target.', code: 'resolved in 48 ms  (next lookups: ~0 ms from cache)' },
  { from: 'browser', to: 'pop', label: 'TLS handshake, SNI app.example.com', status: 1, title: 'TLS ends at the edge', body: 'The browser connects to the Mumbai edge location. It presents the ACM certificate, which must have been issued in us-east-1. The slow handshake happens close to the user.', code: 'TLSv1.3  cert CN=*.example.com  issuer=Amazon RSA 2048 M02' },
  { from: 'browser', to: 'pop', label: 'GET /img/logo.png', status: 2, title: 'Match a behavior, build the key', body: 'The path matches /img/*. Its cache policy says the key is the path only, so query strings, headers and cookies are ignored. The edge looks up that key.', code: 'behavior /img/*  →  origin s3-assets\ncache key: app.example.com/img/logo.png  →  MISS' },
  { from: 'pop', to: 'rec', label: 'miss → ask regional cache', status: 2, title: 'Try the regional edge cache', body: 'The edge asks its regional edge cache, which many edge locations share. It is a miss there too, because nobody has asked for this file recently.', code: 'regional cache ap-south-1: MISS' },
  { from: 'rec', to: 'origin', label: 'GET (signed by OAC)', status: 3, title: 'Fetch from the origin', body: 'CloudFront signs the request with SigV4 using the origin access control. The bucket policy allows it because the source ARN is this distribution.', code: 'GET /img/logo.png  Host: assets-prod.s3.us-east-1.amazonaws.com\nAuthorization: AWS4-HMAC-SHA256 …' },
  { from: 'origin', to: 'rec', label: '200 + Cache-Control', status: 3, title: 'Origin answers with caching rules', body: 'S3 returns the file and the Cache-Control set on the object. CloudFront clamps max-age between the policy\'s min and max TTL, then stores a copy.', code: '200 OK  Cache-Control: max-age=86400  ETag: "9b2c…"\nstored at: regional cache, BOM78' },
  { from: 'pop', to: 'browser', label: '200 · X-Cache: Miss', status: 4, title: 'Served, and now cached', body: 'This first viewer waited for the origin. Everyone near Mumbai asking in the next 24 hours gets the copy from the edge in a few milliseconds.', code: 'X-Cache: Miss from cloudfront   (next: Hit from cloudfront)\nAge: 0   X-Amz-Cf-Pop: BOM78-P1' },
]
