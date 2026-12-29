// ECS: the ten steps of starting a task, as a sequence diagram.
export const LANES = [
  { id: 'svc', name: 'Service scheduler', sub: 'ECS control plane', c: '#ff9f43' },
  { id: 'place', name: 'Placement engine', sub: 'ECS control plane', c: '#f59e0b' },
  { id: 'agent', name: 'ECS agent', sub: 'on EC2 i-0b2', c: '#a5b4fc' },
  { id: 'vpc', name: 'VPC', sub: 'ENI + IP', c: '#38bdf8' },
  { id: 'ecr', name: 'ECR + Secrets', sub: 'via NAT / endpoint', c: '#94a3b8' },
  { id: 'ctr', name: 'Containers', sub: 'containerd', c: '#fb923c' },
  { id: 'alb', name: 'Target group', sub: 'ALB', c: '#fbbf24' },
]

export const STATUSES = ['PROVISIONING', 'PENDING', 'ACTIVATING', 'RUNNING']

export const STEPS = [
  { from: 'svc', to: 'svc', label: 'running 2 < desired 3', status: 0, title: 'The service notices a gap', body: 'Every few seconds the service compares running with desired. One task is missing (it crashed), so it creates a new task from the exact revision it points at: web:7.', code: 'desiredCount: 3   runningCount: 2   pendingCount: 0' },
  { from: 'svc', to: 'place', label: 'where can web:7 run?', status: 0, title: 'Placement: filter, then rank', body: 'First filter out instances that can\'t fit it: not enough CPU or memory, no free ENI, a port already taken, or a constraint fails. Then rank the rest with the strategy: spread across AZs, then binpack on memory.', code: 'needs 512 CPU · 1024 MiB · 1 ENI\ni-0a1 (AZ-a) ✗ memory full\ni-0b2 (AZ-b) ✓ chosen: AZ-b has fewer web tasks' },
  { from: 'place', to: 'agent', label: 'start task on i-0b2', status: 0, title: 'Control plane → agent', body: 'The ECS agent on the instance keeps a connection open to the ECS control plane. It receives the task, with the full task definition, and takes it from here.', code: 'agent ← ACS: StartTask web-9f2c (web:7)' },
  { from: 'agent', to: 'vpc', label: 'create + attach ENI', status: 0, title: 'The task gets its own network card', body: 'In awsvpc mode ECS creates an ENI in one of the service\'s subnets, attaches app-sg, and attaches the ENI to the instance. The task now has its own private IP.', code: 'eni-0c1  subnet private-app-b  10.0.11.23  sg app-sg' },
  { from: 'agent', to: 'ecr', label: 'pull image (execution role)', status: 1, title: 'Pull the image', body: 'The agent uses the execution role to get an ECR token and pull the image. With no NAT and no VPC endpoints, this step fails with CannotPullContainerError.', code: 'docker pull 1234….ecr.ap-south-1.amazonaws.com/web:v7\n✓ 4 layers, 92 MB' },
  { from: 'agent', to: 'ecr', label: 'fetch secrets', status: 1, title: 'Fetch secrets', body: 'Values referenced in the task definition\'s "secrets" are read from Secrets Manager or SSM, again with the execution role, and injected as environment variables.', code: 'DB_PASSWORD ← arn:aws:secretsmanager:…:secret:prod/db' },
  { from: 'agent', to: 'ctr', label: 'start containers', status: 2, title: 'Start the containers', body: 'Containers start inside the task\'s network namespace, so they all share 10.0.11.23 and can reach each other on localhost. Containers marked dependsOn wait for their dependency.', code: 'log-router  START\napp         START  (dependsOn log-router)' },
  { from: 'ctr', to: 'agent', label: 'container health OK', status: 3, title: 'Task is RUNNING', body: 'The container health check from the task definition passes. The agent reports RUNNING to the control plane, and the task appears in the console.', code: 'healthCheck: curl -f localhost:8080/health → 200' },
  { from: 'svc', to: 'alb', label: 'register 10.0.11.23:8080', status: 3, title: 'Join the load balancer', body: 'The service registers the task\'s IP and port in tg-web. The target starts as "initial", and the ALB only sends real traffic after its own health checks pass.', code: 'tg-web  10.0.11.23:8080  initial → healthy (2/2 checks)' },
  { from: 'alb', to: 'ctr', label: 'live traffic', status: 3, title: 'Serving users', body: 'running 3 = desired 3, so the service is steady again. When your code calls S3, the SDK gets task-role credentials from 169.254.170.2. No keys are baked in.', code: 'GET /invoices/42  → 200  (12 ms)\nservice web: steady state' },
]

