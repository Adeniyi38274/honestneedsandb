'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { useApplyToOpportunity, useOpportunity } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import Shell, { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApplicationForm, isStandardKey, type FormField } from '@/features/business/applicationForms'
import { getApiErrorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import type { ApplicationAnswer, ApplicationPayload } from '@/types/business'
import { canJoin, dateOnly, list, noProfile, placeOf } from './data'
import { NoJob } from './Opportunities'
import s from './volunteer.module.css'

type Value = string | boolean

/** Questions change with the kind of work; features/business/applicationForms has the lists. */
export default function Apply({ id }: { id: string }) {
  const router = useRouter()
  const email = useAuthStore((state) => state.user?.email)
  const { data: o, isLoading, error, refetch } = useOpportunity(id)
  const apply = useApplyToOpportunity()
  const [values, setValues] = useState<Record<string, Value>>({ contact_email: email ?? '' })
  const [wrong, setWrong] = useState<Record<string, string>>({})
  if (isLoading) return <PageLoader label="Loading the form" />
  if (error && !o && !noProfile(error)) return <Failed what="this form" retry={refetch} />
  if (!o) return <NoJob />
  const back: [string, string] = [`/opportunities/${id}`, 'Back to the job']
  if (!canJoin(o))
    return (
      <Shell title="This job is taken" lead="Every place has been filled, or it has closed." back={back}>
        <Button as="link" href="/opportunities" size="lg">
          See other jobs
        </Button>
      </Shell>
    )
  const fields = getApplicationForm(o.category)

  const send = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    for (const f of fields) {
      const v = values[f.key]
      if (f.required && !String(v ?? '').trim()) errors[f.key] = 'This one needs an answer'
      else if (f.type === 'email' && v && !/^\S+@\S+\.\S+$/.test(String(v).trim())) errors[f.key] = 'That doesn’t look like an email address'
    }
    setWrong(errors)
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus())
      return
    }
    const text = (key: string) => String(values[key] ?? '').trim() || undefined
    const answers = fields.flatMap((f): ApplicationAnswer[] => {
      const v = values[f.key]
      if (isStandardKey(f.key) || v === undefined || v === '' || v === false) return []
      return [{ key: f.key, label: f.label, value: f.type === 'number' ? Number(v) : f.type === 'checkbox' ? true : String(v).trim() }]
    })
    const payload: ApplicationPayload = {
      contact_email: text('contact_email'),
      contact_phone: text('contact_phone'),
      message: text('message'),
      relevant_skills: list(String(values.relevant_skills ?? ''), 20),
      ...(answers.length && { application_answers: answers }),
    }
    try {
      await apply.mutateAsync({ opportunityId: id, payload })
      toast.success('Your application is in')
      router.push('/opportunities/applied')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Your application didn’t send. Try again.'))
    }
  }

  const control = (f: FormField) => {
    const value = values[f.key]
    const set = (v: Value) => setValues((x) => ({ ...x, [f.key]: v }))
    const label = f.required ? f.label : /\(optional\)|\?$/i.test(f.label) ? f.label : `${f.label} (optional)`
    // “Optional” is already in the label.
    const placeholder = f.placeholder?.startsWith('Optional') ? undefined : f.placeholder
    const shared = { label, error: wrong[f.key], hint: f.helper }
    const typed = { placeholder, maxLength: f.maxLength, value: String(value ?? ''), onChange: (e: { target: { value: string } }) => set(e.target.value) }
    if (f.type === 'checkbox')
      return (
        <label key={f.key} className={a.tick}>
          <input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} />
          {f.label}
        </label>
      )
    if (f.type === 'select') return <SelectField key={f.key} {...shared} value={String(value ?? '')} onChange={set} options={[['', 'Choose one'], ...(f.options ?? []).map((x): [string, string] => [x, x])]} />
    if (f.type === 'textarea') return <TextField key={f.key} {...shared} {...typed} rows={4} />
    return <Field key={f.key} {...shared} {...typed} type={f.type} min={f.min} max={f.max} autoComplete={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : undefined} />
  }

  return (
    <Shell title="Apply to help" lead={`${o.title}${o.business?.business_name ? ` with ${o.business.business_name}` : ''}`} back={back}>
      <div className={s.split}>
        <form noValidate onSubmit={send}>
          {fields.map(control)}
          <Button type="submit" size="xl" variant="gold" isLoading={apply.isPending} style={{ justifySelf: 'start' }}>
            Send application
          </Button>
        </form>
        <aside className={s.cardBox} aria-label="The job">
          <div className={s.timecard} style={{ clipPath: 'none' }}>
            <h2 style={{ fontSize: 28, overflowWrap: 'anywhere' }}>{o.title}</h2>
            <dl style={{ marginTop: 20 }}>
              {[
                ['Where', placeOf(o)],
                ['Each week', o.time_commitment?.hours_per_week ? `${o.time_commitment.hours_per_week} hours` : ''],
                ['Starts', dateOnly(o.start_date)],
                ['Apply by', dateOnly(o.end_date)],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </aside>
      </div>
    </Shell>
  )
}
