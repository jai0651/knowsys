// ECS resource map: nodes, the config fields that link them, details and guided tours.
export const COLS = [
  { x: 115, t: 'Recipe (what to run)' },
  { x: 405, t: 'Running things' },
  { x: 695, t: 'Network & traffic' },
  { x: 985, t: 'Capacity (where it runs)' },
]

export const N = {
  image: { x: 115, y: 110, name: 'Container image', sub: 'ECR: web:v7', c: '#94a3b8' },
  taskdef: { x: 115, y: 250, name: 'Task definition', sub: 'web:7 (revision)', c: '#f59e0b' },
  taskrole: { x: 115, y: 400, name: 'Task role', sub: 'used by your code', c: '#f87171' },
  execrole: { x: 115, y: 510, name: 'Execution role', sub: 'used by ECS agent', c: '#f87171' },
  service: { x: 405, y: 150, name: 'Service', sub: 'web · desired 3', c: '#ff9f43' },
  task: { x: 405, y: 320, name: 'Task', sub: 'web-9f2c · RUNNING', c: '#fb923c' },
  containers: { x: 405, y: 480, name: 'Containers', sub: 'app + log sidecar', c: '#fdba74' },
  alb: { x: 695, y: 80, name: 'Load balancer', sub: 'ALB listener :443', c: '#ff9f43' },
  tg: { x: 695, y: 200, name: 'Target group', sub: 'tg-web · type ip', c: '#fbbf24' },
  eni: { x: 695, y: 350, name: 'ENI', sub: 'eni-0c1 · 10.0.11.23', c: '#38bdf8' },
  subnet: { x: 695, y: 490, name: 'Subnet + SG', sub: 'private-app-b · app-sg', c: '#3b82f6' },
  cluster: { x: 985, y: 80, name: 'Cluster', sub: 'prod', c: '#22d3ee' },
  cp: { x: 985, y: 190, name: 'Capacity provider', sub: 'cp-ec2', c: '#22d3ee' },
  asg: { x: 985, y: 300, name: 'Auto Scaling Group', sub: 'min 2 · max 6', c: '#22d3ee' },
  lt: { x: 985, y: 410, name: 'Launch template', sub: 'AMI + user data', c: '#67e8f9' },
  ec2: { x: 985, y: 520, name: 'EC2 instance', sub: 'i-0b2 + ECS agent', c: '#a5b4fc' },
}

export const E = [
  ['service', 'taskdef', 'taskDefinition: "web:7"'],
  ['service', 'cluster', 'cluster: "prod"'],
  ['service', 'tg', 'loadBalancers[].targetGroupArn'],
  ['service', 'task', 'creates & replaces (group: "service:web")'],
  ['task', 'taskdef', 'taskDefinitionArn: …/web:7'],
  ['task', 'ec2', 'containerInstanceArn'],
  ['task', 'containers', 'containers[] from the recipe'],
  ['task', 'eni', 'attachments[]: ENI (awsvpc)'],
  ['eni', 'subnet', 'subnetId + securityGroups'],
  ['tg', 'task', 'target: 10.0.11.23:8080'],
  ['alb', 'tg', 'listener rule → forward'],
  ['taskdef', 'image', 'containerDefinitions[].image'],
  ['taskdef', 'taskrole', 'taskRoleArn'],
  ['taskdef', 'execrole', 'executionRoleArn'],
  ['execrole', 'image', 'allows ecr:BatchGetImage'],
  ['containers', 'taskrole', 'SDK creds via 169.254.170.2'],
  ['cluster', 'cp', 'capacityProviders[]'],
  ['cp', 'asg', 'autoScalingGroupArn + managed scaling'],
  ['asg', 'lt', 'launchTemplate'],
  ['asg', 'ec2', 'launches / replaces'],
  ['lt', 'ec2', 'user data: ECS_CLUSTER=prod'],
  ['ec2', 'cluster', 'agent registers → "container instance"'],
]

export const INFO = {
  service: {
    who: 'You create it once. ECS runs it forever.',
    what: 'A long-running controller. It compares "running" with "desired" every few seconds and fixes any difference. It also handles rolling deploys and adds/removes tasks in the target group.',
    fields: [['cluster', 'prod'], ['taskDefinition', 'web:7'], ['desiredCount', '3'], ['launchType / capacityProviderStrategy', 'cp-ec2'], ['deploymentConfiguration', 'min 100% · max 200%, circuit breaker on'], ['networkConfiguration', 'subnets private-app-a/b, sg app-sg'], ['loadBalancers', 'tg-web, container "app", port 8080'], ['placementStrategy', 'spread by AZ, then binpack memory']],
  },
  task: {
    who: 'Created by the service (or by you with RunTask).',
    what: 'One running copy of a task definition revision. It is disposable: when it dies, it is never restarted. The service starts a brand-new task with a new ID.',
    fields: [['taskArn', '…:task/prod/9f2c…'], ['taskDefinitionArn', 'web:7'], ['group', 'service:web'], ['startedBy', 'ecs-svc/4710…'], ['containerInstanceArn', 'i-0b2 (EC2 only)'], ['lastStatus', 'RUNNING'], ['availabilityZone', 'ap-south-1b'], ['ENI private IP', '10.0.11.23']],
  },
  taskdef: {
    who: 'You register it. Every change creates a new revision (web:6 → web:7).',
    what: 'The recipe, and it never changes once registered. Services point at one exact revision. Deploying means telling the service to use a newer one.',
    fields: [['family / revision', 'web / 7'], ['containerDefinitions[]', 'app (web:v7), log-router'], ['cpu / memory', '512 / 1024 (0.5 vCPU, 1 GB)'], ['portMappings', '8080/tcp'], ['networkMode', 'awsvpc'], ['taskRoleArn', 'ecs-web-task-role'], ['executionRoleArn', 'ecsTaskExecutionRole'], ['secrets', 'DB_PASSWORD ← Secrets Manager'], ['healthCheck', 'curl -f localhost:8080/health']],
  },
  containers: {
    who: 'Started by the ECS agent (via containerd/Docker).',
    what: 'The actual processes. One task can hold several containers that share the same network (localhost) and lifetime, e.g. your app plus a log or proxy sidecar.',
    fields: [['app', 'essential: true, port 8080'], ['log-router', 'essential: false (FireLens)'], ['shared', 'ENI, localhost, task-level volumes'], ['if essential exits', 'the whole task stops']],
  },
  image: {
    who: 'Built by your CI (docker build → push).',
    what: 'A frozen filesystem with your code and its dependencies. ECR is AWS\'s private image registry.',
    fields: [['URI', '123456789012.dkr.ecr.ap-south-1.amazonaws.com/web:v7'], ['pulled by', 'ECS agent, with the execution role'], ['network path', 'NAT Gateway or ECR VPC endpoints']],
  },
  taskrole: {
    who: 'You create it. Your app code uses it.',
    what: 'The permissions your application gets: S3, DynamoDB, SQS. No access keys are stored anywhere. The SDK fetches temporary credentials from a local endpoint inside the task.',
    fields: [['trust policy', 'ecs-tasks.amazonaws.com'], ['example permission', 's3:GetObject on invoices/*'], ['creds endpoint', '169.254.170.2$AWS_CONTAINER_CREDENTIALS_RELATIVE_URI']],
  },
  execrole: {
    who: 'Used by ECS itself, never by your code.',
    what: 'The permissions needed to start the task: pull the image, write logs, read the secrets your task definition references. If it is wrong, the task never starts.',
    fields: [['managed policy', 'AmazonECSTaskExecutionRolePolicy'], ['ECR', 'GetAuthorizationToken, BatchGetImage'], ['Logs', 'CreateLogStream, PutLogEvents'], ['Secrets', 'secretsmanager:GetSecretValue (add yourself)']],
  },
  alb: {
    who: 'You create it in the public subnets.',
    what: 'Receives internet traffic. A listener rule forwards matching requests to a target group.',
    fields: [['listener', 'HTTPS :443, ACM certificate'], ['rule', 'host app.example.com → tg-web'], ['security group', 'alb-sg']],
  },
  tg: {
    who: 'You create it empty. The service fills it in.',
    what: 'The live list of IP:port pairs that may receive traffic. The service registers each new task and deregisters stopping ones (with connection draining).',
    fields: [['target type', 'ip (required for awsvpc)'], ['targets', '10.0.10.41:8080, 10.0.11.23:8080, …'], ['health check', 'GET /health, 2× healthy'], ['deregistration delay', '30s drain']],
  },
  eni: {
    who: 'Created by ECS for each task (awsvpc mode).',
    what: 'A virtual network card. With awsvpc, every task gets its own private IP and its own security group, like a tiny server.',
    fields: [['attached to', 'the EC2 instance the task runs on'], ['private IP', '10.0.11.23'], ['limit', 'instance ENI limit (enable ENI trunking for more)']],
  },
  subnet: {
    who: 'Set in the service\'s networkConfiguration.',
    what: 'Decides which AZ the task\'s IP lives in, and through the route table, how it reaches the internet (NAT). The SG decides who can talk to the task.',
    fields: [['subnets', 'private-app-a, private-app-b'], ['security group', 'app-sg: 8080 from alb-sg'], ['assignPublicIp', 'DISABLED']],
  },
  cluster: {
    who: 'You create it. It\'s basically a name plus settings.',
    what: 'A logical boundary. Services and tasks live in a cluster, and EC2 instances join it to offer CPU and memory. It costs nothing by itself.',
    fields: [['name', 'prod'], ['capacityProviders', 'cp-ec2, FARGATE, FARGATE_SPOT'], ['registered instances', '2-6 container instances'], ['Container Insights', 'enabled']],
  },
  cp: {
    who: 'Links a cluster to an ASG.',
    what: 'The bridge between "tasks need room" and "add EC2 instances". With managed scaling, ECS sets the ASG\'s desired count for you.',
    fields: [['autoScalingGroupArn', 'asg-ecs-prod'], ['managedScaling.targetCapacity', '100%'], ['managedTerminationProtection', 'ENABLED (won\'t kill busy hosts)']],
  },
  asg: {
    who: 'You create it. Scaled by the capacity provider.',
    what: 'Keeps N EC2 instances alive across AZs. It replaces dead ones and adds or removes instances when told to.',
    fields: [['min / desired / max', '2 / 3 / 6'], ['subnets', 'private-app-a, private-app-b'], ['launchTemplate', 'lt-ecs-prod v4'], ['health check', 'EC2 status checks']],
  },
  lt: {
    who: 'You create it.',
    what: 'The blueprint for each instance: which AMI, instance type and SG, plus a boot script that tells the ECS agent which cluster to join.',
    fields: [['AMI', 'ECS-optimized Amazon Linux 2023'], ['instance type', 'm7g.large (2 vCPU, 8 GB)'], ['IAM instance profile', 'ecsInstanceRole'], ['user data', 'echo ECS_CLUSTER=prod >> /etc/ecs/ecs.config']],
  },
  ec2: {
    who: 'Launched by the ASG.',
    what: 'A real VM. The ECS agent on it connects to the ECS control plane, registers it as a "container instance", reports free CPU and memory, and starts or stops containers on command.',
    fields: [['registered CPU / memory', '2048 units / 7680 MiB'], ['running tasks', 'web-9f2c, worker-11ab'], ['agent', 'ecs-agent container, uses ecsInstanceRole'], ['if it dies', 'its tasks die, the services replace them elsewhere']],
  },
}

export const TOURS = [
  { id: 'request', t: 'Follow a request in', steps: [
    ['alb', 'tg', 'A user hits the ALB on :443. A listener rule picks the target group tg-web.'],
    ['tg', 'task', 'tg-web holds the IP:port of every healthy task. The ALB sends the request straight to 10.0.11.23:8080.'],
    ['task', 'eni', 'That IP belongs to the task\'s own network card (awsvpc mode), not to the EC2 host.'],
    ['eni', 'subnet', 'The ENI sits in a private subnet. app-sg only lets port 8080 in from alb-sg.'],
    ['task', 'containers', 'Inside the task, the app container listening on :8080 handles the request.'],
    ['containers', 'taskrole', 'If the code calls S3, the SDK fetches temporary task-role credentials from 169.254.170.2. No keys in the image.'],
  ] },
  { id: 'start', t: 'How a task gets its image', steps: [
    ['service', 'taskdef', 'The service points at one exact, immutable revision: web:7.'],
    ['taskdef', 'image', 'That revision names the image to run: web:v7 in ECR.'],
    ['taskdef', 'execrole', 'It also names the execution role ECS should use while starting the task.'],
    ['execrole', 'image', 'That role is what allows the agent to pull from ECR (and read secrets, write logs).'],
    ['service', 'task', 'The service creates the task, and will replace it if it ever dies.'],
    ['task', 'taskdef', 'Every task remembers the exact revision it was started from. That is how a rolling deploy tells old from new.'],
  ] },
  { id: 'capacity', t: 'Where the machines come from', steps: [
    ['service', 'cluster', 'The service runs in cluster prod.'],
    ['cluster', 'cp', 'The cluster gets capacity from the capacity provider cp-ec2.'],
    ['cp', 'asg', 'The provider is tied to an Auto Scaling Group and sets its desired count for you (managed scaling).'],
    ['asg', 'lt', 'The ASG launches every instance from a launch template…'],
    ['lt', 'ec2', '…whose user data tells the ECS agent: ECS_CLUSTER=prod.'],
    ['ec2', 'cluster', 'The agent registers the instance with the cluster. Now tasks can be placed on it.'],
    ['task', 'ec2', 'Each task records which container instance it landed on.'],
  ] },
]

