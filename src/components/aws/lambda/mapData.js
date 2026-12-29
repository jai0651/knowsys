// Lambda resource map: nodes, the config fields that link them, details and guided tours.

export const COLS = [
  { x: 115, t: 'Who calls it' },
  { x: 405, t: 'The function' },
  { x: 695, t: 'Where it runs' },
  { x: 985, t: 'Permissions & targets' },
]

export const N = {
  apigw: { x: 115, y: 100, name: 'API Gateway', sub: 'POST /orders', c: '#f472b6' },
  s3: { x: 115, y: 220, name: 'S3 bucket', sub: 'uploads · ObjectCreated', c: '#4ade80' },
  sqs: { x: 115, y: 340, name: 'SQS queue', sub: 'orders-queue', c: '#fb7185' },
  esm: { x: 115, y: 460, name: 'Event source mapping', sub: 'Lambda-run poller', c: '#fbbf24' },
  alias: { x: 405, y: 100, name: 'Alias', sub: 'prod → version 12', c: '#fbbf24' },
  version: { x: 405, y: 220, name: 'Version', sub: '12 (immutable)', c: '#f59e0b' },
  func: { x: 405, y: 340, name: 'Function', sub: 'orders-api · $LATEST', c: '#fb923c' },
  layer: { x: 405, y: 460, name: 'Layer', sub: 'shared-libs:4', c: '#94a3b8' },
  env: { x: 695, y: 100, name: 'Execution environment', sub: 'Firecracker microVM', c: '#a5b4fc' },
  conc: { x: 695, y: 220, name: 'Concurrency', sub: 'reserved 100 · prov 5', c: '#22d3ee' },
  eni: { x: 695, y: 340, name: 'Hyperplane ENI', sub: 'private-app-a · lambda-sg', c: '#38bdf8' },
  logs: { x: 695, y: 460, name: 'CloudWatch Logs', sub: '/aws/lambda/orders-api', c: '#67e8f9' },
  respolicy: { x: 985, y: 100, name: 'Resource policy', sub: 'who may invoke', c: '#f87171' },
  execrole: { x: 985, y: 220, name: 'Execution role', sub: 'what the code may do', c: '#f87171' },
  ddb: { x: 985, y: 340, name: 'DynamoDB table', sub: 'orders', c: '#818cf8' },
  dest: { x: 985, y: 460, name: 'Destination / DLQ', sub: 'on-failure → SQS', c: '#fca5a5' },
}

export const E = [
  ['apigw', 'alias', 'integration: …:function:orders-api:prod'],
  ['s3', 'alias', 'LambdaFunctionConfigurations[].Arn'],
  ['esm', 'sqs', 'EventSourceArn'],
  ['esm', 'alias', 'FunctionName: orders-api:prod'],
  ['alias', 'version', 'FunctionVersion: 12'],
  ['alias', 'conc', 'ProvisionedConcurrentExecutions: 5'],
  ['version', 'func', 'snapshot of code + config'],
  ['func', 'layer', 'Layers[]'],
  ['func', 'execrole', 'Role'],
  ['func', 'respolicy', 'resource policy (AddPermission)'],
  ['func', 'conc', 'ReservedConcurrentExecutions: 100'],
  ['func', 'eni', 'VpcConfig: subnets + SGs'],
  ['func', 'dest', 'DestinationConfig.OnFailure'],
  ['respolicy', 'apigw', 'Principal apigateway.amazonaws.com'],
  ['respolicy', 's3', 'Principal s3.amazonaws.com + SourceArn'],
  ['env', 'version', 'runs the code of version 12'],
  ['env', 'execrole', 'temporary creds in env vars'],
  ['env', 'logs', 'stdout / stderr'],
  ['env', 'ddb', 'SDK call, signed with role creds'],
  ['env', 'eni', 'VPC traffic leaves here'],
  ['execrole', 'logs', 'logs:PutLogEvents'],
  ['execrole', 'sqs', 'sqs:ReceiveMessage, DeleteMessage'],
  ['execrole', 'ddb', 'dynamodb:PutItem'],
]

export const INFO = {
  apigw: {
    who: 'You create it. It calls Lambda synchronously.',
    what: 'Turns an HTTP request into an event, invokes the function and waits. Whatever the function returns becomes the HTTP response.',
    fields: [['integration type', 'AWS_PROXY (Lambda proxy)'], ['invoke', 'synchronous (RequestResponse)'], ['timeout', '29 s by default (REST API)'], ['on error', 'returns 502 / 500 to the client, no retry']],
  },
  s3: {
    who: 'You add an event notification to the bucket.',
    what: 'When an object is created, S3 sends an event to Lambda asynchronously. S3 does not wait for the function to finish.',
    fields: [['event', 's3:ObjectCreated:*'], ['filter', 'prefix incoming/, suffix .csv'], ['invoke', 'asynchronous (Event)'], ['needs', 'resource policy allowing s3.amazonaws.com']],
  },
  sqs: {
    who: 'You create it. Lambda polls it, it never pushes.',
    what: 'Holds messages until a consumer deletes them. A message being processed is hidden for the visibility timeout, then reappears if it was not deleted.',
    fields: [['visibility timeout', '180 s (≥ 6× function timeout)'], ['redrive policy', 'maxReceiveCount 5 → orders-dlq'], ['type', 'standard (at-least-once)']],
  },
  esm: {
    who: 'You create it on the function. Lambda runs the pollers.',
    what: 'A Lambda-managed poller that reads batches from SQS, Kinesis or DynamoDB Streams and invokes your function synchronously with each batch. Deletes the messages only if the invoke succeeds.',
    fields: [['BatchSize', '10'], ['MaximumBatchingWindowInSeconds', '2'], ['FunctionResponseTypes', 'ReportBatchItemFailures'], ['ScalingConfig.MaximumConcurrency', '50']],
  },
  alias: {
    who: 'You create it. Callers point at it, not at a version.',
    what: 'A named pointer to a version, like a git tag you can move. Deploying = publishing a new version and moving the alias. It can split traffic between two versions for a canary.',
    fields: [['name', 'prod'], ['FunctionVersion', '12'], ['RoutingConfig', '10% → version 13 (canary)'], ['provisioned concurrency', '5, configured here']],
  },
  version: {
    who: 'Created when you run PublishVersion.',
    what: 'A frozen snapshot of code and configuration (runtime, memory, env vars, role). It never changes. $LATEST is the only editable version.',
    fields: [['version', '12'], ['code', 'CodeSha256 7f3a…'], ['ARN', '…:function:orders-api:12'], ['mutable?', 'no']],
  },
  func: {
    who: 'You create it. It is code plus settings.',
    what: 'The unit you deploy. It does nothing until something invokes it. You pay only for invocations and their duration.',
    fields: [['Runtime', 'nodejs20.x (arm64)'], ['Handler', 'index.handler'], ['MemorySize', '1024 MB (128-10,240)'], ['Timeout', '6 s (max 900)'], ['EphemeralStorage', '/tmp 512 MB (up to 10 GB)'], ['Environment', 'TABLE=orders']],
  },
  layer: {
    who: 'You publish it. Functions reference a layer version.',
    what: 'A zip of shared libraries or a runtime extension, unpacked into /opt. Up to 5 per function. It counts toward the 250 MB unzipped size limit.',
    fields: [['ARN', '…:layer:shared-libs:4'], ['mounted at', '/opt'], ['limit', '5 layers, 250 MB unzipped total']],
  },
  env: {
    who: 'Created by Lambda when no free one exists.',
    what: 'An isolated microVM with your runtime, code and memory. It handles one request at a time. After a request it is frozen and kept for reuse, so globals and /tmp survive between warm invokes.',
    fields: [['isolation', 'Firecracker microVM'], ['handles', '1 request at a time'], ['lifetime', 'minutes to hours, never guaranteed'], ['reused', 'globals, DB connections, /tmp']],
  },
  conc: {
    who: 'Set on the function (reserved) or on an alias / version (provisioned).',
    what: 'Concurrency = environments busy at the same moment. Reserved concurrency guarantees and caps a slice of the account pool. Provisioned concurrency keeps environments initialized ahead of time.',
    fields: [['account limit', '1,000 per Region by default (raise via quota)'], ['reserved', '100 (also a hard cap)'], ['provisioned', '5 on alias prod'], ['above the cap', '429 TooManyRequestsException']],
  },
  eni: {
    who: 'Created by Lambda when you attach the function to a VPC.',
    what: 'A shared network interface in your subnet. Traffic from every environment to the VPC goes through it. It has no public IP, so internet access needs a NAT Gateway.',
    fields: [['subnets', 'private-app-a, private-app-b'], ['security group', 'lambda-sg'], ['shared by', 'functions with the same subnet + SG combo'], ['internet', 'via NAT Gateway only']],
  },
  logs: {
    who: 'Lambda writes here if the role allows it.',
    what: 'Everything your code prints, plus START, END and REPORT lines per invoke. REPORT shows duration, billed duration, memory used and Init Duration on cold starts.',
    fields: [['log group', '/aws/lambda/orders-api'], ['REPORT', 'Duration 84 ms · Init Duration 412 ms'], ['retention', 'never expires unless you set it']],
  },
  respolicy: {
    who: 'Added with AddPermission (or by the console when you add a trigger).',
    what: 'Answers "who is allowed to invoke this function". Needed for push sources like API Gateway, S3, SNS and EventBridge. Not used by event source mappings.',
    fields: [['Action', 'lambda:InvokeFunction'], ['Principal', 's3.amazonaws.com'], ['Condition', 'SourceArn arn:aws:s3:::uploads'], ['missing?', 'trigger silently never fires']],
  },
  execrole: {
    who: 'You create it. Lambda assumes it for your code.',
    what: 'Answers "what may the code do". Its temporary credentials are injected as environment variables. Event source mappings also use it to read the queue or stream.',
    fields: [['trust policy', 'lambda.amazonaws.com'], ['logs', 'AWSLambdaBasicExecutionRole'], ['app', 'dynamodb:PutItem on orders'], ['VPC', 'AWSLambdaVPCAccessExecutionRole']],
  },
  ddb: {
    who: 'Your code calls it.',
    what: 'Whatever your function talks to. The call is signed with the execution role\'s credentials, so the role decides if it is allowed.',
    fields: [['table', 'orders'], ['called with', 'AWS SDK client created at init'], ['allowed by', 'execution role']],
  },
  dest: {
    who: 'Configured on the function or alias, for async invokes.',
    what: 'Where Lambda sends an async event after the retries are used up (on failure) or after it succeeds. Includes the error and the original event. A DLQ is the older, failure-only version.',
    fields: [['OnFailure', 'SQS orders-failed'], ['MaximumRetryAttempts', '2 (0-2)'], ['MaximumEventAgeInSeconds', '3600 (60 s-6 h)']],
  },
}

export const TOURS = [
  { id: 'api', t: 'Follow an API request', steps: [
    ['respolicy', 'apigw', 'Before anything runs, Lambda checks the resource policy: is API Gateway allowed to invoke this function?'],
    ['apigw', 'alias', 'API Gateway invokes orders-api:prod and waits for the answer (synchronous).'],
    ['alias', 'version', 'The alias resolves to version 12. Callers never need to know the number.'],
    ['env', 'version', 'A free execution environment already running version 12 takes the request. If none is free, a new one cold-starts.'],
    ['env', 'execrole', 'The code uses the execution role\'s temporary credentials, already in its environment variables.'],
    ['env', 'ddb', 'It writes the order to DynamoDB. The role must allow dynamodb:PutItem.'],
    ['env', 'logs', 'Its output and a REPORT line land in CloudWatch Logs. The return value goes back to API Gateway as the HTTP response.'],
  ] },
  { id: 'queue', t: 'How SQS messages get processed', steps: [
    ['esm', 'sqs', 'An event source mapping long-polls orders-queue. You don\'t run the poller, Lambda does.'],
    ['execrole', 'sqs', 'It reads with the function\'s execution role, so that role needs sqs:ReceiveMessage and DeleteMessage.'],
    ['esm', 'alias', 'It invokes orders-api:prod synchronously with a batch of up to 10 messages.'],
    ['func', 'conc', 'Reserved concurrency (or the mapping\'s maximum concurrency) caps how many batches run at once.'],
    ['env', 'ddb', 'The code handles each message. On success, the poller deletes the batch. On error, it goes back to the queue after the visibility timeout.'],
  ] },
  { id: 'perms', t: 'Two kinds of permission', steps: [
    ['func', 'respolicy', 'Every function can have a resource policy. It controls who may invoke it.'],
    ['respolicy', 's3', 'Here it lets the uploads bucket (and only that bucket, via SourceArn) invoke the function.'],
    ['s3', 'alias', 'Only then can the S3 notification reach the function.'],
    ['func', 'execrole', 'The execution role is the other direction: what the function may call.'],
    ['execrole', 'ddb', 'Missing this permission gives AccessDenied inside your code, not a trigger that never fires.'],
  ] },
]
