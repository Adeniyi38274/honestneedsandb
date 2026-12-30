'use client'

import { useState } from 'react'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import s from './detail.module.css'

/** What people choose, and the name the server files it under. */
const REASONS: [string, string][] = [
  ['scam_fraud', 'I think this is a scam or isn’t true'],
  ['fake_profile', 'It uses someone else’s photos or story'],
  ['harassment', 'It’s bullying or threatening someone'],
  ['inappropriate_content', 'It’s offensive or harmful'],
  ['spam', 'It’s spam'],
  ['other', 'Something else'],
]

interface Props {
  isOpen: boolean
  onClose: () => void
  campaignId: string
}

interface Subject {
  what: 'campaign' | 'post' | 'comment' | 'video'
  id: string
}

/** Goes to staff with a link to what it's about. */
function ReportForm({ what, id, onClose }: Subject & { onClose: () => void }) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'again'>('idle')
  const [error, setError] = useState('')

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('sending')
    setError('')
    try {
      const { data } = await apiClient.post<{ data: { already_reported: boolean } }>('/reports', { kind: what, id, reason, details: details.trim() || undefined })
      setState(data.data.already_reported ? 'again' : 'sent')
    } catch (problem) {
      setError(getApiErrorMessage(problem, 'Your report didn’t send. Please try again.'))
      setState('idle')
    }
  }

  if (state === 'sent' || state === 'again')
    return (
      <div className={s.form}>
        <p role="status">
          {state === 'again' ? 'You’ve already reported this, and our team is looking at it.' : 'Thank you. Our team will look at this.'} {what === 'campaign' ? 'The organizer' : 'The person who made it'} isn’t told who sent it.
        </p>
        <Button fullWidth onClick={onClose}>
          Done
        </Button>
      </div>
    )

  return (
    <form className={s.form} onSubmit={send}>
      <fieldset className={s.reasons}>
        <legend>What’s the problem?</legend>
        {REASONS.map(([key, words]) => (
          <label key={key}>
            <input type="radio" name="report-reason" checked={reason === key} onChange={() => setReason(key)} />
            {words}
          </label>
        ))}
      </fieldset>
      <label>
        Anything that would help us check (optional)
        <textarea rows={4} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth disabled={!reason} isLoading={state === 'sending'}>
        Send report
      </Button>
    </form>
  )
}

export function Report({ isOpen, onClose, ...about }: Subject & { isOpen: boolean; onClose: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Report this ${about.what}`}>
      <ReportForm {...about} onClose={onClose} />
    </Modal>
  )
}

export const ReportCampaign = ({ campaignId, ...rest }: Props) => <Report what="campaign" id={campaignId} {...rest} />
