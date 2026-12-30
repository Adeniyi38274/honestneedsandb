'use client'

import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { Camera, Check, ChevronDown, HandCoins, Megaphone, Rocket, Search, Sparkles } from 'lucide-react'
import { useCreateCheckoutSession } from '@/api/hooks/useBoosts'
import { useCreateCampaign, usePublishCampaign } from '@/api/hooks/useCampaigns'
import a from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import { BoostCheckout } from '@/components/boost'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { PHOTO_TYPES, photoProblem } from '@/lib/images'
import { PLANS, type PlanKey } from '@/utils/plans'
import { minGift } from '@/utils/shareRewards'
import { useAuthStore } from '@/store/authStore'
import { CAMPAIGN_CATEGORY_GROUPS, CAMPAIGN_CATEGORY_OPTIONS, SHARING_PLATFORMS } from '@/utils/validationSchemas'
import Column from './Column'
import PayWays, { WAYS } from './PayWays'
import PlaceField from './PlaceField'
import PrayerFields from './PrayerFields'
import Preview from './Preview'
import s from './create.module.css'
import { amount, clearDraft, EMPTY, problems, readDraft, saveDraft, SERVER_FIELDS, stepsFor, toRequest, type Problems, type Setup, type StepKey } from './setup'
import WriteForMe from './WriteForMe'

const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n % 1 ? 2 : 0 })
const SIDE: Record<StepKey, number> = { kind: 0, need: 0, story: 0, goal: 1, paid: 2, prayers: 2, plan: 3, review: 3 }
const PLATFORMS = SHARING_PLATFORMS.map((p) => ({ id: p.id, name: p.id === 'twitter' ? 'X' : p.name }))
type Done = { id: string; title: string; status: 'active' | 'draft' | 'waiting'; plan: PlanKey; payNow?: boolean }

export default function CampaignSetup() {
  const user = useAuthStore((st) => st.user)
  const userId = user?.id ?? 'guest'
  // A link can start a certain kind of campaign or plan: /campaigns/new?type=sharing&plan=standard
  const link = useSearchParams()
  const asked = link.get('type')
  const plan: PlanKey = link.get('plan') === 'standard' ? 'standard' : 'free'
  const [v, setV] = useState<Setup>(() => ({ ...EMPTY, kind: asked === 'sharing' || asked === 'fundraising' ? asked : '', plan }))
  const [step, setStep] = useState<StepKey>('kind')
  const [errors, setErrors] = useState<Problems>({})
  const [draft, setDraft] = useState<Setup | null>(null)
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [writing, setWriting] = useState(false)
  const [failure, setFailure] = useState('')
  const [sending, setSending] = useState<'publish' | 'draft' | null>(null)
  // Set once the campaign exists, so trying again can't create it twice.
  const [made, setMade] = useState<{ id: string } | null>(null)
  const [done, setDone] = useState<Done | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const create = useCreateCampaign()
  const publish = usePublishCampaign()

  const steps = stepsFor(v.kind)
  const at = steps.findIndex((x) => x.key === step)
  const now = steps[at]

  useEffect(() => {
    const t = setTimeout(() => setDraft(readDraft(userId)))
    return () => clearTimeout(t)
  }, [userId])
  useEffect(() => {
    if (made || done) return
    const t = setTimeout(() => saveDraft(userId, v), 600)
    return () => clearTimeout(t)
  }, [v, userId, made, done])
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo])

  const set = (patch: Partial<Setup>) => {
    setV((old) => ({ ...old, ...patch }))
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([k]) => !(k in patch) && !('ways' in patch))))
    setFailure('')
  }
  const go = (to: StepKey) => {
    setStep(to)
    window.scrollTo({ top: 0 })
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }))
  }
  /** Shows what needs fixing and moves the cursor to the first one. */
  const show = (found: Problems) => {
    setErrors(found)
    requestAnimationFrame(() => {
      const first = document.querySelector<HTMLElement>('form [aria-invalid="true"], form [role="alert"]')
      first?.focus()
      first?.scrollIntoView({ block: 'center' })
    })
  }
  const next = () => {
    const found = problems(step, v)
    if (Object.keys(found).length) return show(found)
    setErrors({})
    go(steps[at + 1].key)
  }

  const pickPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const wrong = photoProblem(file)
    setErrors((old) => ({ ...old, photo: wrong ?? '' }))
    if (!wrong) setPhoto({ file, url: URL.createObjectURL(file) })
  }

  const send = async (how: 'publish' | 'draft') => {
    // Something earlier may have been changed after it was checked.
    for (const x of steps) {
      const found = problems(x.key, v)
      if (Object.keys(found).length) {
        go(x.key)
        return show(found)
      }
    }
    if (!agreed) return show({ agreed: 'Tick this before you carry on' })
    setSending(how)
    setFailure('')
    try {
      let id = made?.id
      if (!id) {
        const result = await create.mutateAsync({ data: toRequest(v), imageFile: photo?.file })
        id = result.id
        if (!id) throw new Error('no id')
        setMade({ id })
        clearDraft(userId)
      }
      if (how === 'draft') return setDone({ id, title: v.title, status: 'draft', plan: v.plan })
      const live = await publish.mutateAsync(id)
      const status = !live?.status || live.status === 'active' ? 'active' : 'waiting'
      setDone({ id, title: v.title, status, plan: v.plan, payNow: status === 'active' && v.plan === 'standard' })
    } catch (error) {
      const list = (error as { response?: { data?: { validationErrors?: { field: string; message: string }[] } } }).response?.data?.validationErrors ?? []
      const known = list.filter((x) => SERVER_FIELDS[x.field])
      if (known.length) {
        const order = steps.map((x) => x.key)
        const first = known.map((x) => SERVER_FIELDS[x.field][0]).sort((x, y) => order.indexOf(x) - order.indexOf(y))[0]
        go(first)
        return show(Object.fromEntries(known.map((x) => [SERVER_FIELDS[x.field][1], x.message])))
      }
      setFailure(list[0]?.message ?? getApiErrorMessage(error, 'Something went wrong on our side. Everything you wrote is still here, so try again.'))
    } finally {
      setSending(null)
    }
  }

  const goal = amount(v.goal)
  const budget = amount(v.budget)
  const each = amount(v.perShare)
  const shares = each > 0 ? Math.floor(budget / each) : 0
  const length = (
    <div>
      <Field label="For how many days?" inputMode="numeric" autoComplete="off" value={v.days} error={errors.days} hint={errors.days ? undefined : ends(Number(v.days))} onChange={(e) => set({ days: e.target.value.replace(/\D/g, '') })} />
      <Quick options={[14, 30, 60, 90]} name={(n) => `${n} days`} value={Number(v.days)} onPick={(n) => set({ days: String(n) })} />
    </div>
  )
  const figure = v.kind === 'sharing' ? (each > 0 ? money(each) : '$0') : money(goal)

  const column = (
    <Column
      side={done ? 0 : SIDE[step]}
      spin={!!done}
      sides={[
        <span key="a" style={{ display: 'contents' }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.url} alt="" draggable={false} />
          ) : (
            <span className={s.nophoto}>{(v.title.trim() || user?.displayName || 'H').charAt(0).toUpperCase()}</span>
          )}
          {v.plan === 'standard' && <em>Boosted</em>}
          <strong>{v.title.trim() || 'Your title goes here'}</strong>
          <small>{v.location || user?.displayName}</small>
        </span>,
        <span key="b" style={{ display: 'contents' }}>
          <small>{v.kind === 'sharing' ? 'For each gift a share brings' : 'Goal'}</small>
          <b data-long={figure.length > 7 || undefined}>{figure}</b>
          <small>{v.kind === 'sharing' ? `${shares.toLocaleString('en-US')} rewards to give` : `in ${v.days || 0} days`}</small>
        </span>,
        <span key="c" style={{ display: 'contents' }}>
          <strong>{v.ways.length ? 'Give with' : 'Ways to give'}</strong>
          <ul>
            {v.ways.slice(0, 4).map((w) => (
              <li key={w.type}>{WAYS.find(([t]) => t === w.type)?.[1]}</li>
            ))}
            {v.prayers.enabled && <li>Or say a prayer</li>}
          </ul>
        </span>,
      ]}
    />
  )

  if (done)
    return (
      <div className={a.page}>
        <div className={`${a.wrap} ${a.guide}`}>
          <Finished done={done} onPublished={(status) => setDone({ ...done, status })} />
          <aside className={a.side}>{column}</aside>
        </div>
      </div>
    )

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        {draft && step === 'kind' && !v.title && (
          <div className={s.resume}>
            <p>
              You started “{draft.title.trim() || 'a campaign'}” on this device. For your safety, payment details and photos aren’t kept.
            </p>
            <div className={a.buttons}>
              <Button
                onClick={() => {
                  setV(draft)
                  setDraft(null)
                  go(draft.kind ? 'story' : 'kind')
                }}
              >
                Carry on
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  clearDraft(userId)
                  setDraft(null)
                }}
              >
                Delete it
              </Button>
            </div>
          </div>
        )}
        <div className={a.guide}>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              if (step === 'review') void send('publish')
              else next()
            }}
          >
            <ol className={a.progress}>
              {steps.map((x, i) => (
                <li key={x.key} data-done={i < at || undefined} aria-current={i === at ? 'step' : undefined}>
                  {x.short}
                </li>
              ))}
            </ol>

            <div key={step} className={a.step}>
              <h1 ref={title} tabIndex={-1}>
                {now.title}
              </h1>
              <p className={a.lead}>{step === 'goal' && v.kind === 'sharing' ? 'People earn when their link brings you a gift. You choose how much, and the most you’ll spend.' : now.lead}</p>

              {step === 'kind' && (
                <>
                  <div className={s.kinds} role="radiogroup" aria-label="What do you need?">
                    <label className={s.kind}>
                      <HandCoins aria-hidden />
                      <span>
                        <strong>Money for a need</strong>
                        Set a goal and people give toward it.
                      </span>
                      <input type="radio" name="kind" checked={v.kind === 'fundraising'} onChange={() => set({ kind: 'fundraising' })} />
                    </label>
                    <label className={s.kind}>
                      <Megaphone aria-hidden />
                      <span>
                        <strong>More people to know</strong>
                        Reward people whose sharing brings gifts, from a budget you set.
                      </span>
                      <input type="radio" name="kind" checked={v.kind === 'sharing'} onChange={() => set({ kind: 'sharing' })} />
                    </label>
                  </div>
                  <Problem text={errors.kind} />
                </>
              )}

              {step === 'need' && <Needs value={v.category} error={errors.category} onPick={(category) => set({ category })} />}

              {step === 'story' && (
                <>
                  <div>
                    <Button type="button" variant="secondary" icon={Sparkles} onClick={() => setWriting(true)}>
                      Get help writing
                    </Button>
                  </div>
                  <Field label="Title" maxLength={200} value={v.title} error={errors.title} hint="Say who it’s for and what they need, such as “A safe car for Tariq’s night shifts”" onChange={(e) => set({ title: e.target.value })} />
                  <TextField
                    label="Story"
                    rows={9}
                    maxLength={30000}
                    value={v.description}
                    error={errors.description}
                    hint={v.description.length > 25000 ? `${v.description.length.toLocaleString('en-US')} of 30,000 characters` : undefined}
                    onChange={(e) => set({ description: e.target.value })}
                  />
                  {photo ? (
                    <Preview src={photo.url} name={photo.file.name}>
                      <div>
                        <Button type="button" size="sm" variant="secondary" onClick={() => setPhoto(null)}>
                          Remove photo
                        </Button>
                      </div>
                    </Preview>
                  ) : (
                    <label className={a.drop}>
                      <input type="file" accept={PHOTO_TYPES} onChange={pickPhoto} />
                      <Camera size={34} aria-hidden />
                      Add a photo
                      <small>JPG, PNG, WebP or HEIC, up to 10 MB</small>
                    </label>
                  )}
                  <Problem text={errors.photo} />
                  <PlaceField value={v.location} error={errors.location} onChange={(location) => set({ location })} />
                </>
              )}

              {step === 'goal' && v.kind !== 'sharing' && (
                <>
                  <div>
                    <Field label="How much do you need?" lead="$" inputMode="decimal" autoComplete="off" value={v.goal} error={errors.goal} onChange={(e) => set({ goal: e.target.value })} />
                    <Quick options={[500, 1000, 2500, 5000]} name={money} value={goal} onPick={(n) => set({ goal: String(n) })} />
                  </div>
                  {length}
                </>
              )}

              {step === 'goal' && v.kind === 'sharing' && (
                <>
                  <div className={a.pair}>
                    <Field label="Total budget" lead="$" inputMode="decimal" autoComplete="off" value={v.budget} error={errors.budget} onChange={(e) => set({ budget: e.target.value })} />
                    <Field label="Reward for each gift" lead="$" inputMode="decimal" autoComplete="off" value={v.perShare} error={errors.perShare} onChange={(e) => set({ perShare: e.target.value })} />
                  </div>
                  {shares > 0 && (
                    <p className={s.pays} aria-live="polite">
                      Pays for <strong>{shares.toLocaleString('en-US')}</strong> {shares === 1 ? 'reward' : 'rewards'}. Someone earns {money(each)} when their link brings a gift of {money(minGift(each))} or more.
                    </p>
                  )}
                  <div>
                    <label className={a.tick}>
                      <input type="checkbox" checked={v.consent} aria-invalid={!!errors.consent} onChange={(e) => set({ consent: e.target.checked })} />
                      I’ll pay people their rewards myself, from this budget
                      <small>Honest Need keeps track of who has earned what. It doesn’t hold or guarantee the money.</small>
                    </label>
                  </div>
                  <Problem text={errors.consent} />
                  <div>
                    <h2 className={a.minor}>Where can people share it?</h2>
                    <div className={a.chips} style={{ marginTop: 14 }}>
                      {PLATFORMS.map((p) => {
                        const on = v.platforms.includes(p.id)
                        return (
                          <button key={p.id} type="button" aria-pressed={on} onClick={() => set({ platforms: on ? v.platforms.filter((x) => x !== p.id) : [...v.platforms, p.id] })}>
                            {p.name}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <Problem text={errors.platforms} />
                  <div className={a.pair}>
                    <Field label="Donation goal (optional)" lead="$" inputMode="decimal" autoComplete="off" value={v.goal} error={errors.goal} hint="If you’d like donations as well" onChange={(e) => set({ goal: e.target.value })} />
                    <Field label="Share goal (optional)" inputMode="numeric" autoComplete="off" value={v.reach} hint="How many shares you’re aiming for" onChange={(e) => set({ reach: e.target.value.replace(/\D/g, '') })} />
                  </div>
                  {length}
                </>
              )}

              {step === 'paid' && (
                <>
                  {v.kind === 'sharing' && goal < 5 && <p className={a.soft}>You haven’t set a donation goal, so you can skip this.</p>}
                  <PayWays ways={v.ways} errors={errors} onChange={(ways) => set({ ways })} />
                </>
              )}

              {step === 'prayers' && <PrayerFields value={v.prayers} onChange={(prayers) => set({ prayers })} />}

              {step === 'plan' && (
                <div className={`${s.kinds} ${s.plans}`} role="radiogroup" aria-label="Choose your plan">
                  {(Object.keys(PLANS) as PlanKey[]).map((key) => (
                    <label key={key} className={s.kind}>
                      <span>
                        <strong>{PLANS[key].name}</strong>
                        <b>${PLANS[key].price}</b>
                        {PLANS[key].text}
                      </span>
                      <ul>
                        {PLANS[key].perks.map((x) => (
                          <li key={x}>
                            <Check aria-hidden />
                            {x}
                          </li>
                        ))}
                      </ul>
                      <input type="radio" name="plan" checked={v.plan === key} onChange={() => set({ plan: key })} />
                    </label>
                  ))}
                </div>
              )}

              {step === 'review' && (
                <>
                  <dl className={s.check}>
                    <Row name="Title" onChange={() => go('story')}>
                      {v.title}
                    </Row>
                    {v.kind === 'fundraising' && (
                      <Row name="For" onChange={() => go('need')}>
                        {CAMPAIGN_CATEGORY_OPTIONS.find((c) => c.id === v.category)?.name}
                      </Row>
                    )}
                    <Row name="Story" onChange={() => go('story')}>
                      <span className={s.clamp}>{v.description}</span>
                    </Row>
                    <Row name="Photo" onChange={() => go('story')}>
                      {photo ? 'Added' : 'None. Campaigns with a photo are easier to trust.'}
                    </Row>
                    <Row name="Place" onChange={() => go('story')}>
                      {v.location || 'Not given'}
                    </Row>
                    {v.kind === 'sharing' && (
                      <Row name="Sharing" onChange={() => go('goal')}>
                        {money(each)} for each gift a share brings, up to {money(budget)}
                      </Row>
                    )}
                    <Row name="Goal" onChange={() => go('goal')}>
                      {v.kind === 'sharing' ? (goal >= 5 ? money(goal) : 'No donation goal') : `${money(goal)} in ${v.days} days`}{v.kind === 'sharing' && `, for ${v.days} days`}
                    </Row>
                    <Row name="Paid by" onChange={() => go('paid')}>
                      {v.ways.map((w) => WAYS.find(([t]) => t === w.type)?.[1]).join(', ') || 'Nothing yet'}
                    </Row>
                    <Row name="Prayers" onChange={() => go('prayers')}>
                      {v.prayers.enabled ? 'On' : 'Off'}
                    </Row>
                    <Row name="Plan" onChange={() => go('plan')}>
                      {v.plan === 'standard' ? `Standard, $${PLANS.standard.price} for ${PLANS.standard.days} days. You pay by card once your campaign is live.` : 'Free'}
                    </Row>
                  </dl>
                  <label className={a.tick}>
                    <input
                      type="checkbox"
                      checked={agreed}
                      aria-invalid={!!errors.agreed}
                      onChange={(e) => {
                        setAgreed(e.target.checked)
                        setErrors({})
                      }}
                    />
                    <span>
                      Everything here is true, and I agree to the{' '}
                      <a className={a.link} href="/terms" target="_blank" rel="noopener noreferrer">
                        Terms
                      </a>{' '}
                      and{' '}
                      <a className={a.link} href="/privacy-policy" target="_blank" rel="noopener noreferrer">
                        Privacy Policy
                      </a>
                    </span>
                  </label>
                  <Problem text={errors.agreed} />
                  {failure && (
                    <p className={a.problem} role="alert">
                      {made ? 'Your campaign is saved as a draft, but it isn’t live yet. ' : ''}
                      {failure}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className={a.actions}>
              {at > 0 ? (
                <Button type="button" variant="secondary" size="xl" disabled={!!sending || !!made} onClick={() => go(steps[at - 1].key)}>
                  Back
                </Button>
              ) : (
                <Button as="link" href="/dashboard" variant="secondary" size="xl">
                  Cancel
                </Button>
              )}
              <Button type="submit" size="xl" variant={step === 'review' ? 'gold' : 'primary'} isLoading={sending === 'publish'} disabled={sending === 'draft'}>
                {step !== 'review' ? 'Continue' : v.plan === 'standard' ? `Publish and pay $${PLANS.standard.price}` : 'Publish campaign'}
              </Button>
            </div>
            {step === 'review' ? (
              <p className={s.saved}>
                <Button type="button" variant="ghost" isLoading={sending === 'draft'} disabled={sending === 'publish'} onClick={() => send('draft')}>
                  Save it without publishing
                </Button>
              </p>
            ) : (
              (v.title.trim() || v.description.trim()) && <p className={s.saved}>Your words are saved on this device as you go.</p>
            )}
          </form>

          <aside className={a.side}>{column}</aside>
        </div>
      </div>
      {writing && (
        <WriteForMe
          start={v.description}
          needType={v.category}
          onClose={() => setWriting(false)}
          onUse={(patch) => {
            set(patch)
            setWriting(false)
          }}
        />
      )}
    </div>
  )
}

const ends = (days: number) =>
  days >= 7 && days <= 365 ? `Ends ${new Date(Date.now() + days * 864e5).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` : 'Between 7 and 365'

const Problem = ({ text }: { text?: string }) =>
  text ? (
    <p className={a.problem} role="alert">
      {text}
    </p>
  ) : null

function Quick({ options, name, value, onPick }: { options: number[]; name: (n: number) => string; value: number; onPick: (n: number) => void }) {
  return (
    <div className={s.quick}>
      {options.map((n) => (
        <button key={n} type="button" aria-pressed={value === n} onClick={() => onPick(n)}>
          {name(n)}
        </button>
      ))}
    </div>
  )
}

function Row({ name, children, onChange }: { name: string; children: React.ReactNode; onChange: () => void }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
      <button type="button" onClick={onChange} aria-label={`Change ${name.toLowerCase()}`}>
        Change
      </button>
    </div>
  )
}

/** Over a hundred needs, kept in drawers, with a search across all of them. */
function Needs({ value, error, onPick }: { value: string; error?: string; onPick: (id: string) => void }) {
  const [find, setFind] = useState('')
  const holds = (g: (typeof CAMPAIGN_CATEGORY_GROUPS)[number]) => g.categories.find((c) => c.id === value)
  const [open, setOpen] = useState(() => CAMPAIGN_CATEGORY_GROUPS.find(holds)?.id ?? '')
  const q = find.trim().toLowerCase()
  const hits = q ? CAMPAIGN_CATEGORY_GROUPS.flatMap((g) => (g.name.toLowerCase().includes(q) ? g.categories : g.categories.filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(q)))) : []
  const chip = (c: { id: string; name: string }) => (
    <button key={c.id} type="button" aria-pressed={value === c.id} onClick={() => onPick(c.id)}>
      {c.name}
    </button>
  )
  return (
    <>
      <Field label="Search" type="search" lead={<Search size={20} aria-hidden />} placeholder="Rent, surgery, school supplies" value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
      <Problem text={error} />
      {q ? (
        <div className={a.chips}>
          {hits.map(chip)}
          {hits.length === 0 && <p className={a.soft}>Nothing matches “{find.trim()}”. Pick the closest one, or choose “Something else”.</p>}
          {chip({ id: 'other', name: 'Something else' })}
        </div>
      ) : (
        <ul className={s.drawers}>
          {CAMPAIGN_CATEGORY_GROUPS.map((g) => (
            <li key={g.id}>
              <button type="button" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? '' : g.id)}>
                <span>
                  {g.name}
                  {holds(g) && <small>{holds(g)?.name}</small>}
                </span>
                <ChevronDown aria-hidden />
              </button>
              {open === g.id && <div className={`${a.chips} ${s.drawer}`}>{g.categories.map(chip)}</div>}
            </li>
          ))}
          <li>
            <div className={a.chips} style={{ padding: '18px 0' }}>
              {chip({ id: 'other', name: 'Something else' })}
            </div>
          </li>
        </ul>
      )}
    </>
  )
}

function Finished({ done, onPublished }: { done: Done; onPublished: (status: Done['status']) => void }) {
  const [boosting, setBoosting] = useState(false)
  const publish = usePublishCampaign()
  const checkout = useCreateCheckoutSession()
  const [leaving, setLeaving] = useState(false)
  const started = useRef(false)
  const standard = done.plan === 'standard'

  // The campaign is already live, so a payment that fails or is abandoned only
  // means it stays on Free. Stripe sends people back to the campaign's own page.
  const pay = async () => {
    try {
      const { checkout_url } = await checkout.mutateAsync({ campaign_id: done.id, tier: 'pro' })
      if (!checkout_url) return
      setLeaving(true)
      window.location.assign(checkout_url)
    } catch {
      // checkout.isError shows it below.
    }
  }
  const payNow = useEffectEvent(() => void pay())
  useEffect(() => {
    if (!done.payNow || started.current) return
    started.current = true
    payNow()
  }, [done.payNow])
  // Pressing Back on the payment page can bring this one back exactly as it was left.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && setLeaving(false)
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [])
  const opening = checkout.isPending || leaving
  const unopened = checkout.isError || (checkout.isSuccess && !checkout.data?.checkout_url)

  const words = {
    active: ['Your campaign is live', 'Send it to the people who know you best first. They’re the most likely to help, and others follow.'],
    waiting: ['Your campaign is with our team', 'We’ll look it over before it goes live, and let you know when it does.'],
    draft: ['Your campaign is saved', 'Only you can see it. Publish it when you’re ready.'],
  }[done.status]
  return (
    <div className={a.step}>
      <h1 role="status">{words[0]}</h1>
      <p className={a.lead}>{standard && opening ? 'Now we’re opening the payment page for Standard.' : words[1]}</p>
      {standard && !opening && (
        <p className={s.unpaid}>
          {done.status === 'active'
            ? `You chose Standard. It starts once you’ve paid the $${PLANS.standard.price}.`
            : `You chose Standard. Nothing has been charged. You can pay the $${PLANS.standard.price} once your campaign is live.`}
        </p>
      )}
      {unopened && <Problem text="The payment page didn’t open, so nothing was charged. Your campaign is live on the Free plan." />}
      {publish.isError && <Problem text={getApiErrorMessage(publish.error, 'It didn’t publish. Try again.')} />}
      <div className={a.buttons}>
        {done.status === 'draft' && (
          <Button size="xl" variant="gold" isLoading={publish.isPending} onClick={() => publish.mutate(done.id, { onSuccess: (c) => onPublished(!c?.status || c.status === 'active' ? 'active' : 'waiting') })}>
            Publish now
          </Button>
        )}
        {standard && done.status === 'active' && (
          <Button size="xl" variant="gold" isLoading={opening} onClick={pay}>
            Pay ${PLANS.standard.price} for Standard
          </Button>
        )}
        <Button as="link" href={`/campaigns/${done.id}`} size="xl" variant={done.status === 'draft' || standard ? 'secondary' : 'primary'}>
          {done.status === 'active' ? 'See it and share it' : 'See your campaign'}
        </Button>
        {done.status === 'active' && !standard && (
          <Button size="xl" variant="secondary" icon={Rocket} onClick={() => setBoosting(true)}>
            Boost it
          </Button>
        )}
      </div>
      <p>
        <a className={a.link} href="/dashboard">
          Go to your dashboard
        </a>
      </p>
      <Modal isOpen={boosting} onClose={() => setBoosting(false)} title="Boost your campaign">
        <BoostCheckout campaignId={done.id} campaignTitle={done.title} onSuccess={() => setBoosting(false)} onCancel={() => setBoosting(false)} />
      </Modal>
    </div>
  )
}
