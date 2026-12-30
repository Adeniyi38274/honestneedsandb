'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useFilterStore } from '@/store/filterStore'
import { useScrollProgress } from './useScrollProgress'
import s from './landing.module.css'

// `types` are backend need_type values, applied to the campaign list's own filter.
const NEEDS = [
  { name: 'Money', text: 'Rent, medical and bills', photo: 'rent', types: ['family_rent', 'family_hardship', 'family_unexpected_expense', 'individual_financial_assistance', 'emergency_utilities'] },
  { name: 'Services', text: 'Moving, repairs, tutoring', photo: 'car', types: ['family_moving_assistance', 'family_childcare', 'family_elder_care', 'emergency_transportation'] },
  { name: 'Items', text: 'Food, clothing, furniture', photo: 'shelter', types: ['emergency_food', 'family_food_assistance', 'family_clothing', 'education_supplies'] },
  { name: 'Health', text: 'Medical care and medicine', photo: 'medical', types: ['emergency_medical', 'medical_treatment', 'medical_surgery', 'medical_medication', 'medical_cancer', 'medical_recovery', 'family_medical_support'] },
  { name: 'Community', text: 'Volunteers and events', photo: 'park', types: ['community_disaster_relief', 'community_environmental', 'community_youth_program', 'community_senior_program', 'community_homeless_support'] },
  { name: 'Education', text: 'School supplies and tuition', photo: 'school', types: ['education_tuition', 'education_supplies', 'education_textbooks', 'education_training', 'education_special_needs'] },
]

const PINNED = '(max-width: 760px) and (min-height: 621px) and (prefers-reduced-motion: no-preference)'
const HEADER = 68

/**
 * Six kinds of need on a six-sided drum. It rolls to whichever one you point at;
 * on a phone it is pinned and scrolling rolls it.
 */
export default function NeedTypes() {
  const applyFilters = useFilterStore((f) => f.applyFilters)
  const resetFilters = useFilterStore((f) => f.resetFilters)
  const [turn, setTurn] = useState(0) // keeps counting, so the drum never spins backwards on wrap
  const active = turn % NEEDS.length
  const box = useRef<HTMLDivElement>(null)
  const drum = useRef<HTMLDivElement>(null)
  const held = useRef(false)

  useEffect(() => {
    const el = box.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let visible = false
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    seen.observe(el)
    const pinned = window.matchMedia(PINNED)
    const timer = setInterval(() => visible && !held.current && !pinned.matches && setTurn((t) => t + 1), 2800)
    return () => {
      seen.disconnect()
      clearInterval(timer)
    }
  }, [])

  useScrollProgress(
    box,
    (p) => {
      const el = drum.current
      if (!el) return
      if (!window.matchMedia(PINNED).matches) {
        el.style.removeProperty('--scrub')
        return
      }
      const at = p * (NEEDS.length - 1)
      const face = Math.floor(at)
      // Rest on each face for a moment instead of rolling at a constant rate.
      const t = Math.min(1, Math.max(0, (at - face - 0.22) / 0.56))
      el.style.setProperty('--scrub', `${((face + t * t * (3 - 2 * t)) * 60).toFixed(2)}deg`)
      setTurn(Math.round(at))
    },
    { start: () => HEADER, end: (h) => h, calm: 0 }
  )

  const show = (i: number) => {
    if (window.matchMedia(PINNED).matches) return
    held.current = true
    setTurn((t) => {
      const now = t % NEEDS.length
      const forward = (i - now + NEEDS.length) % NEEDS.length
      // Take the short way round.
      return forward > 3 && t >= NEEDS.length ? t + forward - NEEDS.length : t + forward
    })
  }

  return (
    <div ref={box} className={s.needs} onPointerLeave={() => (held.current = false)}>
      <div className={s.needsPin}>
        <ul>
          {NEEDS.map((n, i) => (
            <li key={n.name}>
              <Link
                href="/campaigns"
                data-active={i === active}
                onPointerEnter={() => show(i)}
                onFocus={() => show(i)}
                onBlur={() => (held.current = false)}
                onClick={() => {
                  resetFilters()
                  applyFilters({ needTypes: n.types })
                }}
              >
                <strong>{n.name}</strong>
                <span>{n.text}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className={s.drumStage} aria-hidden>
          <div ref={drum} className={s.drum} style={{ '--turn': `${turn * 60}deg` } as CSSProperties}>
            {NEEDS.map((n, i) => (
              <div key={n.name} style={{ '--f': `${i * -60}deg` } as CSSProperties}>
                <Image src={`/landing/${n.photo}.webp`} alt="" width={840} height={525} />
                <span>{n.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
