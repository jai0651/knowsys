'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Chapter, Debug, Module, Quiz, Safe, Seg, Tabs, WhyGrid, focusMap, flash } from '../kit'
import '../aws.css'
import './lambda.css'
import META from '../../../../content/aws/lambda.json'
import LinkMap from '../LinkMap'
import Stepper from '../Stepper'
import Playground from './Playground'
import { COLS, E, INFO, N, TOURS } from './mapData'


const WHY = [
  { n: '1', node: 'alias', t: 'Function, version, alias', c: '#fb923c', is: 'Your code plus settings (runtime, memory, timeout). Publishing freezes it as a numbered version. An alias like "prod" points at one version.', why: 'You need to deploy and roll back without changing every caller. Callers use the alias. You move the alias.', like: 'A recipe, its printed editions, and a "today\'s menu" pointer' },
  { n: '2', node: 'env', t: 'Execution environment', c: '#a5b4fc', is: 'A microVM with your runtime and code loaded. It handles one request at a time, then freezes until the next one.', why: 'Code needs somewhere to run. Creating it is slow (cold start), so Lambda keeps it for reuse.', like: 'One cook at a station' },
  { n: '3', node: 'apigw', t: 'Trigger / event source', c: '#f472b6', is: 'What calls the function: API Gateway, S3, SNS, EventBridge, or a poller reading SQS or a stream.', why: 'Lambda never runs on its own. Something must send it an event.', like: 'The order ticket' },
  { n: '4', node: 'execrole', t: 'Execution role', c: '#f87171', is: 'An IAM role Lambda assumes for your code. Its temporary keys are in the environment.', why: 'Your code calls DynamoDB, S3 and logs. AWS needs to know what it is allowed to touch.', like: 'The cook\'s keycard' },
  { n: '5', node: 'respolicy', t: 'Resource-based policy', c: '#fca5a5', is: 'A policy on the function itself listing who may invoke it, like s3.amazonaws.com from one bucket.', why: 'Other services are not allowed to invoke your function by default.', like: 'The list of who may place orders' },
  { n: '6', node: 'conc', t: 'Concurrency', c: '#22d3ee', is: 'How many environments are busy at once. The account has a pool (1,000 per Region by default). Reserved and provisioned settings carve out slices.', why: 'One noisy function must not starve the others, and you may need some environments ready before traffic hits.', like: 'How many cooks are on shift' },
]

/* ------------------------------------------------------------------ */
/* Chapter 2: three invocation models                                  */
/* ------------------------------------------------------------------ */

const MODELS = [
  {
    id: 'sync', t: 'Synchronous', c: '#f472b6', ex: 'API Gateway · ALB · Function URL · SDK Invoke',
    flow: ['Caller', 'Lambda', 'Function'],
    ok: 'The caller waits and gets the return value as its response.',
    err: 'The error goes straight back to the caller (API Gateway returns 502). Lambda does not retry. The caller decides.',
    who: 'The caller',
  },
  {
    id: 'async', t: 'Asynchronous', c: '#4ade80', ex: 'S3 · SNS · EventBridge · InvocationType=Event',
    flow: ['Caller', 'Internal queue', 'Function', 'Destination'],
    ok: 'Lambda answers 202 right away and queues the event. The function runs shortly after. An on-success destination can receive the result.',
    err: 'Lambda retries 2 more times (configurable 0-2) with backoff, for up to 6 hours. Then the event goes to the on-failure destination or DLQ, or is dropped if none is set.',
    who: 'Lambda',
  },
  {
    id: 'poll', t: 'Poll-based', c: '#fbbf24', ex: 'SQS · Kinesis · DynamoDB Streams · Kafka',
    flow: ['Queue / stream', 'Poller (ESM)', 'Function'],
    ok: 'A Lambda-run poller reads a batch and invokes the function synchronously. On success the poller deletes the messages (SQS) or moves the checkpoint (streams).',
    err: 'SQS: the batch reappears after the visibility timeout and is retried until maxReceiveCount, then the queue\'s DLQ. Streams: the shard is blocked and retried until success, expiry or your retry limit.',
    who: 'The poller (event source mapping)',
  },
]

function Models() {
  const [mode, setMode] = useState('ok')
  return (
    <div className="lam-models-wrap">
      <div className="lam-models-bar">
        <span>The function…</span>
        <Seg options={[{ v: 'ok', l: '✓ succeeds' }, { v: 'err', l: '✗ throws an error' }]} value={mode} onChange={setMode} label="Outcome" />
      </div>
      <div className="lam-models">
        {MODELS.map((m) => (
          <article key={m.id} className={`lam-model ${mode}`} style={{ '--c': m.c }}>
            <h4>{m.t}</h4>
            <small>{m.ex}</small>
            <div className="lam-flow">
              {m.flow.map((f, i) => (
                <div key={f} className="lam-flow-row">
                  <span className={`lam-chip ${mode === 'err' && i === m.flow.length - (m.id === 'async' ? 2 : 1) ? 'fail' : ''} ${m.id === 'async' && i === 3 ? (mode === 'err' ? 'lit' : 'opt') : ''}`}>{f}</span>
                  {i < m.flow.length - 1 && <span className={`lam-arrow ${mode}`}><i /></span>}
                </div>
              ))}
              {m.id === 'sync' && mode === 'err' && <span className="lam-back">← error returned to caller</span>}
              {m.id === 'async' && mode === 'err' && <span className="lam-back">↻ retry ×2, then →</span>}
              {m.id === 'poll' && mode === 'err' && <span className="lam-back">↺ back to the queue after visibility timeout</span>}
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={mode} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {mode === 'ok' ? m.ok : m.err}
              </motion.p>
            </AnimatePresence>
            <div className="lam-who"><span>Who retries?</span><b>{m.id === 'sync' ? 'The caller (or nobody)' : m.who}</b></div>
          </article>
        ))}
      </div>
      <p className="deep-note lam-center">All three can deliver the same event more than once. Write handlers that are safe to run twice (idempotent).</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 4: cold start                                               */
/* ------------------------------------------------------------------ */

const LANES = [
  { id: 'caller', name: 'Caller', sub: 'API Gateway', c: '#f472b6' },
  { id: 'svc', name: 'Lambda service', sub: 'front end + router', c: '#fb923c' },
  { id: 'worker', name: 'Worker host', sub: 'placement', c: '#f59e0b' },
  { id: 'store', name: 'Code storage', sub: 'S3 zip / ECR image', c: '#94a3b8' },
  { id: 'env', name: 'Environment', sub: 'microVM + runtime', c: '#a5b4fc' },
  { id: 'code', name: 'Your code', sub: 'init + handler', c: '#4ade80' },
]
const STATUSES = ['REQUEST', 'INIT (cold)', 'INVOKE', 'WARM']
const STEPS = [
  { from: 'caller', to: 'svc', label: 'Invoke orders-api:prod', status: 0, title: 'A request arrives', body: 'API Gateway invokes the alias prod. Lambda resolves it to version 12 and checks the resource policy and concurrency limit.', code: 'POST /orders → Invoke(orders-api:prod)\nconcurrency in use: 3 / limit 1000' },
  { from: 'svc', to: 'svc', label: 'free env for v12? none', status: 0, title: 'No free environment', body: 'All 3 existing environments for version 12 are busy. Each handles one request at a time, so Lambda needs a new one. This is a cold start.', code: 'env-a busy · env-b busy · env-c busy\n→ create env-d' },
  { from: 'svc', to: 'worker', label: 'create microVM', status: 1, title: 'Create a microVM', body: 'Lambda picks a worker host and starts a Firecracker microVM with the memory you configured. CPU is allocated in proportion to memory.', code: 'MemorySize 1024 MB → ~0.58 vCPU\narch arm64' },
  { from: 'worker', to: 'store', label: 'download code + layers', status: 1, title: 'Download the code', body: 'The deployment package and layers are fetched and unpacked (code into /var/task, layers into /opt). Bigger packages take longer. Container images are cached in chunks.', code: 'function.zip 14 MB · layer shared-libs:4\n→ /var/task, /opt' },
  { from: 'worker', to: 'env', label: 'start runtime + extensions', status: 1, title: 'Start the runtime', body: 'The runtime (for example Node.js 20) boots inside the environment, along with any extensions such as a monitoring agent.', code: 'runtime nodejs20.x  START\nextensions: 1' },
  { from: 'env', to: 'code', label: 'run init code', status: 1, title: 'Run your code outside the handler', body: 'Everything at the top level of your file runs once: imports, SDK clients, DB connections, loading config. This is the part you control. The init phase may take up to 10 seconds.', code: "import { DynamoDBClient } from '@aws-sdk/client-dynamodb'\nconst db = new DynamoDBClient({})   // runs once" },
  { from: 'env', to: 'code', label: 'handler(event, context)', status: 2, title: 'Invoke the handler', body: 'Now the handler runs with the event. It uses the db client created during init. Credentials for the execution role are already in the environment variables.', code: 'export const handler = async (event) => {\n  await db.send(new PutItemCommand(...))\n}' },
  { from: 'code', to: 'caller', label: 'return { statusCode: 201 }', status: 2, title: 'Response goes back', body: 'The return value travels back to API Gateway as the HTTP response. The REPORT line shows the cold start cost as Init Duration.', code: 'REPORT Duration: 84 ms  Billed Duration: 85 ms\nMemory Size: 1024 MB  Max Memory Used: 98 MB\nInit Duration: 412 ms' },
  { from: 'env', to: 'env', label: 'frozen, kept warm', status: 3, title: 'The environment is frozen, not destroyed', body: 'Between requests the process is paused. Lambda keeps the environment for a while (typically minutes, never guaranteed) so it can be reused.', code: 'env-d  idle (frozen)\nglobals, db connection, /tmp kept' },
  { from: 'caller', to: 'env', label: 'next request → warm', status: 3, title: 'The next request reuses it', body: 'The next invoke finds env-d free. No microVM, no download, no init: only the handler runs. This is a warm start, and it is why init code belongs outside the handler.', code: 'REPORT Duration: 21 ms  Billed Duration: 22 ms\n(no Init Duration line)' },
]

/* ------------------------------------------------------------------ */
/* Chapter 6: production settings                                      */
/* ------------------------------------------------------------------ */

function MemoryCost() {
  const [mem, setMem] = useState(1024)
  const rows = [128, 512, 1024, 1769, 3008, 10240]
  const vcpu = (m) => Math.min(6, m / 1769)
  const perMs = (m) => (m / 1024) * 0.0000166667 / 1000
  return (
    <div className="deep-card">
      <div className="deep-head">
        <h4>Memory buys CPU</h4>
        <Seg options={rows.map((r) => ({ v: r, l: `${r}` }))} value={mem} onChange={setMem} label="Memory in MB" />
      </div>
      <div className="lam-mem">
        <div><span>memory</span><b>{mem.toLocaleString()} MB</b></div>
        <div><span>≈ vCPU</span><b>{vcpu(mem).toFixed(2)}</b></div>
        <div><span>price per ms</span><b>${(perMs(mem) * 1e9).toFixed(1)}<small> per billion ms</small></b></div>
        <div><span>single-threaded job (1 s at 1,769 MB)</span><b>{Math.round(1000 * Math.max(1, 1769 / mem))} ms<small> · ${(perMs(mem) * 1000 * Math.max(1, 1769 / mem) * 1e6).toFixed(0)} per million</small></b></div>
      </div>
      <p className="deep-note">You only choose memory (128 MB to 10,240 MB). CPU comes with it: about one full vCPU at 1,769 MB, up to 6 vCPU at 10,240 MB. You pay per GB-second, so doubling memory doubles the price per ms. If the work is CPU-bound and gets twice as fast, the bill stays the same and latency halves. Single-threaded code stops getting faster above one vCPU. Measure with AWS Lambda Power Tuning instead of guessing.</p>
    </div>
  )
}

const TIMEOUTS = [
  ['Function timeout', '3 s default, 900 s (15 min) max', 'Killed mid-run: "Task timed out after 6.00 seconds".'],
  ['Init phase', 'up to 10 s', 'If init runs longer, it is retried as part of the first invoke and counts toward the timeout.'],
  ['API Gateway (REST) integration', '29 s default', 'Client gets 504 even if the function keeps running.'],
  ['SQS visibility timeout', 'set ≥ 6× function timeout', 'Too short: a message reappears while still being processed and runs twice.'],
  ['Async max event age', '60 s to 6 h (default 6 h)', 'Older events are sent to the on-failure destination or dropped.'],
]

const COLD = [
  ['What it does', 'Keeps N environments initialized and waiting, all the time', 'Snapshots an initialized environment when you publish a version, then restores from it'],
  ['Runtimes', 'All', 'Java 11+, Python 3.12+, .NET 8+'],
  ['Cost', 'Hourly charge per environment, even if idle', 'No extra charge for Java. Caching and restore charges for Python and .NET'],
  ['Set on', 'An alias or version', 'Function, applies to published versions'],
  ['Watch out', 'Above N, requests cold-start as usual', 'Unique values or connections made during init are cloned into every restore. Re-create them after restore'],
]

const NETWORK = [
  ['Not in a VPC (default)', 'Reaches the internet and public AWS endpoints. Cannot reach private resources like RDS in your VPC.'],
  ['In a VPC, private subnet + NAT', 'Reaches private resources and, through the NAT Gateway, the internet. The usual production setup.'],
  ['In a VPC, no NAT', 'Reaches private resources only. Calls to S3, DynamoDB or external APIs hang until timeout, unless you add VPC endpoints.'],
  ['In a VPC, public subnet', 'Does not help. Lambda ENIs never get a public IP, so there is still no internet access.'],
]

const SQS_SETTINGS = [
  ['BatchSize', '1-10,000 (standard), 1-10 (FIFO)', 'Bigger batches = fewer invokes, but one bad message can fail the batch.'],
  ['MaximumBatchingWindowInSeconds', '0-300 s', 'Wait to fill a batch. Needed for batches above 10.'],
  ['ReportBatchItemFailures', 'return { batchItemFailures: [...] }', 'Only the failed messages go back to the queue, not the whole batch.'],
  ['Visibility timeout (on the queue)', '≥ 6× function timeout', 'Gives Lambda time to retry throttled batches without double delivery.'],
  ['maxReceiveCount + DLQ (on the queue)', 'e.g. 5 → orders-dlq', 'Poison messages stop being retried forever.'],
  ['ScalingConfig.MaximumConcurrency', '2-1,000', 'Caps concurrent batches for this queue without using reserved concurrency.'],
]

const tbl = (head, rows) => (
  <table className="tbl">
    {head && <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>}
    <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={i === 0 ? '' : i === r.length - 1 && r.length > 2 ? 'muted' : ''}>{i === 0 ? <code>{c}</code> : c}</td>)}</tr>)}</tbody>
  </table>
)

const TABS = [
  { id: 'mem', t: 'Memory & cost', q: 'How much CPU do I get?', el: <MemoryCost /> },
  { id: 'time', t: 'Timeouts', q: 'Which clock runs out first?', el: <div className="deep-card"><h4>The timeouts that matter</h4>{tbl(null, TIMEOUTS)}</div> },
  { id: 'cold', t: 'Cold starts', q: 'Provisioned or SnapStart?', el: <div className="deep-card"><h4>Two ways to hide init time</h4>{tbl(['', 'Provisioned concurrency', 'SnapStart'], COLD)}<p className="deep-note">Cheaper first steps: a smaller package, fewer dependencies, lazy-loading rarely used modules, and arm64. Cold starts are usually well under 1% of invokes for steady traffic. They matter most for spiky, latency-sensitive APIs.</p></div> },
  { id: 'vpc', t: 'VPC networking', q: 'Why can\'t it reach the internet?', el: <div className="deep-card"><h4>Where your function can reach</h4>{tbl(null, NETWORK)}<p className="deep-note">When you attach a function to a VPC, Lambda creates Hyperplane ENIs in your subnets, shared by every environment with the same subnet and security group. This happens when you configure the function, not on each cold start. The execution role needs the ec2 network interface permissions (AWSLambdaVPCAccessExecutionRole).</p></div> },
  { id: 'sqs', t: 'SQS tuning', q: 'Batches, failures, duplicates', el: <div className="deep-card"><h4>Event source mapping for SQS</h4>{tbl(null, SQS_SETTINGS)}</div> },
  { id: 'async', t: 'Async retries', q: 'Where do failed events go?', el: (
    <div className="deep-card"><h4>Asynchronous invocation settings</h4>
      <div className="lam-async">
        {['Event arrives', 'Internal queue', 'Attempt 1', 'Retry 1 (~1 min)', 'Retry 2 (~2 min)', 'On-failure destination'].map((s, i) => (
          <span key={s} className={i === 5 ? 'end' : i >= 2 ? 'try' : ''}>{s}</span>
        ))}
      </div>
      <p className="deep-note"><b>MaximumRetryAttempts</b> 0-2 (default 2). <b>MaximumEventAgeInSeconds</b> 60 s to 6 h. Throttled events and system errors are retried with backoff until the max age. <b>Destinations</b> (SQS, SNS, EventBridge or another function) get the event plus the error and response details. A <b>DLQ</b> is the older option: failure only, event only. Prefer destinations.</p>
    </div>) },
]

/* ------------------------------------------------------------------ */
/* Chapter 7, 8                                                        */
/* ------------------------------------------------------------------ */

const DEBUG = [
  { s: 'Task timed out after 6.00 seconds', c: 'The handler ran past the function timeout. Often a network call that hangs: no NAT, a missing VPC endpoint, or a slow downstream.', f: 'Check where time goes (X-Ray or logs). Fix network access before raising the timeout. Set SDK client timeouts shorter than the function timeout.', who: ['func', 'eni'] },
  { s: 'Rate exceeded / 429 TooManyRequestsException', c: 'Concurrency limit reached: the function\'s reserved concurrency, or the account pool shared by every function in the Region.', f: 'Look at the ConcurrentExecutions and Throttles metrics. Raise reserved concurrency, cut duration, request a quota increase, or buffer with SQS.', who: ['conc'] },
  { s: 'SQS messages processed twice', c: 'Visibility timeout shorter than processing time, or one failed message made the whole batch retry.', f: 'Set visibility timeout ≥ 6× function timeout. Enable ReportBatchItemFailures. Make the handler idempotent.', who: ['sqs', 'esm'] },
  { s: 'Function in a VPC can\'t reach the internet or AWS APIs', c: 'Lambda ENIs have no public IP. Without a NAT Gateway or VPC endpoints there is no route out.', f: 'Use private subnets whose route table points 0.0.0.0/0 to a NAT Gateway, or add gateway / interface endpoints for S3, DynamoDB and other services.', who: ['eni'] },
  { s: 'S3 upload never triggers the function', c: 'The resource policy doesn\'t allow s3.amazonaws.com (or the SourceArn doesn\'t match), or the prefix / suffix filter excludes the object.', f: 'Check the function\'s resource policy and the bucket\'s notification filters. CloudTrail shows no Invoke at all.', who: ['respolicy', 's3'] },
  { s: 'AccessDeniedException inside the handler', c: 'The function was invoked fine, but the execution role lacks the permission your code needs.', f: 'Add the action to the execution role (not the resource policy). The error message names the role and action.', who: ['execrole', 'ddb'] },
  { s: 'p99 latency spikes, p50 is fine', c: 'Cold starts on new environments: traffic bursts, a deploy (new version = new environments), or a large package.', f: 'Check Init Duration in REPORT lines. Shrink the package, move work out of init, or use provisioned concurrency / SnapStart on the alias.', who: ['env', 'alias'] },
]

const QUIZ = [
  { q: 'Steady traffic of 200 requests per second, each taking 0.5 s. About how many environments are busy?', o: ['2', '100', '400'], a: 1, why: 'Concurrency ≈ rps × duration = 200 × 0.5 = 100. Each environment handles one request at a time.', ch: 'play' },
  { q: 'An S3 upload should invoke your function, but nothing happens and there is no log group activity. Most likely?', o: ['The execution role lacks s3:GetObject', 'The resource-based policy doesn\'t allow S3 to invoke it', 'The function timeout is too short'], a: 1, why: 'If the function never runs, the problem is on the invoke side: the resource policy (or the bucket notification filter). The execution role only matters once the code is running.', ch: 'links' },
  { q: 'An async invocation (from EventBridge) throws an error every time. What happens by default?', o: ['EventBridge retries forever', 'Lambda retries twice more, then sends it to the on-failure destination if one is set', 'The event goes back to the queue after the visibility timeout'], a: 1, why: 'Async invokes are queued by Lambda and retried twice by default. After that the event goes to a destination or DLQ, or is dropped.', ch: 'models' },
  { q: 'Where should you create the DynamoDB client?', o: ['Inside the handler, so each request gets a fresh one', 'Outside the handler, so warm invokes reuse it', 'It doesn\'t matter'], a: 1, why: 'Top-level code runs once per environment during init. Warm invokes skip it and reuse the client and its connections.', ch: 'cold' },
  { q: 'Your function in a private subnet must call an external payment API. What does it need?', o: ['A public IP on the function', 'A route to a NAT Gateway', 'To move it to a public subnet'], a: 1, why: 'Lambda ENIs never get public IPs, even in a public subnet. Outbound internet goes through a NAT Gateway from a private subnet.', ch: 'deep' },
]

const CHAIN = [
          { t: 'Trigger', c: '#f472b6', why: '3', join: 'passes the resource policy and invokes an' },
          { t: 'Alias → version', c: '#fb923c', why: '1', join: 'running in an' },
          { t: 'Execution environment', c: '#a5b4fc', why: '2', join: 'acting as the' },
          { t: 'Execution role', c: '#f87171', why: '4', join: 'counted against' },
          { t: 'Concurrency', c: '#22d3ee', why: '6' },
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
        <p>Something <b>triggers</b> the function. Lambda checks the <b>resource policy</b>, then hands the event to a free <b>execution environment</b>, or creates one (a <b>cold start</b>). The code runs with the <b>execution role</b>. Each busy environment uses one unit of <b>concurrency</b>.</p>
      </div>
      <Chapter id="why"><WhyGrid items={WHY} likeLabel="Kitchen" /></Chapter>
      <Chapter id="models"><Models /></Chapter>
      <Chapter id="links"><LinkMap cols={COLS} nodes={N} edges={E} info={INFO} tours={TOURS} start="alias" /></Chapter>
      <Chapter id="cold"><Stepper lanes={LANES} steps={STEPS} statuses={STATUSES} statusNote="phase" /></Chapter>
      <Chapter id="play">
        <Safe title="The concurrency playground could not start." hint="Everything else on the page still works.">
          <Playground />
        </Safe>
        <p className="deep-note lam-center">Want the map view? <button className="lam-link" onClick={() => focusMap('conc')}>See concurrency in the map →</button></p>
      </Chapter>
      <Chapter id="deep"><Tabs tabs={TABS} label="Lambda production settings" /></Chapter>
      <Chapter id="debug"><Debug items={DEBUG} nodes={N} /></Chapter>
      <Chapter id="quiz"><Quiz items={QUIZ} /></Chapter>
    </Module>
  )
}
