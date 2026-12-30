'use client'

import { useState } from 'react'
import { useDraftCampaign } from '@/api/hooks/useAI'
import a from '@/components/account/account.module.css'
import { SelectField, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import s from './create.module.css'

const TONES: [string, string][] = [
  ['hopeful', 'Hopeful'],
  ['urgent', 'Urgent'],
  ['grateful', 'Grateful'],
  ['heartfelt', 'Heartfelt'],
  ['determined', 'Determined'],
]

/** Turns a few plain sentences into a title and a story. Nothing is used until the person picks it. */
export default function WriteForMe({ start, needType, onUse, onClose }: { start: string; needType?: string; onUse: (patch: { title?: string; description?: string }) => void; onClose: () => void }) {
  const [brief, setBrief] = useState(start.slice(0, 4000))
  const [tone, setTone] = useState('hopeful')
  const [title, setTitle] = useState('')
  const [short, setShort] = useState(false)
  const write = useDraftCampaign()
  const made = write.data
  const titles = made?.title_options ?? []

  return (
    <Modal isOpen onClose={onClose} title="Get help writing">
      <form
        className={a.form}
        onSubmit={(e) => {
          e.preventDefault()
          if (brief.trim().length < 10) return setShort(true)
          write.mutate({ brief: brief.trim(), need_type: needType || undefined, tone }, { onSuccess: (r) => setTitle(r.title_options?.[0] ?? '') })
        }}
      >
        <TextField
          label="What’s going on?"
          rows={4}
          maxLength={4000}
          value={brief}
          placeholder="We lost our home in a fire last week and need help with a deposit."
          error={short ? 'Write a sentence or two first' : undefined}
          onChange={(e) => {
            setBrief(e.target.value)
            setShort(false)
          }}
        />
        <SelectField label="How should it sound?" value={tone} onChange={setTone} options={TONES} />
        {write.isError && (
          <p className={a.problem} role="alert">
            {getApiErrorMessage(write.error, 'We couldn’t write a draft. Try again.')}
          </p>
        )}
        <Button type="submit" size="lg" variant={made ? 'secondary' : 'primary'} isLoading={write.isPending}>
          {made ? 'Write another' : 'Write a draft'}
        </Button>

        {made && (
          <div className={s.draft} aria-live="polite">
            {made.ai_unavailable && <p>The AI writer isn’t available right now, so this is a simple version of what you wrote.</p>}
            {titles.length > 0 && (
              <fieldset>
                <legend>Title</legend>
                {titles.map((x) => (
                  <label key={x}>
                    <input type="radio" name="draft-title" checked={title === x} onChange={() => setTitle(x)} />
                    {x}
                  </label>
                ))}
              </fieldset>
            )}
            {made.description && (
              <div>
                <strong>Story</strong>
                <p>{made.description}</p>
              </div>
            )}
            <p>Read it through before you use it. Everything in your campaign has to be true.</p>
            <Button type="button" size="lg" onClick={() => onUse({ ...(title && { title }), ...(made.description && { description: made.description }) })}>
              Use this draft
            </Button>
          </div>
        )}
      </form>
    </Modal>
  )
}
