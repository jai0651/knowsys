// IAM resource map (nodes, the fields that link them, details, tours) and the AssumeRole walkthrough.

export const COLS = [
  { x: 115, t: 'Who acts' },
  { x: 405, t: 'Identity & trust' },
  { x: 695, t: 'Credentials' },
  { x: 985, t: 'Resources & guardrails' },
]

export const N = {
  human: { x: 115, y: 110, name: 'Human (SSO)', sub: 'jai@corp · Okta/IdC', c: '#a3e635' },
  idc: { x: 115, y: 230, name: 'IAM Identity Center', sub: 'permission set ReadOnly', c: '#a3e635' },
  ecstask: { x: 115, y: 350, name: 'ECS task', sub: 'web-9f2c', c: '#fb923c' },
  user: { x: 115, y: 470, name: 'IAM user', sub: 'ci-bot · AKIA… key', c: '#94a3b8' },
  trust: { x: 405, y: 110, name: 'Trust policy', sub: 'who may assume', c: '#fbbf24' },
  role: { x: 405, y: 230, name: 'IAM role', sub: 'app-role · acct 111…', c: '#34d399' },
  idpol: { x: 405, y: 350, name: 'Identity policy', sub: 'invoices-read', c: '#a78bfa' },
  boundary: { x: 405, y: 470, name: 'Permission boundary', sub: 'dev-boundary', c: '#c4b5fd' },
  sts: { x: 695, y: 110, name: 'STS', sub: 'AssumeRole*', c: '#38bdf8' },
  creds: { x: 695, y: 230, name: 'Temporary credentials', sub: 'ASIA… + token · 1h', c: '#38bdf8' },
  sigv4: { x: 695, y: 350, name: 'Signed request', sub: 'SigV4 · Authorization', c: '#7dd3fc' },
  session: { x: 695, y: 470, name: 'Session policy', sub: 'passed at AssumeRole', c: '#93c5fd' },
  scp: { x: 985, y: 80, name: 'SCP / RCP', sub: 'AWS Organizations', c: '#f87171' },
  s3: { x: 985, y: 190, name: 'S3 bucket', sub: 'invoices · acct 111…', c: '#4ade80' },
  respol: { x: 985, y: 300, name: 'Bucket policy', sub: 'resource policy', c: '#f472b6' },
  kms: { x: 985, y: 410, name: 'KMS key policy', sub: 'key/inv-key', c: '#f9a8d4' },
  xrole: { x: 985, y: 520, name: 'Role in account B', sub: 'Auditor · acct 222…', c: '#34d399' },
}

export const E = [
  ['human', 'idc', 'signs in (SAML / OIDC)'],
  ['idc', 'sts', 'AssumeRoleWithSAML'],
  ['idc', 'role', 'permission set → AWSReservedSSO_* role'],
  ['ecstask', 'role', 'taskRoleArn'],
  ['ecstask', 'creds', 'via 169.254.170.2'],
  ['user', 'idpol', 'attached policies'],
  ['user', 'sts', 'AssumeRole with AKIA… key'],
  ['role', 'trust', 'AssumeRolePolicyDocument'],
  ['role', 'idpol', 'attached / inline policies'],
  ['role', 'boundary', 'PermissionsBoundary'],
  ['role', 'sts', 'sts:AssumeRole (chaining)'],
  ['sts', 'trust', 'checks Principal + Condition'],
  ['sts', 'creds', 'AccessKeyId + Secret + SessionToken'],
  ['sts', 'session', 'Policy / PolicyArns (optional)'],
  ['sts', 'xrole', 'RoleArn: …222…:role/Auditor'],
  ['xrole', 'trust', 'its trust names account 111…'],
  ['creds', 'sigv4', 'signs every request'],
  ['sigv4', 's3', 'GET invoices/42.pdf'],
  ['s3', 'respol', 'bucket policy'],
  ['s3', 'kms', 'SSE-KMS needs kms:Decrypt'],
  ['respol', 'role', 'Principal: role ARN'],
  ['scp', 'role', 'caps every principal'],
  ['scp', 's3', 'RCP caps the resource'],
]

export const INFO = {
  human: {
    who: 'A person. Ideally never an IAM user.',
    what: 'Signs in to your identity provider (Okta, Entra ID, or Identity Center\'s own directory) and picks an account and permission set. Gets a short role session, not a password for AWS.',
    fields: [['identity source', 'Okta via SAML 2.0 + SCIM'], ['MFA', 'enforced by the IdP'], ['console session', 'up to the permission set duration']],
  },
  idc: {
    who: 'You configure it once, in the management or delegated admin account.',
    what: 'Maps people and groups to permission sets per account. Each permission set becomes a role named AWSReservedSSO_<set>_<id> in every account it is assigned to.',
    fields: [['permission set', 'ReadOnly (AWS managed ReadOnlyAccess)'], ['session duration', '1h (max 12h)'], ['assigned to', 'group platform-eng → acct 111…'], ['role created', 'AWSReservedSSO_ReadOnly_9c1…']],
  },
  ecstask: {
    who: 'Your code, running in ECS.',
    what: 'Never holds long-lived keys. The SDK asks the ECS agent\'s local endpoint for task-role credentials, and they rotate automatically before they expire.',
    fields: [['taskRoleArn', 'arn:aws:iam::111122223333:role/app-role'], ['creds endpoint', '169.254.170.2$AWS_CONTAINER_CREDENTIALS_RELATIVE_URI'], ['principal seen by S3', 'assumed-role/app-role/9f2c…']],
  },
  user: {
    who: 'A long-lived identity. Use only when nothing else works.',
    what: 'Has a password and/or access keys (AKIA…) that never expire on their own. A leaked key works until someone deletes it. Prefer roles, Identity Center or OIDC federation for CI.',
    fields: [['access key', 'AKIA… (long-term)'], ['rotation', 'manual, ideally ≤ 90 days'], ['better option', 'GitHub OIDC → AssumeRoleWithWebIdentity']],
  },
  trust: {
    who: 'Lives on the role. Edited by the role\'s owner.',
    what: 'The role\'s own resource policy. It decides WHO may assume the role (Principal) and under which conditions. It does not say what the role can do.',
    fields: [['Principal', '{ "Service": "ecs-tasks.amazonaws.com" }'], ['or', '{ "AWS": "arn:aws:iam::111122223333:root" }'], ['Action', 'sts:AssumeRole'], ['Condition', 'sts:ExternalId, aws:PrincipalOrgID, MFA']],
  },
  role: {
    who: 'You create it. Something else assumes it.',
    what: 'An identity with no password and no long-term keys. Whoever its trust policy allows can assume it and get a session with its permissions.',
    fields: [['ARN', 'arn:aws:iam::111122223333:role/app-role'], ['MaxSessionDuration', '3600 s (up to 43200 = 12 h)'], ['policies', 'invoices-read (managed)'], ['PermissionsBoundary', 'dev-boundary']],
  },
  idpol: {
    who: 'Attached to a user, group or role.',
    what: 'Says what this principal may do, on which resources, under which conditions. This is where most Allows come from.',
    fields: [['Effect', 'Allow'], ['Action', 's3:GetObject'], ['Resource', 'arn:aws:s3:::invoices/*'], ['note', 'objects need /*, the bucket itself does not']],
  },
  boundary: {
    who: 'Set by an admin on a user or role.',
    what: 'The maximum an identity policy can ever grant this principal. It grants nothing by itself. Used to let teams create their own roles safely.',
    fields: [['attached to', 'app-role'], ['allows', 's3:*, dynamodb:*, logs:*'], ['effect', 'identity Allows outside this are ignored']],
  },
  sts: {
    who: 'AWS Security Token Service. A global and regional endpoint.',
    what: 'Checks the role\'s trust policy, then issues temporary credentials. AssumeRole for AWS principals, AssumeRoleWithSAML / WithWebIdentity for federation.',
    fields: [['call', 'sts:AssumeRole'], ['DurationSeconds', '900 … MaxSessionDuration'], ['role chaining', 'capped at 1 h'], ['endpoint', 'sts.ap-south-1.amazonaws.com']],
  },
  creds: {
    who: 'Returned by STS. Held by the SDK in memory.',
    what: 'Three values plus an expiry. If they leak, they stop working on their own. The SDK refreshes them before they expire.',
    fields: [['AccessKeyId', 'ASIA… (temporary)'], ['SecretAccessKey', 'never sent over the wire'], ['SessionToken', 'sent as X-Amz-Security-Token'], ['Expiration', '2025-06-01T13:00:00Z']],
  },
  sigv4: {
    who: 'Built by the SDK for every API call.',
    what: 'The request is signed with a key derived from the secret. AWS recomputes the signature, so it knows who sent it and that nothing was changed. The secret itself never leaves your process.',
    fields: [['header', 'Authorization: AWS4-HMAC-SHA256 Credential=(access key ID)/20250601/ap-south-1/s3/aws4_request'], ['token', 'X-Amz-Security-Token'], ['clock skew', 'must be within 5 min']],
  },
  session: {
    who: 'Passed by the caller in the AssumeRole call.',
    what: 'Narrows one session below what the role allows. Grants nothing new. Useful for handing a tenant-scoped session to a worker.',
    fields: [['parameter', 'Policy / PolicyArns'], ['example', 's3:GetObject on invoices/tenant-42/*'], ['lifetime', 'only this session']],
  },
  scp: {
    who: 'Set in AWS Organizations on the root, an OU or an account.',
    what: 'Guardrails. SCPs cap what principals in member accounts can do. RCPs cap what can be done to resources in them. Neither ever grants anything.',
    fields: [['SCP example', 'Deny outside ap-south-1'], ['RCP example', 'Deny s3:* unless aws:PrincipalOrgID = o-abc'], ['not affected', 'management account, service-linked roles']],
  },
  s3: {
    who: 'The resource being called.',
    what: 'Receives the signed request, builds the request context (principal, action, resource, conditions) and asks IAM to evaluate every policy that applies.',
    fields: [['bucket', 'arn:aws:s3:::invoices'], ['object', 'arn:aws:s3:::invoices/42.pdf'], ['encryption', 'SSE-KMS with key/inv-key'], ['Object Ownership', 'BucketOwnerEnforced (ACLs off)']],
  },
  respol: {
    who: 'Lives on the bucket. Edited by the bucket owner.',
    what: 'Names principals and what they may do to this bucket. In the same account it can grant on its own. For another account it is required, and that account must also allow it.',
    fields: [['Principal', '{ "AWS": "arn:aws:iam::222233334444:role/Auditor" }'], ['Action', 's3:GetObject'], ['Resource', 'arn:aws:s3:::invoices/*'], ['guard', 'Deny unless aws:SecureTransport']],
  },
  kms: {
    who: 'Lives on the KMS key.',
    what: 'Every KMS key must have a key policy. Unlike most resources, IAM policies only work for a key if the key policy lets the account use IAM. Reading an SSE-KMS object needs kms:Decrypt too.',
    fields: [['default statement', 'Principal: account root → enables IAM policies'], ['needed for GetObject', 'kms:Decrypt'], ['cross-account', 'key policy AND caller\'s IAM policy']],
  },
  xrole: {
    who: 'Owned by account B. Assumed from account A.',
    what: 'The usual way to work across accounts. B\'s trust policy names A (or a role in A). A\'s caller also needs sts:AssumeRole on B\'s role ARN.',
    fields: [['ARN', 'arn:aws:iam::222233334444:role/Auditor'], ['trust Principal', 'arn:aws:iam::111122223333:role/app-role'], ['Condition', 'sts:ExternalId = "x7f…" (third parties)']],
  },
}

export const TOURS = [
  { id: 'ecs', t: 'ECS task reads S3', steps: [
    ['ecstask', 'role', 'The task definition names a task role. That role\'s trust policy lets ecs-tasks.amazonaws.com assume it.'],
    ['role', 'idpol', 'The role carries an identity policy: s3:GetObject on arn:aws:s3:::invoices/*.'],
    ['ecstask', 'creds', 'The SDK gets temporary role credentials from the local ECS endpoint. No keys in the image or env vars.'],
    ['creds', 'sigv4', 'Every call is signed with those credentials and carries the session token.'],
    ['sigv4', 's3', 'S3 receives GET invoices/42.pdf from assumed-role/app-role/9f2c….'],
    ['s3', 'respol', 'S3 also checks its bucket policy. Same account and no Deny, so the identity Allow is enough.'],
    ['s3', 'kms', 'The object is SSE-KMS encrypted, so the role also needs kms:Decrypt, and the key policy must let IAM grant it.'],
  ] },
  { id: 'cross', t: 'Cross-account role', steps: [
    ['role', 'sts', 'app-role in account 111… calls sts:AssumeRole. Its own policy must allow sts:AssumeRole on the target ARN.'],
    ['sts', 'xrole', 'The target is Auditor in account 222….'],
    ['xrole', 'trust', 'Auditor\'s trust policy names arn:aws:iam::111…:role/app-role. That is account B saying yes.'],
    ['sts', 'trust', 'STS evaluates it: Principal matches, conditions (ExternalId, PrincipalOrgID) pass.'],
    ['sts', 'creds', 'STS returns credentials for assumed-role/Auditor/…. The caller now acts inside account B.'],
    ['creds', 'sigv4', 'Requests are signed with the new credentials, and account B\'s policies decide from here.'],
  ] },
  { id: 'human', t: 'Human via Identity Center', steps: [
    ['human', 'idc', 'You sign in to the IdP with MFA and pick account 111… and the ReadOnly permission set.'],
    ['idc', 'sts', 'Identity Center calls AssumeRoleWithSAML on your behalf.'],
    ['sts', 'trust', 'The AWSReservedSSO role trusts the Identity Center SAML provider, so the trust check passes.'],
    ['idc', 'role', 'The session is for the role the permission set created: AWSReservedSSO_ReadOnly_….'],
    ['sts', 'creds', 'You get 1-hour credentials (the permission set\'s session duration). The CLI caches them via aws sso login.'],
    ['creds', 'sigv4', 'Every console click and CLI call is signed with them. CloudTrail shows your username as the session name.'],
  ] },
]

/* AssumeRole walkthrough */

export const LANES = [
  { id: 'caller', name: 'Your code / SDK', sub: 'account 111…', c: '#a3e635' },
  { id: 'sts', name: 'STS', sub: 'regional endpoint', c: '#38bdf8' },
  { id: 'iam', name: 'IAM evaluation', sub: 'trust + policies', c: '#fbbf24' },
  { id: 's3', name: 'S3', sub: 'bucket in 222…', c: '#4ade80' },
  { id: 'trail', name: 'CloudTrail', sub: 'audit log', c: '#94a3b8' },
]

export const STATUSES = ['SOURCE CREDS', 'ASSUMING', 'ROLE SESSION', 'AUTHORIZED']

export const STEPS = [
  { from: 'caller', to: 'caller', label: 'find source credentials', status: 0, title: 'Find credentials to start from', body: 'The SDK walks its credential chain: env vars, ~/.aws profile, SSO cache, container endpoint, then instance metadata. It uses the first one it finds.', code: 'source: ECS container endpoint\nprincipal: assumed-role/app-role/9f2c…' },
  { from: 'caller', to: 'sts', label: 'AssumeRole Auditor', status: 1, title: 'Ask STS for a role session', body: 'The caller asks to become a specific role, names the session, and optionally narrows it with a session policy. The call itself is signed with the source credentials.', code: 'aws sts assume-role \\\n  --role-arn arn:aws:iam::222233334444:role/Auditor \\\n  --role-session-name invoice-sync \\\n  --external-id x7f3…' },
  { from: 'sts', to: 'iam', label: 'check both sides', status: 1, title: 'Two checks: trust and permission', body: 'Account B\'s side: does Auditor\'s trust policy name this caller, and do its conditions pass? Account A\'s side: does app-role\'s own policy allow sts:AssumeRole on that ARN? Cross-account needs both.', code: 'trust Principal: arn:aws:iam::111122223333:role/app-role  ✓\nCondition sts:ExternalId = x7f3…                         ✓\napp-role policy: sts:AssumeRole on …:role/Auditor        ✓' },
  { from: 'iam', to: 'sts', label: 'trusted', status: 1, title: 'Trust passes', body: 'If either check failed, the caller would get AccessDenied: "is not authorized to perform: sts:AssumeRole". Nothing else would happen.', code: 'decision: Allow' },
  { from: 'sts', to: 'caller', label: 'temporary credentials', status: 2, title: 'STS returns a session', body: 'Three values and an expiry. Default 1 hour. You can ask for 15 minutes up to the role\'s MaxSessionDuration (max 12 h). If the caller was itself a role session (role chaining), the cap is 1 hour.', code: 'AccessKeyId:     ASIA4XJ…\nSecretAccessKey: (stays in memory)\nSessionToken:    IQoJb3JpZ2luX2Vj…\nExpiration:      2025-06-01T13:00:00Z' },
  { from: 'caller', to: 'caller', label: 'SigV4 sign', status: 2, title: 'Sign the request', body: 'The SDK derives a signing key from the secret, the date, the region and the service, and signs a canonical form of the request. The secret never leaves the process. The token travels as a header.', code: 'Authorization: AWS4-HMAC-SHA256\n  Credential=(access key ID)/20250601/ap-south-1/s3/aws4_request,\n  SignedHeaders=host;x-amz-date;x-amz-security-token, Signature=9e1f…' },
  { from: 'caller', to: 's3', label: 'GET invoices/42.pdf', status: 2, title: 'Call the service', body: 'S3 recomputes the signature with the same inputs. A match proves who sent it and that nothing was changed in transit.', code: 'GET /42.pdf HTTP/1.1\nHost: invoices.s3.ap-south-1.amazonaws.com' },
  { from: 's3', to: 'iam', label: 'evaluate request context', status: 2, title: 'Build the request context and evaluate', body: 'Principal, action, resource and conditions (source IP, VPC endpoint, tags, time, MFA) are checked against every policy that applies: SCPs/RCPs, the bucket policy, the role\'s identity policy, its boundary and the session policy.', code: 'principal: arn:aws:sts::222233334444:assumed-role/Auditor/invoice-sync\naction:    s3:GetObject\nresource:  arn:aws:s3:::invoices/42.pdf\naws:SourceVpce: vpce-0a1b' },
  { from: 'iam', to: 's3', label: 'Allow', status: 3, title: 'The decision', body: 'Any explicit Deny ends it. Otherwise something must Allow it and every cap (SCP, RCP, boundary, session policy) must allow it too. Try every combination in the playground below.', code: 'explicit deny: none\nSCP/RCP: allow · identity: allow · bucket: n/a (same account now)\n→ ALLOW' },
  { from: 's3', to: 'caller', label: '200 OK', status: 3, title: 'Response', body: 'The object comes back. If it were SSE-KMS encrypted, S3 would also have called KMS with the same principal, and kms:Decrypt would need to be allowed.', code: 'HTTP/1.1 200 OK  (42 KB)' },
  { from: 's3', to: 'trail', label: 'log who did what', status: 3, title: 'Audit trail', body: 'CloudTrail records the AssumeRole call (a management event) and, if data events are on for the bucket, the GetObject. Both show the role session name, so you can trace it back to the caller.', code: 'eventName: GetObject\nuserIdentity.arn: …:assumed-role/Auditor/invoice-sync\nsourceIPAddress: 10.0.11.23' },
]
