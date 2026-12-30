'use client'

import { useState, type PointerEvent } from 'react'
import { Check, Minus, RotateCw } from 'lucide-react'
import s from '@/components/account/account.module.css'
import type { ProfileDashboard, VerificationBadges } from '@/types/profile'

export const CHECKS: [key: keyof VerificationBadges, label: string][] = [
  ['email_verified', 'Email'],
  ['phone_verified', 'Phone'],
  ['identity_verified', 'Identity'],
  ['community_verified', 'Community'],
  ['nonprofit_verified', 'Nonprofit'],
]

/** Photo on one side, what's been verified on the other. Press to turn it over. */
export default function MemberCard({ data }: { data: ProfileDashboard }) {
  const [over, setOver] = useState(false)
  const { identity, verification, gamification } = data
  const name = identity.full_name || identity.display_name || 'You'
  const joined = new Date(identity.created_at)

  const lean = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 22}deg`)
    e.currentTarget.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -14}deg`)
  }
  const settle = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.removeProperty('--ry')
    e.currentTarget.style.removeProperty('--rx')
  }

  return (
    <button type="button" className={s.card} aria-pressed={over} aria-label={over ? 'Member card, showing what’s verified. Turn it back' : 'Member card. Turn it over to see what’s verified'} onClick={() => setOver(!over)} onPointerMove={lean} onPointerLeave={settle}>
      <span>
        <span className={s.face}>
          {identity.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- people's photos come from many hosts
            <img src={identity.avatar_url} alt="" />
          ) : (
            <span className={s.initials}>
              {name
                .split(/\s+/)
                .map((w) => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </span>
          )}
          <strong>{gamification.current_title}</strong>
          {!isNaN(joined.getTime()) && <small>Here since {joined.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</small>}
          <span className={s.turn}>
            <RotateCw size={20} />
          </span>
        </span>
        <span className={`${s.face} ${s.back}`}>
          <strong>What’s verified</strong>
          {CHECKS.map(([key, label]) => (
            <span key={key} className={s.check} data-off={verification.badges[key] ? undefined : ''}>
              {label}
              {verification.badges[key] ? <Check size={20} strokeWidth={3} aria-label="verified" /> : <Minus size={20} aria-label="not yet" />}
            </span>
          ))}
        </span>
      </span>
    </button>
  )
}
