'use client'

import { Chapter, Debug, Module, Quiz, Tabs, WhyGrid, flash } from '../kit'
import '../aws.css'
import './s3.css'
import META from '../../../../content/aws/s3.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import { COLS, E, INFO, N, TOURS } from './mapData'
import { Keys, Multipart, StorageClasses, Throughput, Versioning } from './Widgets'


const WHY = [
  { n: '1', node: 'bucket', t: 'Bucket', c: '#4ade80', is: 'A named container in one Region. The name is unique across all of AWS, so only one account can own "acme-invoices".', why: 'Settings need a home: access, encryption, versioning, lifecycle and events are all set per bucket.', like: 'Your rented unit' },
  { n: '2', node: 'object', t: 'Object + key', c: '#86efac', is: 'Bytes plus metadata, stored under a key like invoices/2025/01/inv-001.pdf. Up to 5 TB each.', why: 'A flat key → value store scales to trillions of objects. No directory tree to lock or rebalance.', like: 'A box with a label' },
  { n: '3', node: 'version', t: 'Version', c: '#2dd4bf', is: 'With versioning on, every write keeps the old copy under its own version ID. DELETE adds a delete marker.', why: 'People and bugs overwrite and delete things. Versions let you get them back.', like: 'Every edition of the box' },
  { n: '4', node: 'sclass', t: 'Storage class', c: '#67e8f9', is: 'A per-object price and speed tier: STANDARD, STANDARD_IA, GLACIER and others. Same key, same API.', why: 'Most data goes cold. Paying hot prices for three-year-old logs is waste.', like: 'Shelf by the door vs the back room' },
  { n: '5', node: 'policy', t: 'Bucket policy & guardrails', c: '#f87171', is: 'A JSON resource policy on the bucket, plus Block Public Access and Object Ownership above it.', why: 'Leaked buckets were a classic breach. Access must be explicit, and going public must be hard to do by accident.', like: 'The guest list at the gate' },
  { n: '6', node: 'presign', t: 'Presigned URL', c: '#fbbf24', is: 'A request signed in advance by someone with access. Whoever holds the URL can do that one action until it expires.', why: 'Browsers and phones must upload and download directly, without AWS keys and without streaming through your servers.', like: 'A one-time visitor pass' },
]

const LANES = [
  { id: 'client', name: 'Your code', sub: 'AWS SDK', c: '#a5b4fc' },
  { id: 'front', name: 'S3 endpoint', sub: 's3.ap-south-1', c: '#38bdf8' },
  { id: 'auth', name: 'Authorization', sub: 'IAM + bucket policy', c: '#f87171' },
  { id: 'kms', name: 'KMS', sub: 'alias/invoices', c: '#c084fc' },
  { id: 'store', name: 'Storage', sub: '≥ 3 AZs', c: '#4ade80' },
  { id: 'events', name: 'Notifications', sub: 'Lambda / SQS', c: '#fb923c' },
]

const STEPS = [
  { from: 'client', to: 'client', label: 'sign with SigV4', title: 'Sign the request locally',
    body: 'The SDK hashes the request (method, path, headers, body hash) and signs it with a key derived from your secret key, the date, the Region and "s3". The secret itself never leaves your process.',
    code: 'Authorization: AWS4-HMAC-SHA256\n  Credential=(access key ID)/20251120/ap-south-1/s3/aws4_request,\n  SignedHeaders=host;x-amz-content-sha256;x-amz-date,\n  Signature=fe5f80f77d5f…' },
  { from: 'client', to: 'front', label: 'PUT /invoices/42.pdf', title: 'Send it to the regional endpoint',
    body: 'The bucket name is in the host name. The request goes to the bucket\'s Region over HTTPS, or through a VPC gateway endpoint if you have one.',
    code: 'PUT /invoices/42.pdf HTTP/1.1\nHost: acme-invoices.s3.ap-south-1.amazonaws.com\nContent-Type: application/pdf\nContent-Length: 186412' },
  { from: 'front', to: 'auth', label: 'who? allowed?', title: 'Authenticate, then authorize',
    body: 'S3 recomputes the signature and rejects clocks more than 15 minutes off. Then it evaluates the identity policy, the bucket policy, Block Public Access and any org SCPs. An explicit Deny anywhere wins.',
    code: 'principal  role/invoice-api-role\naction     s3:PutObject\nresource   arn:aws:s3:::acme-invoices/invoices/42.pdf\nresult     Allow' },
  { from: 'front', to: 'kms', label: 'GenerateDataKey', title: 'Encrypt the bytes',
    body: 'Every new object is encrypted at rest. The default, SSE-S3, needs no extra call. This bucket uses SSE-KMS, so S3 asks KMS for a data key, and the caller needs kms:GenerateDataKey. A Bucket Key cuts these calls sharply.',
    code: 'x-amz-server-side-encryption: aws:kms\nx-amz-server-side-encryption-aws-kms-key-id: alias/invoices\nx-amz-server-side-encryption-bucket-key-enabled: true' },
  { from: 'front', to: 'store', label: 'write across AZs', title: 'Store it redundantly',
    body: 'In STANDARD, the object is stored across at least three Availability Zones before S3 answers. That is where the 99.999999999% (11 nines) durability figure comes from.',
    code: 'storage class   STANDARD\nversionId       3HL4kqtJlcpXroDTDmJ+rmSpXd3dIbrHY\nAZs             apse1-az1, az2, az3' },
  { from: 'front', to: 'client', label: '200 OK + ETag', title: 'Reply, strongly consistent',
    body: 'S3 returns 200 with the ETag and version ID. Since December 2020 every read after a successful write sees it: GET, HEAD and LIST, with no delay.',
    code: 'HTTP/1.1 200 OK\nETag: "7f3c1e0a92b84d55a1c06e2b9d4f8a31"\nx-amz-version-id: 3HL4kqtJlcpXroDTDmJ+rmSpXd3dIbrHY\nx-amz-server-side-encryption: aws:kms' },
  { from: 'front', to: 'events', label: 's3:ObjectCreated:Put', title: 'Fire the event',
    body: 'If the bucket has a matching notification, S3 sends an event, usually within seconds. Delivery is at least once and not ordered, so the handler must cope with duplicates.',
    code: '{ "eventName": "ObjectCreated:Put",\n  "s3": { "bucket": { "name": "acme-invoices" },\n         "object": { "key": "invoices/42.pdf", "size": 186412 } } }' },
]

const Encryption = (
  <div className="deep-card">
    <h4>Encryption at rest</h4>
    <table className="tbl">
      <thead><tr><th>Type</th><th>Who holds the key</th><th>Good for</th></tr></thead>
      <tbody>
        <tr><td><code>SSE-S3</code></td><td>S3 manages it. Default for every new object since January 2023.</td><td className="muted">Most data. Free, nothing to set up.</td></tr>
        <tr><td><code>SSE-KMS</code></td><td>A KMS key you control, with its own key policy. Every use is logged in CloudTrail.</td><td className="muted">Regulated data, audit trails, revoking access by disabling the key. Costs KMS requests: turn on Bucket Keys.</td></tr>
        <tr><td><code>DSSE-KMS</code></td><td>Two layers of encryption with KMS keys.</td><td className="muted">Rules that require dual-layer encryption.</td></tr>
        <tr><td><code>SSE-C</code></td><td>You send the key with every request. S3 does not store it.</td><td className="muted">Rare. Lose the key, lose the data.</td></tr>
      </tbody>
    </table>
    <p className="deep-note">In transit, add a bucket policy that denies requests where <code>aws:SecureTransport</code> is false, so plain HTTP is refused.</p>
  </div>
)

const PublicAccess = (
  <div className="deep-card">
    <h4>Keeping it private</h4>
    <div className="roles">
      <div className="role exec">
        <b>Block Public Access</b>
        <small>on for new buckets since April 2023, also settable per account</small>
        <ul><li>BlockPublicAcls / IgnorePublicAcls</li><li>BlockPublicPolicy</li><li>RestrictPublicBuckets</li></ul>
        <em>Overrides any policy or ACL that would make data public</em>
      </div>
      <div className="role task">
        <b>Object Ownership</b>
        <small>default: Bucket owner enforced</small>
        <ul><li>ACLs are disabled</li><li>the bucket owner owns every object</li><li>access comes from policies only</li></ul>
        <em>Requests that try to set an ACL now fail</em>
      </div>
    </div>
    <p className="deep-note">Need a public website or downloads? Keep the bucket private and put <b>CloudFront with Origin Access Control</b> in front, or hand out presigned URLs. Turning off Block Public Access should be a deliberate, reviewed change.</p>
  </div>
)

const Replication = (
  <div className="deep-card">
    <h4>Replication</h4>
    <table className="tbl">
      <tbody>
        <tr><td><code>CRR</code></td><td>Cross-Region: copies new objects to a bucket in another Region.</td><td className="muted">Disaster recovery, lower latency elsewhere, compliance.</td></tr>
        <tr><td><code>SRR</code></td><td>Same-Region: copies to another bucket in the same Region.</td><td className="muted">Log aggregation, a copy in another account.</td></tr>
        <tr><td><code>RTC</code></td><td>Replication Time Control: 99.99% of objects within 15 minutes, with metrics.</td><td className="muted">When you need a time guarantee.</td></tr>
      </tbody>
    </table>
    <p className="deep-note">Both buckets need versioning on. Only objects written after the rule exists are copied: use <b>Batch Replication</b> for older ones. Delete markers are only copied if you turn that on, and deletes of a specific version are never replicated, which protects the copy from a bad delete.</p>
  </div>
)

const TABS = [
  { id: 'classes', t: 'Storage classes', q: 'What does it cost?', el: <StorageClasses /> },
  { id: 'enc', t: 'Encryption', q: 'Who holds the key?', el: Encryption },
  { id: 'public', t: 'Public access', q: 'How does it stay private?', el: PublicAccess },
  { id: 'multipart', t: 'Big uploads', q: 'How do 5 TB files work?', el: <Multipart /> },
  { id: 'rate', t: 'Request rate', q: 'How fast can it go?', el: <Throughput /> },
  { id: 'repl', t: 'Replication', q: 'A copy somewhere else?', el: Replication },
]

const DEBUG = [
  { s: '403 AccessDenied, but my bucket policy says "Principal": "*"', c: 'Block Public Access is on (the default for new buckets). It ignores or blocks policies that grant public access.', f: 'Don\'t make the bucket public. Serve it through CloudFront with Origin Access Control, or use presigned URLs. If it truly must be public, turn off the relevant Block Public Access settings at both the account and the bucket level.', who: ['bpa', 'policy'] },
  { s: '403 instead of 404 for a key that does not exist', c: 'Without s3:ListBucket, S3 won\'t tell you whether a key exists, so a missing key returns 403.', f: 'Grant s3:ListBucket on the bucket ARN (arn:aws:s3:::acme-invoices, without /*). Object actions go on arn:aws:s3:::acme-invoices/*.', who: ['role', 'policy'] },
  { s: 'Browser: "blocked by CORS policy" on upload', c: 'The bucket has no CORS rule for this origin, method or header, so the preflight OPTIONS request fails.', f: 'Add a CORSRule: AllowedOrigins https://app.example.com, AllowedMethods PUT, AllowedHeaders content-type. Add ExposeHeaders ETag for multipart uploads from the browser.', who: ['cors', 'bucket'] },
  { s: 'Presigned URL fails early: "ExpiredToken" or "Request has expired"', c: 'Either X-Amz-Expires has passed, or the URL was signed with temporary credentials (a role session) that expired first. The URL never outlives the credentials that signed it.', f: 'Generate URLs on demand with short expiries. For long-lived links, sign with credentials that last long enough (max 7 days with SigV4).', who: ['presign', 'role'] },
  { s: 'AccessDenied on GetObject, but the role has s3:GetObject', c: 'The object is SSE-KMS encrypted and the role lacks kms:Decrypt, or the KMS key policy doesn\'t allow it.', f: 'Allow kms:Decrypt (downloads) and kms:GenerateDataKey (uploads) on that key, in the role policy and the key policy.', who: ['kms', 'object'] },
  { s: '503 SlowDown during a traffic spike', c: 'Requests to one prefix exceeded what S3 had scaled to so far (at least 3,500 writes / 5,500 reads per second per prefix).', f: 'Retry with exponential backoff (the SDKs do). Spread keys across more prefixes. Cache hot reads with CloudFront.', who: ['endpoint', 'object'] },
  { s: 'The bill keeps growing after we deleted files', c: 'Versioning is on, so DELETE only added delete markers and the old versions are still stored. Abandoned multipart uploads also cost money.', f: 'Add lifecycle rules: NoncurrentVersionExpiration, ExpiredObjectDeleteMarker, and AbortIncompleteMultipartUpload.', who: ['version', 'lifecycle'] },
]

const QUIZ = [
  { q: 'Versioning is enabled. You DELETE report.pdf without a version ID. What happens?', o: ['The object and all its versions are removed', 'S3 adds a delete marker. Old versions stay, and still cost money', 'Nothing: versioned objects cannot be deleted'], a: 1, why: 'A plain DELETE on a versioned bucket only stacks a delete marker on top. Only DELETE with a versionId removes a version for good.', ch: 'play' },
  { q: 'Nobody ever created "invoices/2025/". Why does the console show it as a folder?', o: ['S3 creates directories automatically', 'It lists with delimiter "/" and shows the CommonPrefixes', 'It reads a hidden index file'], a: 1, why: 'Keys are flat. Listing with a delimiter groups keys that share a prefix up to the next "/", and the console draws those as folders.', ch: 'keys' },
  { q: 'Right after a PUT returns 200, another client GETs the same key. What does it get?', o: ['Maybe the old version for a few seconds', 'The new version. S3 is strongly consistent', 'A 404 until replication finishes'], a: 1, why: 'Since December 2020, S3 gives strong read-after-write consistency for all GET, HEAD and LIST requests.', ch: 'put' },
  { q: 'Your role has s3:GetObject. Missing keys return 403, not 404. Why?', o: ['Block Public Access is on', 'The role lacks s3:ListBucket on the bucket', 'The objects are in GLACIER'], a: 1, why: 'Without ListBucket, S3 hides whether a key exists, so "not found" comes back as 403.', ch: 'debug' },
  { q: 'An ECS task role signs a presigned URL with a 7-day expiry. When does it stop working?', o: ['After 7 days', 'When the role session that signed it expires, which can be much sooner', 'Never, until revoked'], a: 1, why: 'A presigned URL carries the signer\'s credentials. Temporary credentials expire with their session, and the URL dies with them.', ch: 'links' },
]

const CHAIN = WHY.map((w, i) => ({ t: w.t, c: w.c, why: w.n, join: ['holds', 'kept as a', 'priced by a', 'guarded by a', 'shared with a'][i] }))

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
        <p>A <b>bucket</b> holds <b>objects</b> under flat <b>keys</b>. <b>Versions</b> keep old copies, <b>storage classes</b> set the price, <b>policies</b> decide who gets in, and <b>presigned URLs</b> let a browser in for one action.</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Warehouse" /></Chapter>
      <Chapter id="keys"><Keys /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="bucket" /></Chapter>
      <Chapter id="put"><Stepper lanes={LANES} steps={STEPS} /></Chapter>
      <Chapter id="play"><Versioning /></Chapter>
      <Chapter id="deep"><Tabs tabs={TABS} label="S3 production settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
