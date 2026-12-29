'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Chapter, Debug, Module, Quiz, Safe, Seg, Tabs, WhyGrid, focusMap, flash } from '../kit'
import '../aws.css'
import './edge.css'
import META from '../../../../content/aws/cloudfront-and-route53.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import CacheSim from './CacheSim'
import { COLS, E, INFO, LANES, N, STATUSES, STEPS, TOURS } from './data'


const WHY = [
  { n: '1', node: 'zone', t: 'Hosted zone', c: '#60a5fa', is: 'The authoritative list of DNS records for one domain, served by 4 Route 53 name servers.', why: 'Someone has to give the final answer for example.com. The rest of DNS only points the way to it.', like: 'The shop\'s entry in the phone book' },
  { n: '2', node: 'record', t: 'Alias record', c: '#93c5fd', is: 'A Route 53 record that points at an AWS resource by name and answers with its current IPs.', why: 'CloudFront\'s IPs change constantly, and a CNAME is not allowed at example.com itself. An alias solves both.', like: '"Go to the shop called X", not a street address' },
  { n: '3', node: 'dist', t: 'Distribution', c: '#a78bfa', is: 'One CloudFront configuration: your domain names, certificate, origins and behaviors.', why: 'Users are far from your region. You want one setup copied to every edge location.', like: 'The franchise rulebook' },
  { n: '4', node: 'behavior', t: 'Behavior + cache policy', c: '#c4b5fd', is: 'Path rules (/img/*, default) that pick an origin and decide what makes a cached copy unique.', why: 'Images and API calls need opposite treatment. One rule per path lets you cache one and pass the other through.', like: 'Which shelf each item goes on' },
  { n: '5', node: 'pop', t: 'Edge location', c: '#38bdf8', is: 'An AWS site near users that ends TLS, runs edge code and serves from cache. A regional edge cache sits behind it.', why: 'Light is slow over 10,000 km. Answering from Mumbai instead of Virginia saves 200 ms per round trip.', like: 'The local branch' },
  { n: '6', node: 's3', t: 'Origin', c: '#4ade80', is: 'Where the real content lives: an S3 bucket, an ALB, API Gateway, or any HTTP server.', why: 'Caches only hold copies. Something has to produce the original, and it should be protected from direct access.', like: 'The central warehouse' },
]

/* ---------------- chapter 2: two trees ---------------- */

const RECORDS = [
  { id: 'apex', name: 'example.com', type: 'A ALIAS', val: 'd111abcdef8.cloudfront.net', note: 'The zone apex. A CNAME is not allowed here because the apex must also hold NS and SOA records. An alias is the only way to point the bare domain at CloudFront.' },
  { id: 'app', name: 'app.example.com', type: 'A ALIAS', val: 'd111abcdef8.cloudfront.net', note: 'Route 53 looks up the distribution and returns its IPs in one answer. No second lookup for the resolver, and queries to AWS alias targets are free.' },
  { id: 'www', name: 'www.example.com', type: 'CNAME', val: 'example.com', note: 'A CNAME says "this name is really that name". The resolver must then look up example.com too. Fine below the apex, and you choose its TTL.' },
  { id: 'ns', name: 'example.com', type: 'NS', val: 'ns-123.awsdns-15.com (+3)', note: 'Created with the zone. The registrar must list these same 4 servers, or the .com servers send resolvers somewhere else.' },
]

const CITIES = [{ v: 0, l: 'Mumbai' }, { v: 1, l: 'Frankfurt' }, { v: 2, l: 'Virginia' }]
const TIER_ROWS = [
  { k: 'viewer', t: 'Viewer', boxes: ['Mumbai user', 'Frankfurt user', 'Virginia user'] },
  { k: 'pop', t: 'Edge location', boxes: ['BOM78', 'FRA56', 'IAD89'], sub: 'hundreds worldwide' },
  { k: 'rec', t: 'Regional edge cache', boxes: ['ap-south-1', 'eu-central-1', 'us-east-1'], sub: 'fewer, bigger' },
]

function Tiers() {
  const [rec, setRec] = useState('app')
  const [city, setCity] = useState(0)
  const [kind, setKind] = useState('get')
  const r = RECORDS.find((x) => x.id === rec)
  const post = kind === 'post'
  return (
    <div className="edge-trees">
      <div className="deep-card">
        <h4>Tree 1 · DNS delegation</h4>
        <div className="edge-dns">
          <div className="edge-dns-lvl"><code>.</code><span>root · 13 named server addresses, a to m</span></div>
          <div className="edge-dns-lvl l1"><code>com.</code><span>TLD · run by Verisign</span></div>
          <div className="edge-dns-lvl l2 zone"><code>example.com.</code><span>your Route 53 hosted zone</span></div>
          <div className="edge-dns-recs">
            {RECORDS.map((x) => (
              <button key={x.id} className={rec === x.id ? 'on' : ''} onClick={() => setRec(x.id)}>
                <code>{x.name}</code><b>{x.type}</b><span>→ {x.val}</span>
              </button>
            ))}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={rec} className="deep-note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{r.note}</motion.p>
        </AnimatePresence>
        <p className="deep-note edge-small">Each level only knows who handles the level below. Resolvers cache the referrals, so root and .com are rarely asked.</p>
      </div>

      <div className="deep-card">
        <div className="deep-head">
          <h4>Tree 2 · Cache tiers</h4>
        </div>
        <div className="edge-tier-ctl">
          <Seg label="viewer city" value={city} onChange={setCity} options={CITIES} />
          <Seg label="request type" value={kind} onChange={setKind} options={[{ v: 'get', l: 'GET /img/logo.png' }, { v: 'post', l: 'POST /api/orders' }]} />
        </div>
        <div className="edge-tiers">
          {TIER_ROWS.map((row) => {
            const skipped = post && row.k === 'rec'
            return (
              <div key={row.k} className={`edge-tier ${skipped ? 'skip' : ''}`}>
                <div className="edge-tier-label">{row.t}{row.sub && <small>{row.sub}</small>}</div>
                <div className="edge-tier-boxes">
                  {row.boxes.map((b, i) => (
                    <div key={b} className={`edge-box ${i === city ? (skipped ? 'skipped' : 'on') : ''}`}>
                      {b}{i === city && skipped && <em>skipped</em>}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
          <div className="edge-tier">
            <div className="edge-tier-label">Origin<small>one region</small></div>
            <div className="edge-tier-boxes one">
              <div className="edge-box on origin">{post ? 'ALB · us-east-1' : 'S3 assets-prod · us-east-1'}</div>
            </div>
          </div>
        </div>
        <p className="deep-note">
          {post
            ? 'Writes (POST, PUT, PATCH, DELETE, OPTIONS) and dynamic requests go from the edge location straight to the origin. The regional cache is skipped, but the user still gets a fast TLS handshake and AWS\'s backbone network.'
            : 'A miss at the edge location asks the regional edge cache first. Only if that misses too does CloudFront call your origin. Each tier keeps a copy for the next viewer.'}
        </p>
      </div>
    </div>
  )
}

/* ---------------- chapter 6: production settings ---------------- */

const REGIONS = { use1: 'us-east-1', euc1: 'eu-central-1', aps1: 'ap-south-1' }
const POLICY = {
  simple: { note: 'One record, one answer for everyone. Simple records can\'t use health checks, so an outage is invisible to DNS.', route: () => ['use1', 'use1', 'use1'], health: false },
  weighted: { note: 'Split traffic by weight: 90 to us-east-1, 10 to eu-central-1. Good for canaries and migrations.', route: (h) => (h ? ['90% use1 / 10% euc1', '90% use1 / 10% euc1', '90% use1 / 10% euc1'] : ['euc1', 'euc1', 'euc1']), health: true },
  latency: { note: 'Each user gets the region with the lowest measured latency from their resolver.', route: (h) => (h ? ['aps1', 'euc1', 'use1'] : ['aps1', 'euc1', 'euc1']), health: true },
  failover: { note: 'Primary us-east-1 while its health check passes. Secondary eu-central-1 otherwise.', route: (h) => (h ? ['use1', 'use1', 'use1'] : ['euc1', 'euc1', 'euc1']), health: true },
  geolocation: { note: 'By the user\'s location: India → ap-south-1, Europe → eu-central-1, default record → us-east-1. Used for compliance and localisation, not speed.', route: () => ['aps1', 'euc1', 'use1'], health: false },
}

function Routing() {
  const [pol, setPol] = useState('latency')
  const [healthy, setHealthy] = useState(true)
  const p = POLICY[pol]
  const answers = p.route(healthy)
  const label = (a) => a.replace(/use1|euc1|aps1/g, (m) => REGIONS[m])
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Route 53 routing policies</h4>
        <Seg label="routing policy" value={pol} onChange={setPol} options={Object.keys(POLICY)} />
      </div>
      <label className="edge-check">
        <input type="checkbox" checked={healthy} onChange={(e) => setHealthy(e.target.checked)} /> us-east-1 health check passing
      </label>
      <div className="edge-route">
        {['Mumbai', 'Frankfurt', 'Virginia'].map((c, i) => (
          <div key={c} className="edge-route-row">
            <span>{c} user</span><i>→</i>
            <code className={!healthy && answers[i].includes('use1') ? 'bad' : ''}>{label(answers[i])}</code>
          </div>
        ))}
      </div>
      <p className="deep-note">{p.note}</p>
      {!healthy && !p.health && (
        <p className="dp-verdict warn">
          {pol === 'simple'
            ? 'Users are still sent to the broken region. Simple routing has no health checks.'
            : 'Geolocation picks by place, not health. Attach health checks to each record so Route 53 can fall back to a broader location or the default.'}
        </p>
      )}
      {!healthy && p.health && <p className="dp-verdict good">The health check failed, so Route 53 stopped returning us-east-1 within about a minute (3 failed checks × 30 s, plus the record TTL).</p>}
    </div>
  )
}

function Ttl() {
  const [hdr, setHdr] = useState('none')
  const [min, setMin] = useState(1)
  const def = 86400, max = 31536000
  const HDR = { none: null, short: 60, long: 31536000 * 2, nostore: 'nostore' }
  const v = HDR[hdr]
  let out, why
  if (v === null) { out = `${def} s (1 day)`; why = 'No Cache-Control or Expires from the origin, so CloudFront uses the default TTL.' }
  else if (v === 'nostore') {
    out = min === 0 ? 'not cached' : `${min} s`
    why = min === 0 ? 'no-store with a minimum TTL of 0: CloudFront respects it and does not cache.' : 'The minimum TTL wins over no-store, so CloudFront still caches for the minimum.'
  } else {
    const c = Math.min(max, Math.max(min, v))
    out = `${c} s`
    why = v > max ? `max-age is above the maximum TTL, so it is capped at ${max} s (1 year).` : `max-age=${v} is inside [min, max], so CloudFront uses it as is.`
  }
  return (
    <div className="deep-card">
      <h4>How long does CloudFront keep a copy?</h4>
      <div className="dp-knobs">
        <label><span>origin sends</span><Seg label="origin header" value={hdr} onChange={setHdr} options={[{ v: 'none', l: 'nothing' }, { v: 'short', l: 'max-age=60' }, { v: 'long', l: 'max-age=2 years' }, { v: 'nostore', l: 'no-store' }]} /></label>
        <label><span>min TTL</span><Seg label="minimum TTL" value={min} onChange={setMin} options={[{ v: 0, l: '0' }, { v: 1, l: '1 s' }, { v: 60, l: '60 s' }]} /></label>
      </div>
      <div className="edge-ttl">
        <code>default {def} s · max {max} s</code>
        <b>cached for: {out}</b>
      </div>
      <p className="dp-verdict good">{why}</p>
      <table className="tbl">
        <thead><tr><th /><th>Short TTL</th><th>Long TTL</th></tr></thead>
        <tbody>
          <tr><td className="muted">DNS record</td><td>Changes spread fast. More queries, a bit more latency.</td><td>Fewer lookups. A bad change sticks in resolvers for hours.</td></tr>
          <tr><td className="muted">CloudFront object</td><td>Fresh content, more origin load.</td><td>High hit ratio. Use versioned file names so you never need to purge.</td></tr>
        </tbody>
      </table>
      <p className="deep-note">Before a DNS migration, lower the TTL to 60 s a day ahead, wait out the old TTL, then switch.</p>
    </div>
  )
}

const POLICIES = [
  ['Decides', 'the cache key and TTLs', 'what else the origin receives'],
  ['Values it includes', 'also forwarded to the origin', 'forwarded, but NOT in the cache key'],
  ['Example', 'CachingOptimized: no query strings, headers or cookies', 'AllViewerExceptHostHeader for an ALB or API Gateway origin'],
  ['Use it for', 'values that change the response (?v, ?w, Accept-Encoding)', 'values the origin needs to log or decide on, e.g. CloudFront-Viewer-Country'],
]

function OacCard() {
  return (
    <div className="deep-card">
      <h4>Keep S3 private: origin access control</h4>
      <div className="roles">
        <button className="role exec" onClick={() => focusMap('oac')}>
          <b>On the distribution</b>
          <small>attach an OAC to the S3 origin</small>
          <ul><li>CloudFront signs every request (SigV4)</li><li>works with SSE-KMS encrypted objects</li><li>replaces the legacy OAI</li></ul>
          <em>Missing? → S3 sees an anonymous request → 403</em>
        </button>
        <button className="role task" onClick={() => focusMap('bucketpol')}>
          <b>On the bucket</b>
          <small>Block Public Access stays ON</small>
          <ul><li>allow cloudfront.amazonaws.com</li><li>only s3:GetObject</li><li>only from this distribution's ARN</li></ul>
          <em>Wrong ARN? → 403 AccessDenied</em>
        </button>
      </div>
      <pre className="edge-pre">{`{
  "Effect": "Allow",
  "Principal": { "Service": "cloudfront.amazonaws.com" },
  "Action": "s3:GetObject",
  "Resource": "arn:aws:s3:::assets-prod/*",
  "Condition": { "StringEquals": {
    "AWS:SourceArn": "arn:aws:cloudfront::123456789012:distribution/E2ABC3DEF4"
  } }
}`}</pre>
      <p className="deep-note"><b>Signed URLs vs signed cookies:</b> a signed URL grants access to one file (a download link). Signed cookies grant access to many files (a whole video stream or members area). Both are verified at the edge using a public key in a trusted key group.</p>
    </div>
  )
}

const FN = [
  ['Runs at', 'every edge location', 'regional edge caches'],
  ['Triggers', 'viewer request, viewer response', 'viewer + origin request/response'],
  ['Language', 'JavaScript (cloudfront-js-2.0)', 'Node.js or Python'],
  ['Time limit', 'sub-millisecond', '5 s viewer, 30 s origin'],
  ['Network / body access', 'no / no', 'yes / yes'],
  ['Good for', 'redirects, header and URL rewrites, simple token checks', 'auth calling another service, image resizing, A/B by user data'],
  ['Created in', 'CloudFront', 'Lambda in us-east-1'],
]

const TABS = [
  { id: 'routing', t: 'Routing policies', q: 'Which endpoint answers?', el: <Routing /> },
  { id: 'ttl', t: 'TTLs', q: 'How long is a copy kept?', el: <Ttl /> },
  { id: 'policies', t: 'Cache vs origin policy', q: 'What goes in the key?', el: (
    <div className="deep-card"><h4>Cache policy vs origin request policy</h4>
      <table className="tbl"><thead><tr><th /><th>Cache policy</th><th>Origin request policy</th></tr></thead>
        <tbody>{POLICIES.map(([k, a, b]) => <tr key={k}><td className="muted">{k}</td><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
      <p className="deep-note">Rule of thumb: start with nothing in the key. Add a value to the cache policy only if two requests that differ in it should get different responses. Everything else the origin needs goes in the origin request policy.</p>
    </div>) },
  { id: 'oac', t: 'Private origins', q: 'Who may read S3?', el: <OacCard /> },
  { id: 'fn', t: 'Edge code', q: 'Functions or Lambda@Edge?', el: (
    <div className="deep-card"><h4>CloudFront Functions vs Lambda@Edge</h4>
      <table className="tbl"><thead><tr><th /><th>CloudFront Functions</th><th>Lambda@Edge</th></tr></thead>
        <tbody>{FN.map(([k, a, b]) => <tr key={k}><td className="muted">{k}</td><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
      <p className="deep-note">Start with a CloudFront Function. Move to Lambda@Edge only when you need the network, the body, or origin-side triggers.</p>
    </div>) },
]

/* ---------------- chapter 7: debugging ---------------- */

const DEBUG = [
  { s: 'Users still see the old CSS/JS after a deploy', c: 'The old file is cached at the edge until its TTL runs out. Same file name, so CloudFront has no reason to fetch again.', f: 'Use versioned names (app.4f2c.js) with a long TTL and a short TTL on index.html. For an emergency, create an invalidation (first 1,000 paths a month free, /* counts as one).', who: ['behavior', 'policy'] },
  { s: '403 AccessDenied (XML) from the S3 origin', c: 'The bucket is private but the OAC isn\'t attached, or the bucket policy\'s AWS:SourceArn doesn\'t match this distribution. A missing object also returns 403 when CloudFront can\'t list the bucket.', f: 'Attach the OAC to the origin, copy the exact distribution ARN into the bucket policy, and check the object key exists.', who: ['oac', 'bucketpol', 's3'] },
  { s: 'Can\'t add app.example.com as an alternate domain name', c: 'The certificate isn\'t in us-east-1 or doesn\'t cover the name. CNAMEAlreadyExists means another distribution already claims it.', f: 'Request or import the ACM certificate in us-east-1 with the name (or *.example.com). Remove the name from the other distribution first.', who: ['cert', 'dist'] },
  { s: 'Changed the DNS record but some users still reach the old target', c: 'Resolvers cache the old answer until its TTL expires. A 1-day TTL means up to a day.', f: 'Lower the TTL well before a change and wait out the old one. Check what the world sees with dig @8.8.8.8 app.example.com.', who: ['record', 'resolver'] },
  { s: 'Hit ratio is low and the origin is overloaded', c: 'The cache key includes values that don\'t change the response: all cookies, all headers, or tracking query strings like utm_source.', f: 'Trim the cache policy to what changes the response. Send the rest through an origin request policy. Try it in the cache playground.', who: ['policy', 'behavior'] },
  { s: '502 or 504 from CloudFront for the ALB origin', c: '502: CloudFront couldn\'t complete TLS with the origin, often because the origin certificate doesn\'t match the origin domain name. 504: the origin didn\'t answer in time or the security group blocked CloudFront.', f: 'Use an origin domain your certificate covers. Allow the CloudFront origin-facing managed prefix list in the ALB security group. Check the 30 s response timeout.', who: ['alb', 'dist'] },
  { s: 'Can\'t create a CNAME for example.com (the apex)', c: 'DNS doesn\'t allow a CNAME at the zone apex, because the apex already has NS and SOA records.', f: 'Create an A (and AAAA) alias record pointing at the distribution instead.', who: ['record', 'zone'] },
]

const QUIZ = [
  { q: 'You want example.com (no www) to point at your CloudFront distribution. What do you create?', o: ['A CNAME to d111abcdef8.cloudfront.net', 'An A alias record to the distribution', 'An A record with CloudFront\'s current IPs'], a: 1, why: 'A CNAME is not allowed at the zone apex, and CloudFront\'s IPs change. An alias is resolved by Route 53 to the current IPs every time.', ch: 'tiers' },
  { q: 'Your ACM certificate is in eu-west-1 and CloudFront won\'t offer it. Why?', o: ['CloudFront only uses certificates from us-east-1', 'Wildcard certificates aren\'t supported', 'The certificate must be imported, not issued'], a: 0, why: 'CloudFront is global and reads certificates from us-east-1 (N. Virginia) only. Request or import it there.', ch: 'links' },
  { q: 'You add all cookies to the cache key. The hit ratio drops to almost zero. Why?', o: ['Cookies make responses bigger', 'Each visitor\'s session cookie is unique, so every visitor gets a separate cache entry', 'CloudFront can\'t cache responses that set cookies'], a: 1, why: 'The cache key is what makes two requests "the same". A unique value per user means no two users ever share a copy.', ch: 'play' },
  { q: 'Origin sends Cache-Control: max-age=60. The policy has min 1 s, default 86400 s, max 31536000 s. How long is it cached?', o: ['60 s', '86400 s', '1 s'], a: 0, why: 'The default TTL only applies when the origin sends no caching headers. 60 is between min and max, so it is used as is.', ch: 'deep' },
  { q: 'A user in Mumbai sends POST /api/orders through CloudFront. What path does it take?', o: ['Edge → regional edge cache → origin', 'Edge → origin, skipping the regional cache', 'It is answered from the edge cache'], a: 1, why: 'Proxy methods like POST go from the edge location straight to the origin. They still benefit from TLS ending nearby.', ch: 'tiers' },
]

const CHAIN = WHY.map((w, i) => ({ t: w.t, c: w.c, why: w.n, join: ['holds an', 'points at a', 'uses a', 'served at an', 'which fetches from the'][i] }))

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
        <p>Your <b>hosted zone</b> holds an <b>alias record</b> that points at a CloudFront <b>distribution</b>. Its <b>behaviors</b> decide what is cached, <b>edge locations</b> near users serve the copies, and the <b>origin</b> is only asked on a miss.</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Shop" /></Chapter>
      <Chapter id="tiers"><Tiers /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="dist" /></Chapter>
      <Chapter id="walk"><Stepper lanes={LANES} steps={STEPS} statuses={STATUSES} statusNote="request phase" /></Chapter>
      <Chapter id="play"><Safe title="The cache playground could not start."><CacheSim /></Safe></Chapter>
      <Chapter id="deep"><Tabs tabs={TABS} label="Edge production settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
