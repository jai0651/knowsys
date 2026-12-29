'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { AnimatePresence, motion } from 'framer-motion'
import { PARTS, STEPS } from './data'

const VpcScene = dynamic(() => import('./VpcScene'), { ssr: false, loading: () => <div className='stage-loading'>Loading the 3D view…</div> })
const STEP_MS = 7000

export default function Journey({ stepIndex, setStepIndex }) {
  const [playing, setPlaying] = useState(false)
  const [hover, setHover] = useState(null)
  const labelLayer = useRef(null)
  const step = STEPS[stepIndex]

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => setStepIndex((i) => (i + 1) % STEPS.length), STEP_MS)
    return () => clearTimeout(t)
  }, [playing, stepIndex, setStepIndex])

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input,textarea')) return
      const r = document.getElementById('journey')?.getBoundingClientRect()
      if (!r || r.bottom < 200 || r.top > window.innerHeight - 200) return
      if (e.key === 'ArrowRight') setStepIndex((i) => Math.min(i + 1, STEPS.length - 1))
      if (e.key === 'ArrowLeft') setStepIndex((i) => Math.max(i - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setStepIndex])

  const part = hover && PARTS[hover]

  return (
    <section id="journey" className="journey">
      <div className="journey-head">
        <p>Press play or use the arrows. Drag to turn the scene, scroll to zoom.</p>
      </div>

      <div className="stage">
        <Suspense fallback={<div className="stage-loading">Building your VPC…</div>}>
          <VpcScene step={step} hover={hover} setHover={setHover} labelLayer={labelLayer} />
        </Suspense>
        <div ref={labelLayer} className="label-layer" />

        <AnimatePresence mode="wait">
          <motion.aside
            key={step.id}
            className="step-card"
            initial={{ opacity: 0, x: 24, filter: 'blur(6px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -12, filter: 'blur(6px)' }}
            transition={{ duration: 0.35 }}
          >
            <div className="step-count">{String(stepIndex).padStart(2, '0')} / {String(STEPS.length - 1).padStart(2, '0')}</div>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            <div className="aws-chips">
              {step.chips.map((c, i) => (
                <motion.span key={c} className="chip" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.1 }}>
                  {c}
                </motion.span>
              ))}
            </div>
            {playing && <motion.div key={stepIndex} className="autoplay-bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: STEP_MS / 1000, ease: 'linear' }} />}
          </motion.aside>
        </AnimatePresence>

        <AnimatePresence>
          {part && (
            <motion.div className="hover-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.18 }}>
              <span className="hover-tag">{part.tag}</span>
              <strong>{part.name}</strong>
              <p>{part.what}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="controls">
          <button className="ctl" onClick={() => setStepIndex(Math.max(stepIndex - 1, 0))} aria-label="Previous step">‹</button>
          <button className="ctl play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? '❚❚' : '▶'}
          </button>
          <button className="ctl" onClick={() => setStepIndex(Math.min(stepIndex + 1, STEPS.length - 1))} aria-label="Next step">›</button>
          <div className="timeline">
            {STEPS.map((s, i) => (
              <button key={s.id} className={`tick ${i === stepIndex ? 'on' : ''} ${i < stepIndex ? 'past' : ''}`} onClick={() => setStepIndex(i)} title={s.title}>
                <span>{i === 0 ? '◎' : i}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
