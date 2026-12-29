// S3 resource map: who asks, what checks access, where bytes live, what happens later.
export const COLS = [
  { x: 115, t: 'Who asks' },
  { x: 405, t: 'Access checks' },
  { x: 695, t: 'Storage' },
  { x: 985, t: 'Lifecycle & events' },
]

export const N = {
  browser: { x: 115, y: 110, name: 'Browser', sub: 'app.example.com', c: '#94a3b8' },
  app: { x: 115, y: 230, name: 'Your backend', sub: 'invoice-api', c: '#a5b4fc' },
  role: { x: 115, y: 350, name: 'IAM role', sub: 'invoice-api-role', c: '#a3e635' },
  presign: { x: 115, y: 470, name: 'Presigned URL', sub: 'expires in 300 s', c: '#fbbf24' },
  policy: { x: 405, y: 110, name: 'Bucket policy', sub: 'resource policy (JSON)', c: '#f87171' },
  bpa: { x: 405, y: 230, name: 'Block Public Access', sub: 'all 4 settings ON', c: '#fb7185' },
  ownership: { x: 405, y: 350, name: 'Object Ownership', sub: 'ACLs disabled', c: '#fda4af' },
  kms: { x: 405, y: 470, name: 'KMS key', sub: 'alias/invoices', c: '#c084fc' },
  endpoint: { x: 695, y: 80, name: 'S3 endpoint', sub: 's3.ap-south-1', c: '#38bdf8' },
  bucket: { x: 695, y: 190, name: 'Bucket', sub: 'acme-invoices', c: '#4ade80' },
  object: { x: 695, y: 300, name: 'Object', sub: 'invoices/42.pdf', c: '#86efac' },
  version: { x: 695, y: 410, name: 'Versions', sub: '3 versions + 1 marker', c: '#2dd4bf' },
  cors: { x: 695, y: 520, name: 'CORS rules', sub: 'PUT from app origin', c: '#7dd3fc' },
  lifecycle: { x: 985, y: 110, name: 'Lifecycle rule', sub: 'prefix logs/', c: '#22d3ee' },
  sclass: { x: 985, y: 230, name: 'Storage class', sub: 'STANDARD → GLACIER', c: '#67e8f9' },
  events: { x: 985, y: 350, name: 'Event notification', sub: 's3:ObjectCreated:*', c: '#fb923c' },
  consumer: { x: 985, y: 470, name: 'Lambda / SQS', sub: 'make-thumbnail', c: '#fdba74' },
}

export const E = [
  ['browser', 'app', 'POST /uploads (ask for URL)'],
  ['app', 'role', 'creds from instance/task role'],
  ['app', 'presign', 'presign PutObject, 300 s'],
  ['presign', 'role', 'X-Amz-Credential: role keys'],
  ['browser', 'endpoint', 'PUT to the presigned URL'],
  ['endpoint', 'bucket', 'Host: acme-invoices.s3…'],
  ['bucket', 'cors', 'CORSConfiguration'],
  ['bucket', 'object', 'key invoices/42.pdf'],
  ['object', 'version', 'x-amz-version-id'],
  ['role', 'object', 'Allow s3:GetObject invoices/*'],
  ['bucket', 'policy', 'Policy'],
  ['policy', 'role', 'Principal: role ARN'],
  ['bucket', 'bpa', 'PublicAccessBlock'],
  ['bpa', 'policy', 'BlockPublicPolicy'],
  ['bucket', 'ownership', 'OwnershipControls'],
  ['bucket', 'kms', 'default SSE-KMS key'],
  ['object', 'kms', 'aws-kms-key-id header'],
  ['bucket', 'lifecycle', 'LifecycleConfiguration'],
  ['lifecycle', 'sclass', 'Transition: 90 d → GLACIER'],
  ['object', 'sclass', 'x-amz-storage-class'],
  ['bucket', 'events', 'NotificationConfiguration'],
  ['events', 'consumer', 'LambdaFunctionArn'],
]

export const INFO = {
  browser: {
    who: 'Your user. Holds no AWS credentials.',
    what: 'Runs your web page. To upload or download private files it needs a presigned URL from your backend, plus a CORS rule on the bucket because the page and S3 are different origins.',
    fields: [['origin', 'https://app.example.com'], ['AWS keys', 'none, ever'], ['talks to S3', 'only via presigned URLs']],
  },
  app: {
    who: 'Your code, running on EC2, ECS or Lambda.',
    what: 'Uses the AWS SDK. The SDK picks up temporary credentials from the role automatically and signs every request with SigV4.',
    fields: [['SDK call', 's3.putObject / getSignedUrl'], ['credentials', 'role session, auto-refreshed'], ['region', 'ap-south-1']],
  },
  role: {
    who: 'You create it. The service your code runs on assumes it.',
    what: 'Its identity policy says what the code may do in S3. In the same account, an Allow here or in the bucket policy is enough, unless something explicitly denies.',
    fields: [['Allow', 's3:GetObject, s3:PutObject on acme-invoices/invoices/*'], ['Allow', 's3:ListBucket on acme-invoices'], ['session length', '1-12 h (role setting)']],
  },
  presign: {
    who: 'Created by your backend. No call to AWS is needed.',
    what: 'A normal S3 request, signed in advance, with the signature in the query string. Whoever holds the URL can do that one action on that one key until it expires.',
    fields: [['X-Amz-Expires', '300 (max 604800 = 7 days)'], ['X-Amz-Credential', 'ASIA…/20251120/ap-south-1/s3/aws4_request'], ['real limit', 'dies when the signing session expires'], ['permissions', 'those of the signer, at request time']],
  },
  policy: {
    who: 'You attach it to the bucket.',
    what: 'A resource policy: who (Principal) may do what (Action) on which keys (Resource). Needed for cross-account access. An explicit Deny here beats every Allow.',
    fields: [['Principal', 'arn:aws:iam::111122223333:role/invoice-api-role'], ['Action', 's3:GetObject'], ['Resource', 'arn:aws:s3:::acme-invoices/invoices/*'], ['common Deny', 'aws:SecureTransport = false']],
  },
  bpa: {
    who: 'On by default for new buckets (since April 2023). Also settable per account.',
    what: 'A guardrail above policies and ACLs. With it on, policies or ACLs that grant public access are rejected or ignored.',
    fields: [['BlockPublicAcls', 'true'], ['IgnorePublicAcls', 'true'], ['BlockPublicPolicy', 'true'], ['RestrictPublicBuckets', 'true']],
  },
  ownership: {
    who: 'Default for new buckets: Bucket owner enforced.',
    what: 'Decides who owns uploaded objects. With "Bucket owner enforced", ACLs are disabled and the bucket owner owns everything. Access is then decided by policies only.',
    fields: [['ObjectOwnership', 'BucketOwnerEnforced'], ['ACLs', 'disabled (requests setting them fail)'], ['why', 'cross-account uploads stay yours']],
  },
  kms: {
    who: 'You create it in AWS KMS (or use aws/s3).',
    what: 'Used for SSE-KMS. S3 asks KMS for data keys, so callers also need KMS permissions, and every use shows up in CloudTrail.',
    fields: [['upload needs', 'kms:GenerateDataKey'], ['download needs', 'kms:Decrypt'], ['Bucket Key', 'on: far fewer KMS calls'], ['key policy', 'must allow the role too']],
  },
  endpoint: {
    who: 'Run by AWS, one per Region.',
    what: 'Receives every request, checks the SigV4 signature and clock skew, then authorizes it. Scales request capacity per key prefix.',
    fields: [['virtual-hosted URL', 'acme-invoices.s3.ap-south-1.amazonaws.com'], ['per-prefix rate', '3,500 writes / 5,500 reads per second'], ['too fast', '503 SlowDown, retry with backoff']],
  },
  bucket: {
    who: 'You create it. Its name is unique across all of AWS.',
    what: 'A container in one Region. Every setting hangs off it: policy, encryption, versioning, lifecycle, CORS, events, replication.',
    fields: [['name', 'acme-invoices (global)'], ['region', 'ap-south-1'], ['versioning', 'Enabled'], ['default encryption', 'SSE-KMS, Bucket Key on'], ['objects', 'unlimited']],
  },
  object: {
    who: 'Written by PutObject, CopyObject or multipart upload.',
    what: 'Bytes plus metadata under a full key. There are no real folders: "invoices/" is just part of the name. Objects are replaced, never edited in place.',
    fields: [['key', 'invoices/42.pdf'], ['size', '182 KB (max 5 TB)'], ['ETag', '"9b2cf535f27731c974343645a3985328"'], ['Content-Type', 'application/pdf'], ['storage class', 'STANDARD']],
  },
  version: {
    who: 'Created by S3 on every write once versioning is enabled.',
    what: 'Each PUT adds a version with its own ID. DELETE without an ID adds a delete marker on top. Old versions still exist and still cost money.',
    fields: [['current', '3HL4kqtJlcpXroDTDmJ+rmSpXd3dIbrHY'], ['noncurrent', '2 versions'], ['delete marker', 'makes GET return 404'], ['cleanup', 'NoncurrentVersionExpiration rule']],
  },
  cors: {
    who: 'You set it on the bucket.',
    what: 'Tells browsers which other origins may call this bucket. It does not grant access. It only lets the browser show the response to the page.',
    fields: [['AllowedOrigins', 'https://app.example.com'], ['AllowedMethods', 'GET, PUT'], ['AllowedHeaders', 'content-type'], ['ExposeHeaders', 'ETag']],
  },
  lifecycle: {
    who: 'You set it on the bucket. S3 runs it about once a day.',
    what: 'Rules by prefix or tag that move objects to cheaper classes or delete them after N days. Also cleans up old versions and abandoned multipart uploads.',
    fields: [['Filter', 'Prefix: logs/'], ['Transition', '30 d → STANDARD_IA, 90 d → GLACIER'], ['Expiration', '365 d'], ['AbortIncompleteMultipartUpload', '7 d']],
  },
  sclass: {
    who: 'Set per object, at upload or by lifecycle.',
    what: 'Price and speed tier. Same key, same API. Colder classes are cheaper to store but have minimum durations and retrieval fees, and Glacier Flexible / Deep Archive need a restore first.',
    fields: [['STANDARD', '~$0.023 / GB-month'], ['STANDARD_IA', '~$0.0125, 30-day minimum'], ['GLACIER', '~$0.0036, restore in minutes-hours'], ['DEEP_ARCHIVE', '~$0.00099, restore in 12-48 h']],
  },
  events: {
    who: 'You set it on the bucket.',
    what: 'Sends an event when objects are created, deleted, restored or replicated. Delivery is at least once and not ordered, so handlers must be idempotent.',
    fields: [['Events', 's3:ObjectCreated:*'], ['Filter', 'prefix uploads/, suffix .jpg'], ['targets', 'Lambda, SQS, SNS or EventBridge']],
  },
  consumer: {
    who: 'Your function or queue.',
    what: 'Receives the bucket name and key, then does the follow-up work: thumbnails, virus scans, indexing.',
    fields: [['gets', 'bucket, key, size, eTag, versionId'], ['must handle', 'duplicates and out-of-order events'], ['permission', 'Lambda resource policy allows s3.amazonaws.com']],
  },
}

export const TOURS = [
  { id: 'upload', t: 'Browser uploads with a presigned URL', steps: [
    ['browser', 'app', 'The page asks your backend for an upload URL. The browser never gets AWS keys.'],
    ['app', 'presign', 'The backend signs a PutObject for one key, valid for 300 seconds. Signing is local math: no call to AWS.'],
    ['presign', 'role', 'The signature uses the backend role\'s temporary keys. S3 treats the upload as if that role made it.'],
    ['browser', 'endpoint', 'The browser PUTs the file straight to S3. Your servers never carry the bytes.'],
    ['endpoint', 'bucket', 'S3 finds the bucket from the host name, checks the signature and the expiry, then checks that the role may PutObject.'],
    ['bucket', 'cors', 'The page and S3 are different origins, so the bucket needs a CORS rule allowing PUT from app.example.com.'],
    ['bucket', 'object', 'The object is stored under invoices/42.pdf.'],
    ['bucket', 'events', 'The bucket\'s notification config matches s3:ObjectCreated:*…'],
    ['events', 'consumer', '…so a Lambda receives the key and makes a thumbnail.'],
  ] },
  { id: 'read', t: 'Who can read this object?', steps: [
    ['role', 'object', 'The role\'s identity policy allows s3:GetObject on invoices/*.'],
    ['bucket', 'policy', 'The bucket policy is evaluated too. An explicit Deny there beats any Allow.'],
    ['policy', 'role', 'Same account: an Allow in either policy is enough. Cross-account: both sides must allow.'],
    ['bucket', 'bpa', 'Block Public Access sits above both. A policy that would make objects public is blocked.'],
    ['bucket', 'ownership', 'ACLs are disabled, so object ACLs play no part. Only policies decide.'],
    ['object', 'kms', 'The object is SSE-KMS encrypted, so the caller also needs kms:Decrypt on that key.'],
  ] },
  { id: 'age', t: 'An object ages into Glacier', steps: [
    ['bucket', 'lifecycle', 'A lifecycle rule on the bucket checks objects under logs/ about once a day.'],
    ['lifecycle', 'sclass', 'At 30 days it moves them to STANDARD_IA. At 90 days, to GLACIER.'],
    ['object', 'sclass', 'The object keeps its key. Only its storage class changes. Reading it now needs a restore first.'],
    ['object', 'version', 'With versioning on, also expire noncurrent versions, or you keep paying for every old copy.'],
  ] },
]
