'use client'

import { normalizeImageUrl } from '@/utils/imageUtils'
import s from './detail.module.css'

export interface JourneyEntry {
  type: 'before' | 'after' | 'milestone'
  image_url?: string | null
  caption?: string | null
  occurred_at?: string | null
}

const NAMES = { before: 'Before', after: 'After', milestone: 'Along the way' } as const

/** Before-and-after photos from the creator. Each stands up as you scroll to it. */
export function TransformationJourney({ journey }: { journey?: JourneyEntry[] | null }) {
  const entries = (journey || []).filter((e) => e && (e.image_url || e.caption))
  if (entries.length === 0) return null
  return (
    <div className={s.block}>
      <h3>How it’s going</h3>
      <ol className={s.journey}>
        {entries.map((e, i) => (
          <li key={i} data-rise="">
            {e.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={normalizeImageUrl(e.image_url) || e.image_url} alt={e.caption || NAMES[e.type]} loading="lazy" />
            )}
            <p>
              <strong>{NAMES[e.type] || e.type}</strong>
              {e.caption}
              {e.occurred_at && (
                <small>
                  {new Date(e.occurred_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </small>
              )}
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}
