'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, CalendarX2, Clock3, CloudOff, ImageUp, SearchX, UserRound, X } from 'lucide-react'
import { useCampaign, useWaysToPay } from '@/api/hooks/useCampaigns'
import { useCreateDonation } from '@/api/hooks/useDonations'
import { donationService } from '@/api/services/donationService'
import { PaymentDirectory } from '@/components/campaign/PaymentDirectory'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { toast } from 'react-toastify'
import { getApiErrorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { dollars } from '@/utils/campaignFigures'
import { paymentLabel, type PaymentMethod } from '@/utils/paymentMethods'
import { donationAmountSchema } from '@/utils/validationSchemas'
import Receipt, { type ReceiptLine } from './Receipt'
import s from './donate.module.css'

const PRESETS = [10, 25, 50, 100, 250, 500]
const STEPS = ['Amount', 'Send it', 'Confirm']
const MAX_PROOF = 5 * 1024 * 1024
const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const money = (n: number) => dollars(Math.round(n * 100))

type Draft = { step: number; amount: string; method: number | null; key?: string }
const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`

/** People often leave for their payment app here, so the gift survives a reload in this tab. */
const draftKey = (id: string) => `donation_draft_${id}`
const readDraft = (id: string, methods: number): Draft => {
  const empty: Draft = { step: 0, amount: '25', method: null }
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey(id)) || 'null') as Draft | null
    if (!saved || (saved.method !== null && saved.method >= methods)) return empty
    return { ...empty, ...saved }
  } catch {
    return empty
  }
}

interface Gift {
  id: string
  amount: number
  method: string
}

function Steps({ campaignId, creator, methods, title, onDone }: {
  campaignId: string
  creator: string
  methods: PaymentMethod[]
  title: string
  onDone: (gift: Gift) => void
}) {
  const searchParams = useSearchParams()
  const [draft, setDraft] = useState(() => readDraft(campaignId, methods.length))
  const [proof, setProof] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [over, setOver] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const { mutateAsync: createDonation } = useCreateDonation()

  const { step } = draft
  const method = draft.method === null ? null : methods[draft.method]
  const checked = donationAmountSchema.safeParse({ amount: Math.round(Number(draft.amount) * 100) / 100 })
  const amount = checked.success ? checked.data.amount : 0

  const update = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch }
    // A changed gift is a new gift. Trying the same one again isn't.
    if ('amount' in patch || 'method' in patch || !next.key) next.key = newKey()
    setError('')
    setDraft(next)
    sessionStorage.setItem(draftKey(campaignId), JSON.stringify(next))
  }
  const go = (to: number) => {
    update({ step: to })
    window.scrollTo({ top: 0 })
    // Move keyboard and screen reader users to the new step too.
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }

  const addProof = (file?: File) => {
    if (!file) return
    if (!PROOF_TYPES.includes(file.type)) return setError('Use a JPG, PNG or WebP picture.')
    if (file.size > MAX_PROOF) return setError('That picture is over 5 MB. Try a smaller one.')
    setError('')
    setProof(file)
  }

  const finish = async () => {
    if (!method) return
    setSending(true)
    try {
      const referralCode = searchParams.get('ref') || sessionStorage.getItem(`referral_code_${campaignId}`) || undefined
      // The API wraps the record as { data: { _id, transaction_id } }; older replies are flat.
      const result = (await createDonation({
        campaignId,
        amount,
        paymentMethod: method.type,
        referralCode,
        idempotencyKey: draft.key,
        sent: true,
      })) as unknown as {
        id?: string
        transactionId?: string
        data?: { _id?: string; transaction_id?: string }
      }
      const publicId = result?.data?.transaction_id || result?.transactionId
      const id = result?.data?._id || result?.id || publicId
      // The gift is already recorded and marked as sent, so a failed picture must not undo it.
      if (id && proof)
        await donationService
          .uploadDonationProof(campaignId, id, proof)
          .catch(() => toast.info('Your gift is recorded, but the picture didn’t upload.'))
      sessionStorage.removeItem(draftKey(campaignId))
      onDone({ id: publicId || id || '', amount, method: paymentLabel(method.type) })
      window.scrollTo({ top: 0 })
    } catch (e) {
      setError(getApiErrorMessage(e, 'Your gift wasn’t recorded. Nothing was charged here, so it’s safe to try again.'))
      setSending(false)
    }
  }

  const next = (e: React.FormEvent) => {
    e.preventDefault()
    if (step === 0) return checked.success ? go(1) : setError(checked.error.issues[0].message)
    if (step === 1) return method ? go(2) : setError('Choose how you’ll send it.')
    void finish()
  }

  const lines: ReceiptLine[] = [
    ['Your gift', money(amount), true],
    ['Honest Need fee', 'None'],
    [`${upper(creator)} receives`, money(amount)],
    ['Sent with', method ? paymentLabel(method.type) : 'Not chosen yet'],
  ]

  return (
    <div className={s.layout} data-quiet>
      <form onSubmit={next} noValidate>
        <ol className={s.steps} aria-label="Steps">
          {STEPS.map((name, i) => (
            <li key={name} aria-current={i === step ? 'step' : undefined} data-done={i < step || undefined}>
              {name}
            </li>
          ))}
        </ol>

        <div className={s.step} key={step}>
          {step === 0 && (
            <>
              <h1 ref={heading} tabIndex={-1}>
                How much would you like to give?
              </h1>
              <label className={s.amount}>
                <span className="sr-only">Amount in dollars</span>
                <i aria-hidden>$</i>
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={10000}
                  step="0.01"
                  value={draft.amount}
                  aria-invalid={!!error || undefined}
                  onChange={(e) => update({ amount: e.target.value })}
                />
              </label>
              <div className={s.presets} role="group" aria-label="Common amounts">
                {PRESETS.map((p) => (
                  <button key={p} type="button" aria-pressed={Number(draft.amount) === p} onClick={() => update({ amount: String(p) })}>
                    ${p}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 ref={heading} tabIndex={-1}>
                Send {money(amount)} to {creator}
              </h1>
              <p>Pick a way to pay, then send it from your own app. Honest Need never holds the money.</p>
              <PaymentDirectory
                paymentMethods={methods}
                creatorName={creator}
                selected={method}
                onMethodSelect={(m) => update({ method: methods.indexOf(m) })}
              />
            </>
          )}

          {step === 2 && (
            <>
              <h1 ref={heading} tabIndex={-1}>
                Let {creator} know it’s on the way
              </h1>
              <p>A screenshot of the payment helps {creator} find it faster. You can skip this.</p>
              <div className={s.proof} data-over={over || undefined}>
                {proof ? (
                  <p>
                    <span>{proof.name}</span>
                    <button type="button" onClick={() => setProof(null)} aria-label="Remove screenshot">
                      <X size={20} aria-hidden />
                    </button>
                  </p>
                ) : (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault()
                      setOver(true)
                    }}
                    onDragLeave={() => setOver(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setOver(false)
                      addProof(e.dataTransfer.files[0])
                    }}
                  >
                    <ImageUp size={28} aria-hidden />
                    Add a screenshot
                    <small>JPG, PNG or WebP, up to 5 MB</small>
                    <input type="file" accept={PROOF_TYPES.join()} onChange={(e) => addProof(e.target.files?.[0])} />
                  </label>
                )}
              </div>
              <p>
                Only confirm once you’ve sent the money. Your gift counts toward the goal when {creator} confirms it arrived.
              </p>
            </>
          )}
        </div>

        <p role="alert" className={s.error}>
          {error}
        </p>
        <div className={s.actions} data-action-bar>
          {step > 0 && (
            <Button type="button" size="lg" variant="secondary" disabled={sending} onClick={() => go(step - 1)}>
              Back
            </Button>
          )}
          <Button type="submit" size="lg" variant={step === 2 ? 'gold' : 'primary'} isLoading={sending}>
            {['Continue', `I’ve sent ${money(amount)}`, `Confirm I sent ${money(amount)}`][step]}
          </Button>
        </div>
      </form>

      <aside className={s.side} aria-label="Your gift">
        <Receipt title={title} by={named(creator)} lines={lines} />
      </aside>
    </div>
  )
}

/** The API doesn't always send the organizer's name. */
const UNNAMED = 'the organizer'
const named = (creator: string) => (creator === UNNAMED ? undefined : creator)
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function ThankYou({ gift, creator, title, campaignId }: { gift: Gift; creator: string; title: string; campaignId: string }) {
  return (
    <div className={s.thanks}>
      <div>
        <h1>Thank you. {upper(creator)} will be glad to hear from you.</h1>
        <p>
          We’ve asked {creator} to confirm your {money(gift.amount)} arrived. Once they do, it counts toward the goal. You can follow
          it in your donations.
        </p>
        <div className={s.actions}>
          <Button as="link" size="lg" href={`/campaigns/${campaignId}`}>
            Back to the campaign
          </Button>
          <Button as="link" size="lg" variant="secondary" href="/donations">
            See my donations
          </Button>
        </div>
      </div>
      <Receipt
        title={title}
        by={named(creator)}
        seal="Waiting for confirmation"
        lines={[
          ['Your gift', money(gift.amount), true],
          ['Sent with', gift.method],
          ...(gift.id ? ([['Reference', gift.id]] as ReceiptLine[]) : []),
        ]}
      />
    </div>
  )
}

/** Three steps: choose an amount, send it straight to the creator, confirm. */
export function DonationWizard({ campaignId }: { campaignId: string }) {
  const { user } = useAuthStore()
  const { data: campaign, isLoading, error, refetch, isFetching } = useCampaign(campaignId)
  const [gift, setGift] = useState<Gift | null>(null)
  const [now] = useState(() => Date.now())
  const mine = !!user && user.id === campaign?.creator_id
  const pay = useWaysToPay(campaignId, !!campaign && campaign.status === 'active' && !mine)
  const methods = pay.data ?? []

  if (isLoading) return <PageLoader label="Loading the campaign" />
  const back = (
    <Button as="link" href={`/campaigns/${campaignId}`}>
      Back to the campaign
    </Button>
  )
  const browse = (
    <Button as="link" href="/campaigns" variant="outline">
      Browse campaigns
    </Button>
  )
  if (!campaign)
    return error && error.message !== 'Campaign not found' ? (
      <StatePage sign={<CloudOff />} title="This campaign didn’t load" actions={<Button onClick={() => refetch()} isLoading={isFetching}>Try again</Button>}>
        <p>We couldn’t reach it just now. Nothing has been sent.</p>
      </StatePage>
    ) : (
      <StatePage sign={<SearchX />} title="We can’t find this campaign" actions={browse}>
        <p>It may have ended or been taken down.</p>
      </StatePage>
    )

  const creator = campaign.creator_name || UNNAMED
  const ended =
    campaign.status !== 'active' || (!!campaign.end_date && new Date(campaign.end_date).getTime() < now)

  if (!gift && mine)
    return (
      <StatePage sign={<UserRound />} title="This is your own campaign" actions={<>{back}{browse}</>}>
        <p>You can’t donate to it yourself. Sharing it is the best way to help it along.</p>
      </StatePage>
    )
  if (!gift && ended)
    return (
      <StatePage sign={<CalendarX2 />} title="This campaign isn’t taking donations" actions={<>{browse}{back}</>}>
        <p>{campaign.status === 'paused' ? 'The organizer has paused it for now. There are others that could use your help today.' : 'There are others that could still use your help.'}</p>
      </StatePage>
    )
  if (!gift && pay.isPending) return <PageLoader label="Loading the ways to pay" />
  if (!gift && pay.isError)
    return (
      <StatePage sign={<CloudOff />} title="The ways to pay didn’t load" actions={<><Button onClick={() => pay.refetch()} isLoading={pay.isFetching}>Try again</Button>{back}</>}>
        <p>{getApiErrorMessage(pay.error, 'We couldn’t reach them just now. Nothing has been sent.')}</p>
      </StatePage>
    )
  if (!gift && !methods.length)
    return (
      <StatePage sign={<Clock3 />} title={`There’s no way to pay ${creator} yet`} actions={<>{back}{browse}</>}>
        <p>They haven’t added a payment method. You can message them from the campaign page.</p>
      </StatePage>
    )

  return (
    <div className={s.page}>
      <div className={s.wrap}>
        {!gift && (
          <Link href={`/campaigns/${campaignId}`} className={s.back}>
            <ArrowLeft size={20} aria-hidden /> <span>{campaign.title}</span>
          </Link>
        )}
        {gift ? (
          <ThankYou gift={gift} creator={creator} title={campaign.title} campaignId={campaignId} />
        ) : (
          <Steps campaignId={campaignId} creator={creator} methods={methods} title={campaign.title} onDone={setGift} />
        )}
      </div>
    </div>
  )
}
