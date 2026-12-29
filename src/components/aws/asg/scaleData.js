// ASG: the steps of a scale-out, as a sequence diagram.

export const LANES = [
  { id: 'cw', name: 'CloudWatch', sub: 'metric + alarm', c: '#4ade80' },
  { id: 'policy', name: 'Scaling policy', sub: 'target tracking 50%', c: '#fbbf24' },
  { id: 'asg', name: 'Auto Scaling', sub: 'asg-web', c: '#22d3ee' },
  { id: 'ec2', name: 'New instance', sub: 'i-0e5 · AZ b', c: '#a5b4fc' },
  { id: 'hook', name: 'Hook script', sub: 'EventBridge → Lambda', c: '#c084fc' },
  { id: 'tg', name: 'Target group', sub: 'tg-web via ALB', c: '#ff9f43' },
]

export const STATUSES = ['Pending', 'Pending:Wait', 'Pending:Proceed', 'InService']

export const STEPS = [
  { from: 'cw', to: 'cw', label: 'avg CPU 78% > 50%', status: -1, title: 'The metric rises', body: 'Traffic doubles. The 4 instances average 78% CPU. Target tracking\'s high alarm needs 3 one-minute data points above 50% before it fires.', code: 'CPUUtilization (asg-web, Average)\n10:01 76%  10:02 79%  10:03 78%  → ALARM' },
  { from: 'cw', to: 'policy', label: 'AlarmHigh → policy', status: -1, title: 'The alarm triggers the policy', body: 'The alarm was created by the target tracking policy itself. You never edit it. It just tells the policy "we are above target".', code: 'TargetTracking-asg-web-AlarmHigh-…  state: ALARM' },
  { from: 'policy', to: 'asg', label: 'desired 4 → 7', status: -1, title: 'The policy picks a new desired count', body: 'It sizes the group so CPU lands back near the target: 4 × 78 / 50 = 6.24, rounded up to 7. If that were above max (8), it would stop at 8.', code: 'SetDesiredCapacity 7   (min 2, max 8)' },
  { from: 'asg', to: 'asg', label: 'running 4 < desired 7', status: -1, title: 'The group sees a gap', body: 'Running is 4, desired is 7. It picks AZs so the group stays balanced: AZ a and AZ b have 2 each, so it adds 2 to one and 1 to the other.', code: 'AZ a: 2 → 4   AZ b: 2 → 3' },
  { from: 'asg', to: 'ec2', label: 'RunInstances (lt-web v7)', status: 0, title: 'Launch from the template', body: 'Each instance is launched with the template\'s AMI, type, security group and role. It boots and runs user data. State: Pending.', code: 'RunInstances  ami-0abc  m5.large  subnet private-b\ni-0e5  Pending' },
  { from: 'asg', to: 'hook', label: 'Pending:Wait (launch hook)', status: 1, title: 'The launch hook pauses it', body: 'Because the group has a launch hook, the instance waits here. An event goes to EventBridge, and your script starts. The clock is the heartbeat timeout: 3600 s by default.', code: 'EC2 Instance-launch Lifecycle Action\nLifecycleActionToken: 7f3e…' },
  { from: 'hook', to: 'asg', label: 'CompleteLifecycleAction CONTINUE', status: 2, title: 'The script says "ready"', body: 'It warmed the cache and checked the app answers locally. It calls back with CONTINUE. Had it sent ABANDON, or never called and DefaultResult were ABANDON, the instance would be terminated.', code: 'aws autoscaling complete-lifecycle-action \\\n  --lifecycle-action-result CONTINUE …' },
  { from: 'asg', to: 'tg', label: 'register i-0e5:8080', status: 3, title: 'InService and registered', body: 'The instance goes InService and the group registers it in tg-web. The target starts in "initial" while the ALB runs its own health checks.', code: 'tg-web  i-0e5:8080  initial' },
  { from: 'tg', to: 'ec2', label: 'GET /health ×2 → 200', status: 3, title: 'Health checks pass', body: 'Two passing checks and the target is healthy, so the ALB sends it real requests. The ASG\'s health check grace period (300 s) protects it from being marked unhealthy while it was still booting.', code: 'tg-web  i-0e5:8080  healthy' },
  { from: 'ec2', to: 'cw', label: 'warmed up: CPU 45%', status: 3, title: 'Warm-up ends, the metric settles', body: 'After DefaultInstanceWarmup (120 s here), the new instance\'s CPU is counted in the group average. With 7 instances sharing the load, CPU is back near 45%. Scale-in will only happen after about 15 minutes of low CPU.', code: 'CPUUtilization (asg-web)  10:09 45%  → OK' },
]
