'use client'

import { usePrayerMetrics } from '@/api/hooks/usePrayers'
import { count } from '@/utils/campaignFigures'
import s from './detail.module.css'

interface PrayerMeterProps {
  campaignId: string
  goalPrayers?: number
  showBreakdown?: boolean
}

const KINDS = [
  ['tap', 'Quiet'],
  ['text', 'Written'],
  ['voice', 'Voice'],
  ['video', 'Video'],
] as const

/** How many prayers have been sent. Sits on the green prayer panel. */
export function PrayerMeter({ campaignId, goalPrayers = 100, showBreakdown = true }: PrayerMeterProps) {
  const { data, isLoading, error } = usePrayerMetrics(campaignId)
  if (isLoading || error || !data || data.hidden) return null
  const total = data.total_prayers || 0
  const goal = data.prayer_goal || goalPrayers
  const today = data.prayers_today || 0

  return (
    <div className={s.prayerMeter}>
      <p>
        <strong>{count(total)}</strong> {total === 1 ? 'prayer' : 'prayers'} sent
        {today > 0 && <small>{count(today)} today</small>}
      </p>
      <div
        className={s.track}
        role="progressbar"
        aria-label="Prayers sent"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(total, goal)}
      >
        <i style={{ width: `${Math.min(100, (total / goal) * 100)}%` }} />
      </div>
      <p>{total >= goal ? `Goal of ${count(goal)} reached` : `Goal of ${count(goal)}`}</p>
      {showBreakdown && (
        <dl>
          {KINDS.map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{count(data.breakdown?.[key])}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

export default PrayerMeter
