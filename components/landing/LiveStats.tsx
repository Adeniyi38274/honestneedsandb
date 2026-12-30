'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useNeedTypes } from '@/api/hooks/useCampaigns'
import { apiClient } from '@/lib/api'
import { useFilterStore } from '@/store/filterStore'
import { useScrollProgress } from './useScrollProgress'
import s from './landing.module.css'

type Stats = { campaigns: number; members?: number; supporters: number; funds_moved_cents: number }

const TWIST = 23 // degrees between neighboring beams before the tower lines up
const BEAMS = 4 // the biggest causes, with the rest together in the last one
// The backend names a need type after its cause: family_rent, medical_surgery.
const CAUSES: Record<string, string> = {
  family: 'Family',
  community: 'Community',
  individual: 'Individual',
  emergency: 'Emergency',
  business: 'Business',
  education: 'Education',
  medical: 'Medical',
}

const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

/** One digit on a ten-sided drum. */
const Digit = ({ value }: { value: number }) => (
  <span className={s.digit}>
    <span style={{ '--v': value } as CSSProperties}>
      {Array.from({ length: 10 }, (_, n) => (
        <i key={n} style={{ '--n': n } as CSSProperties}>
          {n}
        </i>
      ))}
    </span>
  </span>
)

const Digits = ({ text, waiting }: { text: string; waiting?: boolean }) => (
  <div className={s.digits} data-waiting={waiting || undefined} aria-hidden>
    {text.split('').map((d, i, all) => (
      <Digit key={all.length - i} value={Number(d)} />
    ))}
  </div>
)

/**
 * Real platform totals: open campaigns and members. The tower has a beam for
 * each of the biggest causes and untwists as it scrolls into view; picking a
 * beam rolls the campaign number to that cause's count.
 * Totals that are still zero stay hidden.
 */
export default function LiveStats() {
  const applyFilters = useFilterStore((f) => f.applyFilters)
  const resetFilters = useFilterStore((f) => f.resetFilters)
  const [stats, setStats] = useState<Stats | null>(null)
  const [done, setDone] = useState(false)
  const [picked, setPicked] = useState('')
  const { data: needTypes, isLoading } = useNeedTypes()
  const tower = useRef<HTMLDivElement>(null)
  const drag = useRef({ on: false, x: 0, dx: 0 })

  useEffect(() => {
    let cancelled = false
    apiClient
      .get('/campaigns/platform-stats')
      .then(({ data }) => !cancelled && setStats(data?.data ?? null))
      .catch(() => {})
      .finally(() => !cancelled && setDone(true))
    return () => {
      cancelled = true
    }
  }, [])

  useScrollProgress(tower, (p) => tower.current?.style.setProperty('--twist', `${((1 - p) * TWIST).toFixed(2)}deg`), {
    start: (h) => h,
    end: (h) => h * 0.86,
    calm: 1,
  })

  const live = useMemo(() => (needTypes ?? []).filter((t) => t.count > 0), [needTypes])
  const causes = useMemo(() => {
    const all = Object.entries(CAUSES)
      .map(([id, name]) => {
        const types = live.filter((t) => t.id.startsWith(`${id}_`))
        return { id, name, noun: name.toLowerCase(), types: types.map((t) => t.id), count: types.reduce((n, t) => n + t.count, 0) }
      })
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count)
    if (all.length <= BEAMS) return all
    const rest = all.splice(BEAMS - 1)
    const other = { id: 'other', name: 'Other needs', noun: 'other', types: rest.flatMap((c) => c.types), count: rest.reduce((n, c) => n + c.count, 0) }
    return [...all, other]
  }, [live])

  const waiting = !done || isLoading
  const total = stats?.campaigns ?? 0
  if (!waiting && !total) return null

  const cause = causes.find((c) => c.id === picked)
  const number = cause ? cause.count : total
  const plural = number === 1 ? 'campaign' : 'campaigns'
  const what = `${cause ? cause.noun : 'open'} ${plural}` // always two words, so picking a beam never moves the tower
  const members = stats?.members ?? 0
  const beams = waiting ? BEAMS : causes.length
  const shown = waiting ? '00' : String(number)
  // Both numbers share one size, so it depends on the most digits they can have.
  const digits = waiting ? 5 : String(total).length + (members ? String(members).length : 0)

  const facts = [
    !!stats?.supporters && [short.format(stats.supporters), stats.supporters === 1 ? 'supporter' : 'supporters'],
    !!stats?.funds_moved_cents && [`$${short.format(stats.funds_moved_cents / 100)}`, 'given so far'],
    live.length > 1 && [String(live.length), 'kinds of need'],
    ['No fee', 'on any donation'],
    ['5', 'payment apps'],
  ].filter(Boolean) as [string, string][]

  // A sideways drag swings the tower; letting go lets it settle back.
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { on: true, x: e.clientX, dx: 0 }
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d.on) return
    d.dx = e.clientX - d.x
    e.currentTarget.dataset.dragging = ''
    e.currentTarget.style.setProperty('--spin', `${Math.max(-62, Math.min(62, d.dx * 0.34))}deg`)
  }
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    drag.current.on = false
    delete e.currentTarget.dataset.dragging
    e.currentTarget.style.setProperty('--spin', '0deg')
  }
  const pick = (id: string) => {
    if (Math.abs(drag.current.dx) > 8) return
    setPicked((now) => (now === id ? '' : id))
  }

  return (
    <div className={s.pulse} aria-busy={waiting}>
      <div>
        <p className="sr-only" aria-live="polite">
          {waiting ? 'Counting campaigns and members' : `${number} ${what}${members ? `, ${members} members` : ''}`}
        </p>
        <div className={s.pulsePair} style={{ '--digits': digits } as CSSProperties} aria-hidden>
          <div>
            <Digits text={shown} waiting={waiting} />
            <p className={s.pulseWhat}>{waiting ? 'Counting campaigns' : what}</p>
          </div>
          {(waiting || members > 0) && (
            <div>
              <Digits text={waiting ? '000' : String(members)} waiting={waiting} />
              <p className={s.pulseWhat}>{waiting ? 'and members' : members === 1 ? 'member' : 'members'}</p>
            </div>
          )}
        </div>
        <Link
          href="/campaigns"
          className={s.textLink}
          onClick={() => {
            resetFilters()
            if (cause) applyFilters({ needTypes: cause.types })
          }}
        >
          {cause ? `See ${cause.noun} campaigns` : 'See every campaign'} <ArrowRight size={18} aria-hidden />
        </Link>
      </div>

      {beams > 0 && (
        <div
          ref={tower}
          className={s.towerStage}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onUp}
        >
          <ul className={s.tower} style={{ '--mid': (beams - 1) / 2 } as CSSProperties} aria-label="Campaigns by cause">
            {waiting
              ? Array.from({ length: BEAMS }, (_, i) => (
                  <li key={i} className={s.beam} data-ghost style={{ '--i': i } as CSSProperties} aria-hidden>
                    <span />
                    <i />
                    <i />
                    <i />
                  </li>
                ))
              : causes.map((c, i) => (
                  <li key={c.id} className={s.beam} data-on={c.id === picked || undefined} style={{ '--i': i } as CSSProperties}>
                    <button type="button" aria-pressed={c.id === picked} onClick={() => pick(c.id)}>
                      {c.name} <b>{c.count}</b>
                    </button>
                    <i />
                    <i />
                    <i />
                  </li>
                ))}
          </ul>
        </div>
      )}

      <dl className={s.pulseFacts}>
        {facts.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
