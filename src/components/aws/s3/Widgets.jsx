'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Seg } from '../kit'

/* ------------------------------------------------------------------ */
/* Keys: a flat namespace, grouped by prefix + delimiter                */
/* ------------------------------------------------------------------ */

const KEYS = [
  'avatars/u42.png',
  'index.html',
  'invoices/2025/01/inv-001.pdf',
  'invoices/2025/01/inv-002.pdf',
  'invoices/2025/02/inv-003.pdf',
  'invoices/README.txt',
  'logs/alb/2025-11-20.log.gz',
  'logs/app/2025-11-19.log',
  'logs/app/2025-11-20.log',
]

function listV2(prefix, delim) {
  const contents = [], common = []
  KEYS.forEach((k) => {
    if (!k.startsWith(prefix)) return
    const rest = k.slice(prefix.length)
    const i = delim ? rest.indexOf(delim) : -1
    if (i >= 0) {
      const cp = prefix + rest.slice(0, i + 1)
      if (!common.includes(cp)) common.push(cp)
    } else contents.push(k)
  })
  return { contents, common }
}

export function Keys() {
  const [prefix, setPrefix] = useState('')
  const [delim, setDelim] = useState('/')
  const { contents, common } = listV2(prefix, delim)
  const crumbs = prefix.split('/').filter(Boolean)
  const query = `GET /?list-type=2${prefix ? `&prefix=${prefix}` : ''}${delim ? `&delimiter=${encodeURIComponent(delim)}` : ''}`

  return (
    <div className="s3-keys">
      <div className="s3-keys-ctl">
        <label><span>prefix</span>
          <input value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="(empty = whole bucket)" spellCheck={false} />
        </label>
        <label><span>delimiter</span>
          <Seg options={[{ v: '/', l: '"/"' }, { v: '', l: 'none' }]} value={delim} onChange={setDelim} label="delimiter" />
        </label>
        {prefix && <button className="s3-btn ghost" onClick={() => setPrefix('')}>clear</button>}
      </div>

      <div className="s3-keys-grid">
        <div className="s3-panel">
          <div className="s3-ptitle">What is actually stored <em>· {KEYS.length} objects, one flat list</em></div>
          <ul className="s3-flat">
            {KEYS.map((k) => {
              const hit = k.startsWith(prefix)
              const asContent = contents.includes(k)
              return (
                <li key={k} className={hit ? (asContent ? 'hit' : 'grouped') : 'miss'}>
                  {hit && prefix ? <><i>{prefix}</i>{k.slice(prefix.length)}</> : k}
                </li>
              )
            })}
          </ul>
          <p className="s3-note">The slashes are just characters in the key. There is no directory to create, rename or lock.</p>
        </div>

        <div className="s3-panel">
          <div className="s3-ptitle">What ListObjectsV2 returns</div>
          <code className="s3-req">{query}</code>
          <div className="s3-crumbs">
            <button onClick={() => setPrefix('')}>acme-invoices</button>
            {crumbs.map((c, i) => (
              <span key={i}> / <button onClick={() => setPrefix(crumbs.slice(0, i + 1).join('/') + '/')}>{c}</button></span>
            ))}
          </div>
          <div className="s3-sub">CommonPrefixes <em>(what the console draws as folders)</em></div>
          <div className="s3-list">
            <AnimatePresence initial={false}>
              {common.map((c) => (
                <motion.button layout key={c} className="s3-folder" onClick={() => setPrefix(c)} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                  📁 {c.slice(prefix.length)} <small>open →</small>
                </motion.button>
              ))}
            </AnimatePresence>
            {common.length === 0 && <span className="s3-none">none{delim ? '' : ' (no delimiter, so nothing is grouped)'}</span>}
          </div>
          <div className="s3-sub">Contents <em>(real objects)</em></div>
          <div className="s3-list">
            {contents.map((k) => <div key={k} className="s3-file">📄 {k.slice(prefix.length) || k}<small>{k}</small></div>)}
            {contents.length === 0 && <span className="s3-none">none</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Versioning playground                                               */
/* ------------------------------------------------------------------ */

const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
const mkId = (n) => Array.from({ length: 8 }, (_, i) => ID_CHARS[(n * 7919 + i * 104729 + i * i * 31) % ID_CHARS.length]).join('')
const KEY = 'report.pdf'

const MODES = { off: 'Never enabled', enabled: 'Enabled', suspended: 'Suspended' }

const initial = { mode: 'off', everOn: false, stack: [], n: 0, draft: 0, last: null, log: [] }

function apply(s, a) {
  const res = (req, status, lines, note) => ({ req, status, lines, note })
  let { stack, n, draft } = s
  let last
  const nullFree = () => stack.filter((v) => v.id !== 'null')

  if (a.type === 'mode') {
    return { ...s, mode: a.mode, everOn: s.everOn || a.mode === 'enabled', last: res(`PUT /?versioning  Status=${a.mode === 'enabled' ? 'Enabled' : 'Suspended'}`, '200 OK', [], a.mode === 'enabled' ? 'From now on every write gets its own version ID.' : 'Existing versions stay. New writes get version ID "null", replacing any older "null" version.') }
  }
  if (a.type === 'put') {
    draft += 1
    n += 1
    const id = s.mode === 'enabled' ? mkId(n) : 'null'
    if (s.mode !== 'enabled') stack = nullFree()
    stack = [{ uid: n, id, kind: 'obj', body: `draft ${draft}`, size: 120 + draft * 8 }, ...stack]
    last = res(`PUT /${KEY}`, '200 OK', [`ETag: "${mkId(n + 50).toLowerCase()}…"`, ...(s.mode === 'off' ? [] : [`x-amz-version-id: ${id}`])],
      s.mode === 'off' ? 'No versioning: the old bytes are gone for good.' : s.mode === 'enabled' ? 'New version on top. The old ones are still there.' : 'Suspended: replaced the old "null" version, kept the others.')
  }
  if (a.type === 'delete') {
    n += 1
    if (s.mode === 'off') {
      const had = stack.length > 0
      stack = []
      last = res(`DELETE /${KEY}`, '204 No Content', [], had ? 'Deleted permanently. Nothing to restore.' : 'Nothing was there. S3 still says 204.')
    } else {
      const id = s.mode === 'enabled' ? mkId(n) : 'null'
      if (s.mode === 'suspended') stack = nullFree()
      stack = [{ uid: n, id, kind: 'marker' }, ...stack]
      last = res(`DELETE /${KEY}`, '204 No Content', ['x-amz-delete-marker: true', `x-amz-version-id: ${id}`], 'Nothing was erased. A delete marker now sits on top, so GET returns 404.')
    }
  }
  if (a.type === 'get') {
    const top = stack[0]
    if (!top) last = res(`GET /${KEY}`, '404 Not Found', ['<Code>NoSuchKey</Code>'], 'No versions at all.')
    else if (top.kind === 'marker') last = res(`GET /${KEY}`, '404 Not Found', ['x-amz-delete-marker: true', `x-amz-version-id: ${top.id}`], 'The current version is a delete marker. Older versions are still there, ask for them by ID.')
    else last = res(`GET /${KEY}`, '200 OK', [`x-amz-version-id: ${top.id}`, `body: "${top.body}"`], 'You get the current (top) version.')
  }
  if (a.type === 'getv') {
    const v = stack.find((x) => x.uid === a.uid)
    last = v.kind === 'marker'
      ? res(`GET /${KEY}?versionId=${v.id}`, '405 Method Not Allowed', ['x-amz-delete-marker: true'], 'A delete marker has no body.')
      : res(`GET /${KEY}?versionId=${v.id}`, '200 OK', [`body: "${v.body}"`], v === stack[0] ? 'This is the current version.' : 'An old version, still fully readable.')
  }
  if (a.type === 'delv') {
    const v = stack.find((x) => x.uid === a.uid)
    const wasTop = v === stack[0]
    stack = stack.filter((x) => x !== v)
    last = res(`DELETE /${KEY}?versionId=${v.id}`, '204 No Content', v.kind === 'marker' ? ['x-amz-delete-marker: true'] : [],
      v.kind === 'marker' && wasTop ? 'Removed the delete marker. The object is back: GET returns the version underneath.' : 'This version is permanently deleted. Only a delete with a version ID does that.')
  }
  const log = [{ id: s.log.length ? s.log[0].id + 1 : 1, req: last.req, status: last.status }, ...s.log].slice(0, 6)
  return { ...s, stack, n, draft, last, log }
}

export function Versioning() {
  const [s, setS] = useState(initial)
  const act = (a) => setS((x) => apply(x, a))
  const objs = s.stack.filter((v) => v.kind === 'obj')
  const kb = objs.reduce((t, v) => t + v.size, 0)
  const modeOpts = Object.entries(MODES)
    .filter(([k]) => k !== 'off' || !s.everOn)
    .map(([v, l]) => ({ v, l }))

  return (
    <div className="s3-ver">
      <div className="s3-ver-top">
        <label><span>Bucket versioning</span>
          <Seg options={modeOpts} value={s.mode} onChange={(m) => m !== s.mode && act({ type: 'mode', mode: m })} label="Versioning" />
        </label>
        {s.everOn && <em className="s3-hint">Once enabled, versioning can only be suspended, never turned off.</em>}
      </div>

      <div className="s3-ver-grid">
        <div className="s3-panel">
          <div className="s3-ptitle">Request on key <code>{KEY}</code></div>
          <div className="s3-actions">
            <button className="s3-btn put" onClick={() => act({ type: 'put' })}><b>PUT</b><small>upload draft {s.draft + 1}</small></button>
            <button className="s3-btn del" onClick={() => act({ type: 'delete' })}><b>DELETE</b><small>no version ID</small></button>
            <button className="s3-btn get" onClick={() => act({ type: 'get' })}><b>GET</b><small>no version ID</small></button>
          </div>
          <AnimatePresence mode="wait">
            {s.last ? (
              <motion.div key={s.log[0]?.id ?? 'mode' + s.mode} className="s3-resp" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <code className="s3-req">{s.last.req}</code>
                <pre className={s.last.status.startsWith('2') ? 'ok' : 'bad'}>{['HTTP/1.1 ' + s.last.status, ...s.last.lines].join('\n')}</pre>
                <p>{s.last.note}</p>
              </motion.div>
            ) : <p className="s3-note">Start with a PUT, then try DELETE and GET in each versioning mode.</p>}
          </AnimatePresence>
          {s.log.length > 1 && (
            <div className="s3-log">
              {s.log.slice(1).map((l) => <div key={l.id}><code>{l.req}</code><span className={l.status.startsWith('2') ? 'ok' : 'bad'}>{l.status.split(' ')[0]}</span></div>)}
            </div>
          )}
        </div>

        <div className="s3-panel">
          <div className="s3-ptitle">Versions of {KEY} <em>· newest on top</em></div>
          <div className="s3-stack">
            <AnimatePresence initial={false}>
              {s.stack.map((v, i) => (
                <motion.div layout key={v.uid} className={`s3-v ${v.kind} ${i === 0 ? 'top' : ''}`} initial={{ opacity: 0, y: -12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.22 }}>
                  <div className="s3-v-main">
                    <b>{v.kind === 'marker' ? '✕ delete marker' : `📄 "${v.body}"`}</b>
                    <small>versionId <code>{v.id}</code>{v.kind === 'obj' && <> · {v.size} KB</>}{i === 0 && <span className="s3-cur">current</span>}</small>
                  </div>
                  {s.mode !== 'off' || s.everOn ? (
                    <div className="s3-v-act">
                      <button onClick={() => act({ type: 'getv', uid: v.uid })}>GET this</button>
                      <button className="danger" onClick={() => act({ type: 'delv', uid: v.uid })}>delete this version</button>
                    </div>
                  ) : null}
                </motion.div>
              ))}
            </AnimatePresence>
            {s.stack.length === 0 && <div className="s3-none">No versions. GET returns 404 NoSuchKey.</div>}
          </div>
          <div className="s3-bill">Stored and billed: <b>{objs.length}</b> object version{objs.length === 1 ? '' : 's'}, <b>{kb} KB</b>{s.stack.length - objs.length > 0 && <> + {s.stack.length - objs.length} delete marker{s.stack.length - objs.length > 1 ? 's' : ''}</>}</div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Storage classes: storage-only monthly cost                          */
/* ------------------------------------------------------------------ */

const CLASSES = [
  ['STANDARD', 0.023, 'ms', '—', 'none', 'Hot data, anything read often'],
  ['INTELLIGENT_TIERING', 0.023, 'ms', '—', 'none (small monitoring fee)', 'Unknown or changing access'],
  ['STANDARD_IA', 0.0125, 'ms', '30 days', 'per GB read', 'Backups read a few times a year'],
  ['ONEZONE_IA', 0.01, 'ms', '30 days', 'per GB read', 'Re-creatable data. One AZ only'],
  ['GLACIER_IR', 0.004, 'ms', '90 days', 'per GB read', 'Archives that need instant reads'],
  ['GLACIER', 0.0036, 'minutes–12 h', '90 days', 'restore first', 'Archives read rarely'],
  ['DEEP_ARCHIVE', 0.00099, '12–48 h', '180 days', 'restore first', 'Compliance copies, keep for years'],
]

export function StorageClasses() {
  const [tb, setTb] = useState(10)
  const max = CLASSES[0][1] * tb * 1024
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Storage classes <small>storage only, approx. us-east-1 list price</small></h4>
        <Seg options={[1, 10, 100].map((v) => ({ v, l: `${v} TB` }))} value={tb} onChange={setTb} label="Data size" />
      </div>
      <div className="s3-classes">
        {CLASSES.map(([name, price, first, min, fee, use]) => {
          const cost = price * tb * 1024
          return (
            <div key={name} className="s3-class">
              <code>{name}</code>
              <div className="s3-bar"><motion.i animate={{ width: `${Math.max(1, (cost / max) * 100)}%` }} /></div>
              <b>${cost >= 100 ? Math.round(cost).toLocaleString() : cost.toFixed(2)}<small>/mo</small></b>
              <span>{first} first byte · min {min} · {fee}</span>
              <em>{use}</em>
            </div>
          )
        })}
      </div>
      <p className="deep-note">Cheaper storage costs more to read. Requests, retrievals and minimum-duration charges are not included above. A lifecycle rule moves data down the list automatically:</p>
      <code className="deep-code">{'{ "Filter": { "Prefix": "logs/" }, "Transitions": [ { "Days": 30, "StorageClass": "STANDARD_IA" }, { "Days": 90, "StorageClass": "GLACIER" } ], "Expiration": { "Days": 365 }, "NoncurrentVersionExpiration": { "NoncurrentDays": 30 } }'}</code>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Multipart upload math                                               */
/* ------------------------------------------------------------------ */

const SIZES = [{ v: 100, l: '100 MB' }, { v: 5 * 1024, l: '5 GB' }, { v: 50 * 1024, l: '50 GB' }, { v: 5 * 1024 * 1024, l: '5 TB' }]
const PARTS = [{ v: 8, l: '8 MB' }, { v: 64, l: '64 MB' }, { v: 512, l: '512 MB' }]

export function Multipart() {
  const [size, setSize] = useState(50 * 1024)
  const [part, setPart] = useState(64)
  const n = Math.ceil(size / part)
  const tooMany = n > 10000
  const minPart = Math.ceil(size / 10000)
  const fmt = (mb) => (mb >= 1024 * 1024 ? `${(mb / 1024 / 1024).toFixed(0)} TB` : mb >= 1024 ? `${(mb / 1024).toFixed(0)} GB` : `${mb} MB`)
  return (
    <div className="deep-card">
      <h4>Big uploads: multipart</h4>
      <div className="dp-knobs">
        <label><span>file size</span><Seg options={SIZES} value={size} onChange={setSize} label="File size" /></label>
        <label><span>part size</span><Seg options={PARTS} value={part} onChange={setPart} label="Part size" /></label>
      </div>
      <div className="s3-parts">
        {Array.from({ length: Math.min(n, 60) }).map((_, i) => <span key={i} className={tooMany ? 'bad' : ''} />)}
        {n > 60 && <em>… {n.toLocaleString()} parts</em>}
      </div>
      <p className={`dp-verdict ${tooMany ? 'bad' : 'good'}`}>
        {tooMany
          ? `${n.toLocaleString()} parts is over the 10,000-part limit. For ${fmt(size)} use parts of at least ${fmt(minPart)}.`
          : `${n.toLocaleString()} part${n > 1 ? 's' : ''}, uploaded in parallel. A failed part is retried alone, not the whole file.${size > 5 * 1024 ? ' A single PUT could not do this: its limit is 5 GB.' : ''}`}
      </p>
      <p className="deep-note">Rules: parts are 5 MB to 5 GB (the last one can be smaller), at most 10,000 parts, objects up to 5 TB. AWS suggests multipart above about 100 MB. Parts of an upload you never complete or abort are stored and billed, so add a lifecycle rule <code>AbortIncompleteMultipartUpload: 7 days</code>.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Request rate per prefix                                             */
/* ------------------------------------------------------------------ */

export function Throughput() {
  const [p, setP] = useState(1)
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Request rate scales per prefix</h4>
        <Seg options={[1, 4, 16].map((v) => ({ v, l: `${v} prefix${v > 1 ? 'es' : ''}` }))} value={p} onChange={setP} label="Prefixes" />
      </div>
      <div className="s3-rate">
        <div><b>{(3500 * p).toLocaleString()}</b><span>PUT / COPY / POST / DELETE per second</span></div>
        <div><b>{(5500 * p).toLocaleString()}</b><span>GET / HEAD per second</span></div>
      </div>
      <div className="s3-prefixes">
        {Array.from({ length: p }).map((_, i) => <code key={i}>uploads/{i.toString(16)}/…</code>)}
      </div>
      <p className="deep-note">Each prefix supports at least 3,500 writes and 5,500 reads per second, and there is no limit on the number of prefixes. S3 scales up gradually. During a sudden spike you may see <code>503 SlowDown</code>; the SDKs retry with backoff. For read-heavy public content, put CloudFront in front.</p>
    </div>
  )
}
