'use client'

import { useState, type ReactNode } from 'react'
import { toast } from 'react-toastify'
import { SelectField, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { getApiErrorMessage } from '@/lib/api'
import { Button } from './Button'

export interface Question {
  title: string
  text?: ReactNode
  /** Asks for words, kept with the decision. */
  label?: string
  /** Fewest letters accepted. 0 leaves it optional. */
  least?: number
  start?: string
  /** Asks to pick one instead. */
  choices?: [string, string][]
  action: string
  danger?: boolean
  done?: string
  run: (words: string) => Promise<unknown>
}

/** Checks before anything that's hard to undo. What was typed stays put if it fails. */
export function Ask({ q, onClose }: { q: Question | null; onClose: () => void }) {
  return q && <Asking q={q} onClose={onClose} />
}

function Asking({ q, onClose }: { q: Question; onClose: () => void }) {
  const [text, setText] = useState(q.start ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const least = q.least ?? 0
  const go = async () => {
    const typed = text.trim()
    if (q.choices && !typed) return setError('Choose one')
    if (q.label && typed.length < least) return setError(least > 1 && typed ? `Write at least ${least} letters` : 'Write a reason')
    setBusy(true)
    try {
      await q.run(typed)
      if (q.done) toast.success(q.done)
      onClose()
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.'))
      setBusy(false)
    }
  }
  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={q.title}
      footer={
        <>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button variant={q.danger ? 'danger' : 'primary'} size="lg" isLoading={busy} onClick={go}>
            {q.action}
          </Button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 22 }}>
        {q.text && <div>{q.text}</div>}
        {q.choices ? (
          <SelectField label={q.label ?? 'Reason'} value={text} error={error} onChange={setText} options={[['', 'Choose one'], ...q.choices]} />
        ) : (
          q.label && <TextField label={q.label + (least ? '' : ' (optional)')} value={text} error={error} onChange={(e) => setText(e.target.value)} rows={4} />
        )}
      </div>
    </Modal>
  )
}
