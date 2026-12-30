'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRequestAssignment } from '@/api/hooks/useVolunteerProgram'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { useMine } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { list, localDay } from './data'

/** Ask one volunteer to do one job for one of your campaigns. */
export default function Invite({ volunteer, onClose }: { volunteer: { id: string; name: string; skills?: string[] }; onClose: () => void }) {
  const mine = useMine({ limit: 100 })
  const ask = useRequestAssignment()
  const [f, setF] = useState({ campaign: '', title: '', words: '', skills: (volunteer.skills ?? []).slice(0, 5).join(', '), hours: '4', from: localDay(1), to: localDay(14) })
  const [error, setError] = useState('')
  const typed = (key: keyof typeof f) => ({ value: f[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })
  const campaigns = (mine.data?.campaigns ?? []).filter((c) => c.status !== 'completed' && c.status !== 'rejected')

  const send = async (e: FormEvent) => {
    e.preventDefault()
    const hours = Number(f.hours)
    const wrong =
      (!f.campaign && 'Choose a campaign') ||
      (f.title.trim().length < 5 && 'Give the job a name of 5 letters or more') ||
      (!f.words.trim() && 'Say what you need them to do') ||
      (!(hours > 0 && hours <= 200) && 'Enter how many hours it will take, up to 200') ||
      ((!f.from || !f.to || f.to <= f.from) && 'The last day needs to be after the first')
    if (wrong) return setError(wrong)
    setError('')
    try {
      await ask.mutateAsync({
        volunteerId: volunteer.id,
        payload: { campaign_id: f.campaign, title: f.title.trim(), description: f.words.trim(), required_skills: list(f.skills, 10), estimated_hours: hours, start_date: f.from, deadline: f.to },
      })
      onClose()
    } catch {
      // The message is already on screen, and the form stays as it was.
    }
  }

  return (
    <Modal isOpen onClose={onClose} title={`Invite ${volunteer.name}`}>
      {mine.isLoading ? (
        <p style={{ margin: 0 }}>Finding your campaigns…</p>
      ) : mine.isError ? (
        <p style={{ margin: 0 }}>We couldn’t load your campaigns. Close this and try again.</p>
      ) : campaigns.length === 0 ? (
        <p style={{ margin: 0 }}>
          You need an open campaign before you can invite someone. <Link href="/campaigns/new">Start a campaign</Link>
        </p>
      ) : (
        <form noValidate onSubmit={send} style={{ display: 'grid', gap: 20, fontSize: 18 }}>
          <SelectField label="Which campaign?" value={f.campaign} onChange={(campaign) => setF((x) => ({ ...x, campaign }))} options={[['', 'Choose one'], ...campaigns.map((c): [string, string] => [c.id, c.title])]} />
          <Field label="The job" placeholder="Help run our weekend food drive" maxLength={200} {...typed('title')} />
          <TextField label="What you need them to do" rows={4} maxLength={2000} {...typed('words')} />
          <Field label="Useful skills (optional)" hint="With commas between them." {...typed('skills')} />
          <Field label="About how many hours?" type="number" inputMode="decimal" min={0.5} max={200} step={0.5} {...typed('hours')} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
            <Field label="First day" type="date" min={localDay()} {...typed('from')} />
            <Field label="Last day" type="date" min={f.from || localDay()} {...typed('to')} />
          </div>
          {error && (
            <p role="alert" style={{ margin: 0, padding: '14px 18px', borderRadius: 12, background: '#fbe9e7', color: '#8c1d17', fontWeight: 500 }}>
              {error}
            </p>
          )}
          <Button type="submit" size="xl" isLoading={ask.isPending}>
            Send invitation
          </Button>
        </form>
      )}
    </Modal>
  )
}
