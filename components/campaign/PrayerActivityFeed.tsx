'use client'

import React, { useState } from 'react'
import { useCampaignPrayers, useReportPrayer, useDeletePrayer } from '@/api/hooks/usePrayers'
import { Prayer } from '@/api/services/prayerService'
import { Modal } from '@/components/Modal'
import { Ask, type Question } from '@/components/ui/Ask'
import { Button } from '@/components/ui/Button'
import { useIsAuthenticated } from '@/store/authStore'
import { timeAgo } from '@/utils/timeAgo'
import s from './detail.module.css'

const REASONS = [
  ['inappropriate', 'Inappropriate content'],
  ['profanity', 'Bad language'],
  ['harassment', 'Harassment or abuse'],
  ['spam', 'Spam'],
  ['other', 'Something else'],
] as const

interface PrayerActivityFeedProps {
  campaignId: string
  maxItems?: number
  showReportButton?: boolean
  showDeleteButton?: boolean
}

export function PrayerActivityFeed({ campaignId, maxItems = 6, showReportButton = true, showDeleteButton = false }: PrayerActivityFeedProps) {
  const signedIn = useIsAuthenticated()
  const [asking, setAsking] = useState<Question | null>(null)
  const [page, setPage] = useState(1)
  const [reporting, setReporting] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const { data, isLoading, error } = useCampaignPrayers(campaignId, page, maxItems)
  const { mutate: report, isPending: sending } = useReportPrayer()
  const { mutate: remove, isPending: removing } = useDeletePrayer()

  const closeReport = () => {
    setReporting(null)
    setReason('')
  }

  if (isLoading) return <div className={s.waiting} aria-label="Loading prayers" />
  if (error) return <p>Prayers couldn’t be loaded just now.</p>
  if (!data?.prayers?.length) return <p>No prayers yet. Yours could be the first.</p>

  return (
    <>
      <Ask q={asking} onClose={() => setAsking(null)} />
      <ul className={s.prayers}>
        {data.prayers.map((p: Prayer) => (
          <li key={p._id}>
            {p.type === 'text' && p.content && <p className={s.prose}>{p.content}</p>}
            {p.type === 'tap' && <p>Sent a quiet prayer</p>}
            {p.type === 'voice' && p.audio_url && <audio src={p.audio_url} controls />}
            {p.type === 'video' && p.video_url && <video src={p.video_url} controls />}
            <footer>
              <span>
                {p.mine ? 'You' : p.is_anonymous ? 'Anonymous' : p.supporter_name || 'A supporter'}
                {p.created_at && `, ${timeAgo(p.created_at).toLowerCase()}`}
                {p.visibility === 'creator_only' && ' (only you can see this)'}
              </span>
              {showReportButton && signedIn && !p.mine && !showDeleteButton && (
                <button type="button" onClick={() => setReporting(p._id)}>
                  Report
                </button>
              )}
              {(showDeleteButton || p.mine) && (
                <button type="button" disabled={removing} onClick={() => setAsking({ title: p.mine ? 'Take back this prayer?' : 'Remove this prayer?', action: p.mine ? 'Take it back' : 'Remove it', danger: true, run: async () => remove(p._id) })}>
                  {p.mine ? 'Take back' : 'Remove'}
                </button>
              )}
            </footer>
          </li>
        ))}
      </ul>

      {data.totalPages > 1 && (
        <div className={s.pager}>
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Newer
          </button>
          <span>
            {page} of {data.totalPages}
          </span>
          <button type="button" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
            Older
          </button>
        </div>
      )}

      <Modal isOpen={!!reporting} onClose={closeReport} title="Report this prayer">
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault()
            if (reporting && reason) report({ prayerId: reporting, reason }, { onSuccess: closeReport })
          }}
        >
          <fieldset className={s.reasons}>
            <legend>What’s wrong with it?</legend>
            {REASONS.map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="prayer-reason" checked={reason === value} onChange={() => setReason(value)} />
                {label}
              </label>
            ))}
          </fieldset>
          <Button type="submit" fullWidth disabled={!reason} isLoading={sending}>
            Send report
          </Button>
        </form>
      </Modal>
    </>
  )
}

export default PrayerActivityFeed
