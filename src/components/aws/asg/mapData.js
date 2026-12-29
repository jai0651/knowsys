// ASG resource map: nodes, the config fields that link them, details and guided tours.

export const COLS = [
  { x: 115, t: 'Blueprint (what to launch)' },
  { x: 405, t: 'The group' },
  { x: 695, t: 'Signals & hooks' },
  { x: 985, t: 'Where it runs' },
]

export const N = {
  lt: { x: 115, y: 110, name: 'Launch template', sub: 'lt-web · version 7', c: '#67e8f9' },
  ami: { x: 115, y: 250, name: 'AMI', sub: 'ami-0abc · AL2023 + app', c: '#94a3b8' },
  profile: { x: 115, y: 390, name: 'Instance profile', sub: 'role web-ec2', c: '#f87171' },
  sg: { x: 115, y: 515, name: 'Security group', sub: 'web-sg · 8080 from alb-sg', c: '#fca5a5' },
  asg: { x: 405, y: 150, name: 'Auto Scaling Group', sub: 'asg-web · 2 / 4 / 8', c: '#22d3ee' },
  policy: { x: 405, y: 300, name: 'Scaling policy', sub: 'target tracking · CPU 50%', c: '#fbbf24' },
  sched: { x: 405, y: 420, name: 'Scheduled action', sub: 'weekdays 08:30 → min 6', c: '#fde68a' },
  hook: { x: 405, y: 530, name: 'Lifecycle hook', sub: 'launch · timeout 3600 s', c: '#c084fc' },
  metric: { x: 695, y: 110, name: 'CloudWatch metric', sub: 'CPUUtilization (avg)', c: '#4ade80' },
  alarm: { x: 695, y: 250, name: 'CloudWatch alarm', sub: 'TargetTracking-…-AlarmHigh', c: '#86efac' },
  eb: { x: 695, y: 450, name: 'EventBridge + script', sub: 'rule → Lambda / SSM', c: '#d8b4fe' },
  alb: { x: 985, y: 80, name: 'Load balancer', sub: 'ALB :443', c: '#ff9f43' },
  tg: { x: 985, y: 200, name: 'Target group', sub: 'tg-web · GET /health', c: '#fbbf24' },
  ec2: { x: 985, y: 340, name: 'EC2 instances', sub: 'i-0a1, i-0b2, i-0c3, i-0d4', c: '#a5b4fc' },
  subnets: { x: 985, y: 480, name: 'Subnets / AZs', sub: 'private-a, private-b', c: '#3b82f6' },
}

export const E = [
  ['asg', 'lt', 'LaunchTemplate: lt-web, Version $Latest'],
  ['lt', 'ami', 'ImageId'],
  ['lt', 'profile', 'IamInstanceProfile'],
  ['lt', 'sg', 'SecurityGroupIds'],
  ['asg', 'subnets', 'VPCZoneIdentifier'],
  ['asg', 'ec2', 'launches / terminates'],
  ['ec2', 'subnets', 'one subnet (AZ) each'],
  ['asg', 'tg', 'TargetGroupARNs[]'],
  ['tg', 'ec2', 'registered targets :8080'],
  ['alb', 'tg', 'listener rule → forward'],
  ['tg', 'asg', 'HealthCheckType: ELB'],
  ['ec2', 'metric', 'CPUUtilization per instance'],
  ['metric', 'alarm', 'Average, 1-minute periods'],
  ['alarm', 'policy', 'AlarmActions[]'],
  ['policy', 'asg', 'sets DesiredCapacity'],
  ['sched', 'asg', 'Recurrence (cron) → min/max/desired'],
  ['asg', 'hook', 'LifecycleHooks[]'],
  ['hook', 'eb', 'lifecycle action event'],
  ['eb', 'asg', 'CompleteLifecycleAction'],
]

export const INFO = {
  lt: {
    who: 'You create it. Every change makes a new version.',
    what: 'The blueprint for every instance the group launches: AMI, instance type, security groups, IAM role, disks and the boot script. The group points at one version, or at $Latest / $Default.',
    fields: [['ImageId', 'ami-0abc…'], ['InstanceType', 'm5.large (or overrides in a mixed policy)'], ['SecurityGroupIds', 'web-sg'], ['IamInstanceProfile', 'web-ec2'], ['UserData', 'starts the app, base64'], ['MetadataOptions', 'HttpTokens: required (IMDSv2)']],
  },
  ami: {
    who: 'Built by you (Packer, EC2 Image Builder) or picked from AWS.',
    what: 'The disk image every instance boots from. The more you bake into it, the less user data has to do, and the faster a new instance is ready.',
    fields: [['base', 'Amazon Linux 2023'], ['baked in', 'runtime, agent, app build 2024-11-18'], ['boot to healthy', '~90 s']],
  },
  profile: {
    who: 'You create the role. The launch template references it.',
    what: 'The IAM role your instances use. Code on the instance gets temporary credentials for it from the metadata service. No keys on disk.',
    fields: [['trust policy', 'ec2.amazonaws.com'], ['typical permissions', 'S3 read, SSM, CloudWatch agent'], ['creds endpoint', '169.254.169.254 (IMDSv2)']],
  },
  sg: {
    who: 'You create it. The launch template attaches it.',
    what: 'Firewall on each instance. For web instances behind an ALB it should allow the app port only from the ALB\'s security group, or health checks fail.',
    fields: [['inbound', '8080 from alb-sg'], ['outbound', 'all (to NAT / endpoints)']],
  },
  asg: {
    who: 'You create it. It runs forever.',
    what: 'Keeps the number of running, healthy instances equal to desired, spread across AZs. Policies and schedules change desired. It never goes below min or above max.',
    fields: [['MinSize / DesiredCapacity / MaxSize', '2 / 4 / 8'], ['LaunchTemplate', 'lt-web $Latest'], ['VPCZoneIdentifier', 'private-a, private-b'], ['HealthCheckType', 'ELB'], ['HealthCheckGracePeriod', '300 s'], ['DefaultInstanceWarmup', '120 s'], ['TerminationPolicies', 'Default']],
  },
  policy: {
    who: 'You attach it to the group.',
    what: 'The rule that changes desired. Target tracking is the usual choice: you name a target (average CPU 50%) and it creates and manages its own alarms. Step scaling and simple scaling use alarms you create.',
    fields: [['PolicyType', 'TargetTrackingScaling'], ['PredefinedMetricType', 'ASGAverageCPUUtilization'], ['TargetValue', '50'], ['DisableScaleIn', 'false']],
  },
  sched: {
    who: 'You create it.',
    what: 'Changes min, max or desired at a set time. Good for load you can predict, like a 9 am rush. It doesn\'t look at metrics at all.',
    fields: [['Recurrence', '30 8 * * 1-5'], ['TimeZone', 'Asia/Kolkata'], ['MinSize', '6']],
  },
  hook: {
    who: 'You add it to the group.',
    what: 'Pauses an instance while it launches (Pending:Wait) or terminates (Terminating:Wait) so your script can do work: warm a cache, register somewhere, copy logs. It waits for CompleteLifecycleAction or the timeout.',
    fields: [['LifecycleTransition', 'autoscaling:EC2_INSTANCE_LAUNCHING'], ['HeartbeatTimeout', '3600 s (default)'], ['DefaultResult', 'ABANDON (default) or CONTINUE'], ['extend', 'RecordLifecycleActionHeartbeat']],
  },
  metric: {
    who: 'Published by EC2 for every instance.',
    what: 'The number policies look at. For a group, the CPU of all instances is averaged. Instances still warming up are left out, so a booting instance can\'t skew it.',
    fields: [['namespace', 'AWS/EC2'], ['dimension', 'AutoScalingGroupName = asg-web'], ['statistic', 'Average'], ['other options', 'ALBRequestCountPerTarget, NetworkIn, custom']],
  },
  alarm: {
    who: 'Created by target tracking for you. Created by you for step scaling.',
    what: 'Watches the metric and fires the policy. Target tracking makes two: a high alarm that reacts in about 3 minutes, and a low alarm that needs about 15 minutes of low values. That is why scale-in is slower.',
    fields: [['high', 'CPU > 50 for 3 of 3 minutes'], ['low', 'CPU < 45 for 15 of 15 minutes'], ['rule', 'do not edit or delete these alarms']],
  },
  eb: {
    who: 'You create the rule and the script.',
    what: 'Receives the lifecycle hook event, does the work, then calls CompleteLifecycleAction with CONTINUE or ABANDON. If it never calls back, the hook waits until the timeout.',
    fields: [['event', 'EC2 Instance-launch Lifecycle Action'], ['target', 'Lambda or SSM Automation'], ['callback', 'CompleteLifecycleAction(CONTINUE)']],
  },
  alb: {
    who: 'You create it in public subnets.',
    what: 'Sends traffic to whatever targets are healthy in the target group. It doesn\'t know about the ASG directly.',
    fields: [['listener', 'HTTPS :443'], ['rule', 'forward → tg-web']],
  },
  tg: {
    who: 'You create it empty. The ASG fills it in.',
    what: 'The list of instances that can receive traffic. The ASG registers each new instance when it goes InService and deregisters it before it terminates. Its health checks are what HealthCheckType ELB uses.',
    fields: [['target type', 'instance'], ['health check', 'GET /health · 2 healthy / 2 unhealthy'], ['deregistration delay', '300 s (default)']],
  },
  ec2: {
    who: 'Launched by the ASG from the template.',
    what: 'The actual VMs. Each one runs in one subnet in one AZ. The ASG decides when they start and stop. Don\'t treat any one of them as special.',
    fields: [['states', 'Pending → InService → Terminating'], ['tags', 'aws:autoscaling:groupName = asg-web'], ['if unhealthy', 'terminated, then replaced']],
  },
  subnets: {
    who: 'Set in the group\'s VPCZoneIdentifier.',
    what: 'The AZs the group may launch into. The ASG keeps the count balanced across them, so losing one AZ only takes out part of the capacity.',
    fields: [['subnets', 'private-a (AZ a), private-b (AZ b)'], ['balance', '4 instances → 2 + 2'], ['tip', 'use at least 2 AZs, 3 is better']],
  },
}

export const TOURS = [
  { id: 'scale', t: 'Scale out under load', steps: [
    ['ec2', 'metric', 'Traffic rises. Every instance reports CPU around 78%. The group\'s average is 78%.'],
    ['metric', 'alarm', 'The high alarm compares that with the 50% target. Three minutes in a row above it: ALARM.'],
    ['alarm', 'policy', 'The alarm triggers the target tracking policy.'],
    ['policy', 'asg', 'The policy works out how many instances bring CPU back to 50%: 4 × 78 / 50 ≈ 6.2, so desired goes from 4 to 7. Capped at max 8.'],
    ['asg', 'lt', 'The group reads the launch template to know what to launch.'],
    ['asg', 'ec2', 'It launches 3 instances, spread across AZs to keep them balanced.'],
    ['asg', 'hook', 'A launch hook holds each new instance in Pending:Wait until its setup script finishes.'],
    ['eb', 'asg', 'The script calls CompleteLifecycleAction(CONTINUE). The instance goes InService.'],
    ['asg', 'tg', 'The group registers the new instances in tg-web. Once health checks pass, they get traffic.'],
  ] },
  { id: 'build', t: 'What a new instance is made of', steps: [
    ['asg', 'lt', 'The group points at one launch template version. Pinning $Latest means new launches pick up changes immediately.'],
    ['lt', 'ami', 'The template names the AMI: the disk the instance boots from.'],
    ['lt', 'sg', 'It names the security groups the instance gets.'],
    ['lt', 'profile', 'It names the IAM role code on the instance can use.'],
    ['asg', 'subnets', 'The group, not the template, decides which subnets (AZs) to launch into.'],
    ['ec2', 'subnets', 'Each instance ends up in exactly one subnet in one AZ.'],
  ] },
  { id: 'heal', t: 'Replacing an unhealthy instance', steps: [
    ['tg', 'ec2', 'i-0c3 fails GET /health twice in a row. The target group marks it unhealthy.'],
    ['tg', 'asg', 'With HealthCheckType ELB, the group trusts that result and marks the instance Unhealthy. (With EC2 it would not notice.)'],
    ['asg', 'hook', 'It starts terminating it. A terminate hook pauses it in Terminating:Wait.'],
    ['hook', 'eb', 'Your script gets the event and copies the logs off the instance.'],
    ['eb', 'asg', 'It calls CompleteLifecycleAction. Termination continues.'],
    ['asg', 'ec2', 'The instance is terminated, and a new one is launched to get back to desired. Terminate first, then launch.'],
    ['asg', 'tg', 'The replacement is registered and starts taking traffic once it passes health checks.'],
  ] },
]
