'use client'

import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, Check, FileImage, IdCard, Loader2, Lock, Trash2, UserRound } from 'lucide-react'
import { useSubmitIdentity, useUploadIdentityAsset, useVerificationStatus } from '@/api/hooks/useVerification'
import s from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { photoProblem } from '@/lib/images'
import type { DocumentType, IdentityAssetRef } from '@/types/profile'

type Tier = 'basic' | 'premium'
type Shot = 'front' | 'back' | 'selfie'
type Step = 'kind' | 'photos' | 'selfie' | 'check'

const TIERS: { key: Tier; name: string; price: string; note: string }[] = [
  { key: 'basic', name: 'ID+', price: '$9.99', note: 'We match your photo to your government ID.' },
  { key: 'premium', name: 'ID+ Premium', price: '$99', note: 'Our staff also check your address and social accounts by hand.' },
]
const DOCS: { key: DocumentType; label: string; back: boolean }[] = [
  { key: 'drivers_license', label: 'Driver’s license', back: true },
  { key: 'state_id', label: 'State ID', back: true },
  { key: 'passport', label: 'Passport', back: false },
]
const STEPS: { key: Step; short: string; title: string; lead: string }[] = [
  { key: 'kind', short: 'Your ID', title: 'Verify your identity', lead: 'It takes a few minutes. Have your ID ready.' },
  { key: 'photos', short: 'Photos', title: 'Photograph your ID', lead: 'Lay it flat in good light, with all four corners showing.' },
  { key: 'selfie', short: 'Your face', title: 'Now a photo of you', lead: 'Face the camera, without sunglasses or a hat.' },
  { key: 'check', short: 'Send', title: 'Check and send', lead: 'Make sure every word on your ID can be read.' },
]

export default function IdentityVerificationWizard() {
  const status = useVerificationStatus()
  const [sent, setSent] = useState(false)
  const back = (
    <Button as="link" href="/profile?tab=verification" size="lg">
      Back to your profile
    </Button>
  )

  if (status.isPending) return <PageLoader label="Checking your account" />
  if (status.isError)
    return (
      <StatePage sign="…" title="We couldn’t check your account" actions={<Button size="lg" isLoading={status.isFetching} onClick={() => status.refetch()}>Try again</Button>}>
        We need to know whether you’re already verified before you start.
      </StatePage>
    )
  if (status.data?.badges.identity_verified)
    return (
      <StatePage sign={<Check size={64} strokeWidth={3} />} title="Your identity is verified" actions={back}>
        There’s nothing more to do.
      </StatePage>
    )
  if (sent || status.data?.latest_submission?.status === 'pending')
    return (
      <StatePage sign={<IdCard size={64} />} title="We’re checking your ID" actions={back}>
        We’ll send you a notice when it’s done. You can carry on using Honest Need until then.
      </StatePage>
    )
  return <Wizard onSent={() => setSent(true)} />
}

function Wizard({ onSent }: { onSent: () => void }) {
  const upload = useUploadIdentityAsset()
  const submit = useSubmitIdentity()
  const [at, setAt] = useState(0)
  const [tier, setTier] = useState<Tier>('basic')
  const [kind, setKind] = useState<DocumentType>('drivers_license')
  const [shots, setShots] = useState<Partial<Record<Shot, IdentityAssetRef & { local: string }>>>({})
  const [busy, setBusy] = useState<Shot | null>(null)
  const [error, setError] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const step = STEPS[at]
  const doc = DOCS.find((d) => d.key === kind)!
  const plan = TIERS.find((t) => t.key === tier)!

  // Copies of an ID shouldn't outlive this page.
  const made = useRef<string[]>([])
  useEffect(() => {
    const urls = made.current
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const go = (to: number) => {
    setError('')
    setAt(to)
    window.scrollTo({ top: 0 })
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }))
  }

  const pick = (shot: Shot) => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const problem = photoProblem(file)
    setError(problem ?? '')
    if (problem) return
    setBusy(shot)
    try {
      const ref = await upload.mutateAsync(file)
      const local = URL.createObjectURL(file)
      made.current.push(local)
      setShots((all) => ({ ...all, [shot]: { ...ref, local } }))
    } catch {
      setError('That photo didn’t upload. Try again.')
    } finally {
      setBusy(null)
    }
  }

  const next = async () => {
    if (step.key === 'photos' && !shots.front) return setError(`Add a photo of ${doc.back ? 'the front of ' : ''}your ID`)
    if (step.key === 'photos' && doc.back && !shots.back) return setError('Add a photo of the back too')
    if (step.key === 'selfie' && !shots.selfie) return setError('Add a photo of your face')
    if (step.key !== 'check') return go(at + 1)
    const { front, back, selfie } = shots
    if (!front || !selfie) return
    const ref = ({ url, public_id }: IdentityAssetRef) => ({ url, public_id })
    try {
      await submit.mutateAsync({ tier, document_type: kind, front: ref(front), back: doc.back && back ? ref(back) : undefined, selfie: ref(selfie) })
      onSent()
    } catch {
      setError('We couldn’t send that. Your photos are still here, so try again.')
    }
  }

  const drop = (shot: Shot, label: string) => (
    <label className={s.drop} data-done={shots[shot] ? '' : undefined}>
      <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture={shot === 'selfie' ? 'user' : undefined} disabled={!!busy} onChange={pick(shot)} />
      {busy === shot ? <Loader2 size={34} className={s.spin} aria-hidden /> : shots[shot] ? <Check size={34} strokeWidth={3} aria-hidden /> : shot === 'selfie' ? <Camera size={34} aria-hidden /> : <FileImage size={34} aria-hidden />}
      {label}
      <small>{busy === shot ? 'Uploading' : shots[shot] ? 'Added. Choose again to replace it' : 'JPG, PNG, WebP or HEIC, up to 10 MB'}</small>
    </label>
  )

  return (
    <div className={s.page} data-quiet="">
      <div className={`${s.wrap} ${s.guide}`}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void next()
          }}
        >
          <ol className={s.progress}>
            {STEPS.map((x, i) => (
              <li key={x.key} data-done={i < at || undefined} aria-current={i === at ? 'step' : undefined}>
                {x.short}
              </li>
            ))}
          </ol>

          <div key={step.key} className={s.step}>
            <h1 ref={title} tabIndex={-1}>
              {step.title}
            </h1>
            <p className={s.lead}>{step.lead}</p>

            {step.key === 'kind' && (
              <>
                <fieldset className={s.choices} style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="sr-only">Which ID will you use?</legend>
                  {DOCS.map((d) => (
                    <label key={d.key} className={s.choice}>
                      <span>
                        {d.label}
                        <small>{d.back ? 'Front and back' : 'The page with your photo'}</small>
                      </span>
                      <input type="radio" name="kind" checked={kind === d.key} onChange={() => setKind(d.key)} />
                    </label>
                  ))}
                </fieldset>
                <h2 style={{ marginTop: 20 }}>Which check?</h2>
                <fieldset className={s.choices} style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="sr-only">Which check would you like?</legend>
                  {TIERS.map((t) => (
                    <label key={t.key} className={s.choice}>
                      <span>
                        {t.name}, {t.price} once
                        <small>{t.note}</small>
                      </span>
                      <input type="radio" name="tier" checked={tier === t.key} onChange={() => setTier(t.key)} />
                    </label>
                  ))}
                </fieldset>
                <p className={s.soft}>You won’t be charged on this page.</p>
              </>
            )}

            {step.key === 'photos' && (
              <>
                {drop('front', doc.back ? 'Front of your ID' : 'Photo page of your passport')}
                {doc.back && drop('back', 'Back of your ID')}
              </>
            )}
            {step.key === 'selfie' && drop('selfie', 'Take or choose a photo')}
            {step.key === 'check' && (
              <ul className={s.rows} style={{ marginTop: 0 }}>
                {[
                  ['ID', doc.label, 0],
                  ['Photos of it', doc.back ? 'Front and back added' : 'Added', 1],
                  ['Photo of you', 'Added', 2],
                  ['Check', `${plan.name}, ${plan.price}`, 0],
                ].map(([label, value, to]) => (
                  <li key={label} className={s.row}>
                    <span>
                      {value}
                      <small>{label}</small>
                    </span>
                    <Button type="button" variant="ghost" onClick={() => go(to as number)} aria-label={`Change: ${label}`}>
                      Change
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {error && (
              <p className={s.problem} role="alert">
                {error}
              </p>
            )}
          </div>

          <div className={s.actions}>
            {at > 0 ? (
              <Button type="button" variant="secondary" size="xl" onClick={() => go(at - 1)}>
                Back
              </Button>
            ) : (
              <Button as="link" href="/profile?tab=verification" variant="secondary" size="xl">
                Cancel
              </Button>
            )}
            <Button type="submit" size="xl" isLoading={submit.isPending} disabled={!!busy}>
              {step.key === 'check' ? 'Send for checking' : 'Continue'}
            </Button>
          </div>
        </form>

        <aside className={s.side}>
          {/* Shows the front, then turns for the back as each photo is added */}
          <div className={s.idcard} data-back={step.key === 'photos' && doc.back && shots.front ? '' : undefined} aria-hidden="true">
            <div>
              <section>
                <div className={s.idface}>
                  <UserRound size={54} />
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
                  {shots.selfie && <img src={shots.selfie.local} alt="" />}
                </div>
                <div className={s.idlines}>
                  {doc.label}
                  <i />
                  <i />
                  <i />
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
                {shots.front && step.key !== 'selfie' && step.key !== 'kind' && <img src={shots.front.local} alt="" />}
              </section>
              <section>
                <div className={s.strip} />
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
                {shots.back && <img src={shots.back.local} alt="" />}
              </section>
            </div>
          </div>
          <ul className={s.notes}>
            <li>
              <Lock size={20} aria-hidden /> Only the staff who check it can see your ID.
            </li>
            <li>
              <Trash2 size={20} aria-hidden /> Your photos are deleted 90 days after we’ve checked them.
            </li>
          </ul>
        </aside>
      </div>
    </div>
  )
}
