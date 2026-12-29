'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import Journey from './Journey'
import Iam from './Iam'
import { STEPS } from './data'
import '../aws.css'
import './journey.css'

const BLOCKS = [
  { key: 'vpc', step: 'overview', color: '#38bdf8', name: 'VPC', one: 'Your own private network in AWS.', like: 'A gated campus. Nothing crosses the wall unless you build a gate.' },
  { key: 'subnet', step: 'alb', color: '#22c55e', name: 'Subnets', one: 'Slices of the VPC, each in one AZ. "Public" just means its route table points to an IGW.', like: 'Buildings on the campus. Some face the street, some don\'t.' },
  { key: 'igw', step: 'igw', color: '#0ea5e9', name: 'Internet Gateway', one: 'Two-way door between your VPC and the internet.', like: 'The main gate.' },
  { key: 'nat', step: 'nat', href: '/aws-cloud/route-tables', color: '#facc15', name: 'NAT Gateway', one: 'Lets private resources call out. Nobody can call in.', like: 'A mail room: you can send letters, but strangers can\'t walk in.' },
  { key: 'alb', step: 'alb', color: '#ff9f43', name: 'Load Balancer', one: 'Spreads requests across healthy targets in many AZs.', like: 'A receptionist sending visitors to whichever desk is free.' },
  { key: 'sg', step: 'target', href: '/aws-cloud/security-groups-vs-nacls', color: '#f87171', name: 'Security Groups', one: 'Stateful firewall attached to each resource. Rules can point at other groups.', like: 'A guest list at each door.' },
  { key: 'ecs', step: 'target', href: '/aws-cloud/ecs', color: '#f97316', name: 'ECS Service → Task', one: 'A service keeps N copies of a task (your containers) running.', like: 'A manager making sure 4 cashiers are always on shift.' },
  { key: 'asg', step: 'scale', href: '/aws-cloud/auto-scaling', color: '#22d3ee', name: 'Auto Scaling Group', one: 'Keeps the right number of EC2 instances running, adds more under load.', like: 'Opening more checkout lanes when the queue grows.' },
  { key: 'rds', step: 'db', color: '#a855f7', name: 'RDS Multi-AZ', one: 'Managed database with a hot standby in another AZ.', like: 'A vault with an identical backup vault next door.' },
]

export default function ModuleBody({ after }) {
  const [stepIndex, setStepIndex] = useState(0)
  const goTo = (stepId) => {
    setStepIndex(STEPS.findIndex((s) => s.id === stepId))
    document.getElementById('journey')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="awsc">
      <Journey stepIndex={stepIndex} setStepIndex={setStepIndex} />

      <section id="blocks" className="blocks">
        <div className="section-head">
          <span className="eyebrow">Glossary you can touch</span>
          <h2>The building blocks</h2>
          <p>One sentence each. Open a module, or see the piece in 3D.</p>
        </div>
        <div className="block-grid">
          {BLOCKS.map((b, i) => {
            const inside = (
              <>
                <span className="block-icon" />
                <strong>{b.name}</strong>
                <p>{b.one}</p>
                <em>Think of it as: {b.like}</em>
                <span className="block-go">{b.href ? 'Open the deep dive →' : 'See it in 3D →'}</span>
              </>
            )
            return (
              <motion.div key={b.key} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ delay: (i % 3) * 0.08 }}>
                {b.href
                  ? <Link className="block" style={{ '--c': b.color }} href={b.href}>{inside}</Link>
                  : <button className="block" style={{ '--c': b.color }} onClick={() => goTo(b.step)}>{inside}</button>}
              </motion.div>
            )
          })}
        </div>
      </section>

      <Iam />

      <p className="aws-next"><Link className="ch-next" href={after.href}><small>{after.kicker}</small>{after.label} →</Link></p>
    </div>
  )
}
