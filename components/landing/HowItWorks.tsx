'use client'

import { useRef, type CSSProperties, type ReactNode } from 'react'
import Image from 'next/image'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import StepClimb from './StepClimb'
import s from './landing.module.css'

const Poster = ({ className = '' }: { className?: string }) => (
  <div className={`${s.poster} ${className}`}>
    <Image src="/landing/rent.webp" alt="" width={520} height={300} />
    <strong>Two people and a truck</strong>
    <span>Moving out on Saturday morning</span>
  </div>
)

const PAY = ['PayPal', 'Venmo', 'Cash App']

/** `art` is for the stacked cards, `climb` for the staircase on phones. */
const STEPS: { title: string; text: string; tone: string; art: ReactNode; climb: ReactNode }[] = [
  {
    title: 'Create a campaign',
    text: 'Tell your story, set your need, and add the payment methods you already use. It takes about five minutes.',
    tone: s.toneMist,
    art: (
      <div className={s.artForm}>
        <Poster />
        <ul>
          {PAY.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
    ),
    climb: (
      <>
        <Poster />
        {PAY.map((x, i) => (
          <b key={x} style={{ '--n': i } as CSSProperties}>
            {x}
          </b>
        ))}
      </>
    ),
  },
  {
    title: 'Share it and get support',
    text: 'Post it on social media or send it by message. People who care send support directly to you.',
    tone: s.toneGreen,
    art: (
      <div className={s.artFan}>
        <Poster />
        <Poster />
        <Poster />
      </div>
    ),
    climb: (
      <>
        <Poster />
        <Poster />
        <Poster />
      </>
    ),
  },
  {
    title: 'Reward and thank',
    text: 'Offer a thank-you, or a paid share, to the supporters who helped spread the word.',
    tone: s.toneGold,
    art: (
      <div className={s.artThanks}>
        <Image src="/landing/rachel.webp" alt="" width={420} height={420} />
        <p>
          Share reward sent
          <strong>$5.00</strong>
        </p>
      </div>
    ),
    climb: (
      <>
        <Image src="/landing/rachel.webp" alt="" width={420} height={420} />
        <p>
          Share reward sent
          <strong>$5.00</strong>
        </p>
      </>
    ),
  },
]

function Step({ index, progress }: { index: number; progress: MotionValue<number> }) {
  const step = STEPS[index]
  const behind = STEPS.length - 1 - index
  // As the next step slides over, this one tips back into the stack.
  const scale = useTransform(progress, [index / 3, 1], [1, 1 - behind * 0.06])
  const rotateX = useTransform(progress, [index / 3, 1], [0, behind * -5])

  return (
    <motion.li
      className={`${s.step} ${step.tone}`}
      style={{ top: `calc(var(--stack-top) + ${index} * var(--stack-gap))`, scale, rotateX, transformPerspective: 1400 }}
    >
      <div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
      </div>
      <div className={s.stepArt} aria-hidden>
        {step.art}
      </div>
    </motion.li>
  )
}

export default function HowItWorks() {
  const list = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 0.15', 'end end'] })

  return (
    <>
      <ol ref={list} className={s.steps}>
        {STEPS.map((step, i) => (
          <Step key={step.title} index={i} progress={scrollYProgress} />
        ))}
      </ol>
      <StepClimb steps={STEPS} />
    </>
  )
}
