'use client'

import { useRef, useState, type FormEvent } from 'react'
import { BadgeCheck, FileCheck2, FileUp, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { useSubmitBusinessVerification, useUploadBusinessPaper } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField } from '@/components/account/Field'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import type { BusinessDocumentType, OwnBusinessProfile, PaperRef } from '@/types/business'
import { PAPERS } from './data'
import s from './business.module.css'

type Doc = PaperRef & { type: BusinessDocumentType; file: string }

/** Send papers in, and see where the check has got to. */
export default function Verify({ b }: { b: OwnBusinessProfile }) {
  const submit = useSubmitBusinessVerification()
  const upload = useUploadBusinessPaper()
  const cert = useRef<HTMLDivElement>(null)
  useScrollProgress(cert, (p) => cert.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.9, end: () => 0, calm: 0.4 })
  const [name, setName] = useState(b.verification?.legal_business_name || b.business_name)
  const [number, setNumber] = useState(b.verification?.registration_number ?? '')
  const [tax, setTax] = useState('')
  const [kind, setKind] = useState<BusinessDocumentType>('business_registration')
  const [docs, setDocs] = useState<Doc[]>([])
  const [error, setError] = useState('')
  const status = b.verification_status
  const last = b.verification
  const asked = last?.status === 'needs_more_info'
  const waiting = status === 'pending' && !asked
  const canSend = status !== 'verified' && !waiting

  const add = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!/^image\//.test(file.type) && file.type !== 'application/pdf' && !/\.hei[cf]$/i.test(file.name)) return setError('Choose a PDF or a photo of the document')
    if (docs.length >= 10) return setError('You can send up to 10 papers at once')
    if (file.size > 10 * 1024 * 1024) return setError('That file is over 10 MB. Choose a smaller one')
    setError('')
    try {
      const saved = await upload.mutateAsync(file)
      setDocs((x) => [...x, { ...saved, type: kind, file: file.name }])
    } catch (err) {
      setError(getApiErrorMessage(err, 'That document didn’t upload. Try again.'))
    }
  }
  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return setError('Enter the business’s legal name')
    if (!docs.length) return setError('Add at least one document')
    setError('')
    try {
      await submit.mutateAsync({ legal_business_name: name.trim(), registration_number: number.trim() || undefined, tax_id: tax.trim() || undefined, documents: docs.map((d) => ({ document_type: d.type, public_id: d.public_id, format: d.format })) })
      setDocs([])
      toast.success('Your papers are with us')
      window.scrollTo({ top: 0 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Your papers didn’t send. Try again.'))
    }
  }
  const done = status === 'verified'
  const steps: [string, boolean][] = [
    ['Legal name', done || waiting || name.trim().length > 1],
    ['Papers', done || waiting || docs.length > 0],
    ['Our check', done],
  ]
  return (
    <div className={s.formGrid}>
      <div style={{ display: 'grid', gap: 36 }}>
        <div>
          <h1 style={{ fontSize: 'clamp(38px, 5vw, 64px)' }}>{done ? 'You’re verified' : waiting ? 'We’re checking your papers' : 'Get verified'}</h1>
          <p className={a.lead}>
            {done
              ? 'A verified mark shows on your page, your jobs and your giveaways.'
              : waiting
                ? `You sent them ${when(last?.submitted_at) || 'recently'}. We’ll put a verified mark on your page once we’ve checked them.`
                : 'Send one or more official papers. Once we’ve checked them, a verified mark shows on your page.'}
          </p>
        </div>
        {!done && !waiting && (asked || status === 'rejected') && (
          <div className={s.notice} data-tone={asked ? 'wait' : 'bad'} role="status">
            <h2 className={a.minor}>{asked ? 'We need a little more' : 'We couldn’t approve this yet'}</h2>
            <p>{last?.rejection_reason || last?.review_notes || 'Check that the papers are clear, in date and show your legal name. Then send them again.'}</p>
          </div>
        )}
        {canSend && (
          <form className={a.form} noValidate onSubmit={send}>
            <Field label="Legal business name" maxLength={200} value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Registration number (optional)" maxLength={60} value={number} onChange={(e) => setNumber(e.target.value)} />
            <Field label="Tax ID (optional)" autoComplete="off" maxLength={60} value={tax} onChange={(e) => setTax(e.target.value)} />
            <SelectField label="What are you adding?" value={kind} onChange={(x) => setKind(x as BusinessDocumentType)} options={Object.entries(PAPERS)} />
            <label className={a.drop}>
              <input type="file" accept="image/*,application/pdf" disabled={upload.isPending} onChange={(e) => add(e.target)} />
              <FileUp size={30} aria-hidden />
              {upload.isPending ? 'Uploading…' : `Add ${PAPERS[kind].toLowerCase()}`}
              <small>PDF or photo, up to 10 MB</small>
            </label>
            {docs.length > 0 && (
              <ul className={s.docs}>
                {docs.map((d) => (
                  <li key={d.public_id}>
                    <FileCheck2 size={22} aria-hidden />
                    <span>
                      {PAPERS[d.type]}
                      <small>{d.file}</small>
                    </span>
                    <button type="button" aria-label={`Remove ${d.file}`} onClick={() => setDocs((x) => x.filter((y) => y !== d))}>
                      <Trash2 size={20} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {error && (
              <p className={a.problem} role="alert">
                {error}
              </p>
            )}
            <p className={a.soft}>Only our team can open these. We delete them 90 days after we’ve decided.</p>
            <Button type="submit" size="xl" disabled={upload.isPending} isLoading={submit.isPending} style={{ justifySelf: 'start' }}>
              Send for checking
            </Button>
          </form>
        )}
      </div>
      <div ref={cert} className={s.cert} aria-hidden="true">
        <div>
          <small>Honest Need</small>
          <strong>{name.trim() || 'Your business'}</strong>
          <ul>
            {steps.map(([label, on]) => (
              <li key={label} data-in={on || undefined}>
                {label}
              </li>
            ))}
          </ul>
          {done && (
            <span className={s.seal}>
              <BadgeCheck size={42} />
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
