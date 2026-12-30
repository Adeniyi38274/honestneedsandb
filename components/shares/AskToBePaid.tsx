'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CloudOff, Coins, MailCheck } from 'lucide-react'
import { toast } from 'react-toastify'
import { usePaymentMethods } from '@/api/hooks/usePaymentMethods'
import a from '@/components/account/account.module.css'
import pay from '@/components/pay/pay.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { cents, plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import type { PaymentMethod } from '@/types/paymentMethod'
import s from './shares.module.css'

interface Reward {
  _id: string
  campaign_id: string
  campaign_name?: string
  amount_cents: number
  hold_days_remaining: number
}
interface Rewards {
  summary: { total_available_for_payout: number; pending_cents: number; reserved_cents?: number }
  verified_rewards: Reward[]
  pending_rewards: Reward[]
}
/** The server turns away smaller requests. */
const LEAST = 500

const accountName = (m: PaymentMethod) => {
  if (m.type === 'mobile_money') return { name: 'Mobile money', end: m.mobile_number?.slice(-4) }
  if (m.type === 'stripe') return { name: m.card_brand ? m.card_brand.charAt(0).toUpperCase() + m.card_brand.slice(1) : 'Card', end: m.card_last_four }
  return { name: m.bank_name || 'Bank account', end: m.bank_account_last_four }
}

/** One total for each campaign, so people can see who will be paying them. */
function byCampaign(rewards: Reward[]) {
  const out = new Map<string, { id: string; name: string; sum: number; days: number }>()
  for (const r of rewards) {
    const now = out.get(r.campaign_id) ?? { id: r.campaign_id, name: r.campaign_name || 'A campaign', sum: 0, days: Infinity }
    now.sum += r.amount_cents
    now.days = Math.min(now.days, r.hold_days_remaining ?? Infinity)
    out.set(r.campaign_id, now)
  }
  return [...out.values()].sort((x, y) => y.sum - x.sum)
}

function Owners({ rewards, waiting }: { rewards: Reward[]; waiting?: boolean }) {
  return (
    <ul className={`${a.rows} ${s.owners}`}>
      {byCampaign(rewards).map((c) => (
        <li key={c.id} className={a.row}>
          <span>
            <Link className={a.link} href={`/campaigns/${c.id}`}>
              {c.name}
            </Link>
            {waiting && Number.isFinite(c.days) && <small>{c.days > 0 ? `First part ready in ${plural(c.days, 'day')}` : 'Ready very soon'}</small>}
          </span>
          <em>{cents(c.sum)}</em>
        </li>
      ))}
    </ul>
  )
}

/** The one place sharers ask for their rewards. Campaign owners then pay them directly. */
export default function AskToBePaid() {
  const qc = useQueryClient()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sharer', 'rewards'],
    queryFn: async (): Promise<Rewards> => (await apiClient.get('/sharer/rewards')).data.data,
    staleTime: 30_000,
  })
  const methods = usePaymentMethods()
  const [typed, setTyped] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [sent, setSent] = useState<number | null>(null)
  const send = useMutation({
    mutationFn: (body: { amount_cents: number; payment_method_id: string }) => apiClient.post('/sharer/payout-requests', body),
    onSuccess: (_reply, body) => {
      setSent(body.amount_cents)
      qc.invalidateQueries({ queryKey: ['sharer'] })
      qc.invalidateQueries({ queryKey: ['wallet'] })
    },
    onError: (e) => {
      toast.error(getApiErrorMessage(e, 'Your request wasn’t sent. Try again.'))
      // The amount ready may have changed since this page opened.
      qc.invalidateQueries({ queryKey: ['sharer', 'rewards'] })
    },
  })

  if (isLoading) return <PageLoader label="Adding up your rewards" />
  if (isError || !data)
    return (
      <StatePage sign={<CloudOff size={64} />} title="We couldn’t load your rewards" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  if (sent !== null)
    return (
      <StatePage
        sign={<MailCheck size={64} />}
        title={`You’ve asked for ${cents(sent)}`}
        actions={
          <>
            <Button as="link" href="/wallet" size="lg">
              Follow it in your wallet
            </Button>
            <Button as="link" href="/campaigns" size="lg" variant="secondary">
              Share another campaign
            </Button>
          </>
        }
      >
        The owners of the campaigns you shared will pay you directly. We’ll ask you to say when it arrives.
      </StatePage>
    )

  const ready = data.summary?.total_available_for_payout ?? 0
  const waiting = data.pending_rewards ?? []
  const asked = data.summary?.reserved_cents ?? 0
  if (ready < LEAST)
    return (
      <StatePage
        sign={<Coins size={64} />}
        title={ready > 0 ? `You have ${cents(ready)} so far` : 'Nothing is ready to ask for yet'}
        actions={
          <>
            <Button as="link" href="/campaigns" size="lg" variant="gold">
              Find something to share
            </Button>
            <Button as="link" href="/wallet" size="lg" variant="secondary">
              Open wallet
            </Button>
          </>
        }
      >
        <p>
          {asked > 0 && `You’ve already asked for ${cents(asked)}, and it’s waiting to be paid. `}
          You can ask {asked > 0 ? 'again ' : ''}once you have {cents(LEAST)} or more. {waiting.length > 0 && `Another ${cents(data.summary.pending_cents)} is on hold while gifts are checked.`}
        </p>
      </StatePage>
    )

  const accounts = methods.data ?? []
  const account = picked ?? accounts.find((m) => m.isPrimary)?.id ?? accounts[0]?.id
  const text = typed ?? (ready / 100).toFixed(2)
  const amount = Math.round(Number(text) * 100)
  const wrong = !/^\d+(\.\d{0,2})?$/.test(text) ? 'Enter an amount, like 25 or 25.50.' : amount < LEAST ? `The smallest you can ask for is ${cents(LEAST)}.` : amount > ready ? `You have ${cents(ready)} ready.` : ''
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/wallet" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> Wallet
        </Link>
        <h1 style={{ margin: '18px 0 44px' }}>Ask to be paid</h1>
        <div className={s.ask}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!wrong && account) send.mutate({ amount_cents: amount, payment_method_id: account })
            }}
          >
            <fieldset>
              <legend>How much?</legend>
              <div className={s.big}>
                $
                <input inputMode="decimal" aria-label="Amount in dollars" aria-invalid={!!wrong} aria-describedby="ask-note" value={text} maxLength={10} onChange={(e) => setTyped(e.target.value.trim())} />
              </div>
              <p className={s.under} id="ask-note" data-bad={wrong ? '' : undefined}>
                {wrong || `${cents(ready)} is ready`}
                {amount !== ready && (
                  <button type="button" onClick={() => setTyped(null)}>
                    All of it
                  </button>
                )}
              </p>
            </fieldset>
            <fieldset>
              <legend>Where to?</legend>
              {methods.isLoading ? (
                <p className={a.lead}>Finding your accounts</p>
              ) : methods.isError ? (
                <div className={a.buttons} style={{ marginTop: 18 }}>
                  <Button type="button" variant="secondary" onClick={() => methods.refetch()}>
                    Load my accounts again
                  </Button>
                </div>
              ) : (
                <div className={s.to}>
                  {accounts.map((m) => {
                    const { name, end } = accountName(m)
                    return (
                      <label key={m.id}>
                        <input type="radio" name="account" checked={account === m.id} onChange={() => setPicked(m.id!)} />
                        <span>
                          {name}
                          {end && <small>Ending {end}</small>}
                        </span>
                      </label>
                    )
                  })}
                  <div>
                    <Button as="link" href="/settings?returnTo=/dashboard/share-rewards" variant="secondary">
                      {accounts.length ? 'Use another account' : 'Add an account'}
                    </Button>
                  </div>
                </div>
              )}
            </fieldset>
            <div>
              <Button type="submit" size="xl" variant="gold" disabled={!!wrong || !account} isLoading={send.isPending}>
                {wrong ? 'Ask to be paid' : `Ask for ${cents(amount)}`}
              </Button>
              <p className={a.lead}>Campaign owners send the money to you themselves. Honest Need doesn’t hold it.</p>
            </div>
          </form>
          <div className={s.post} data-ready={!wrong && account ? '' : undefined} aria-hidden="true">
            <div className={pay.envelope}>
              <i />
              <b>{wrong ? '' : cents(amount)}</b>
              <i />
              <i />
            </div>
          </div>
        </div>
        <div className={st.stack} style={{ marginTop: 72 }}>
          {data.verified_rewards?.length > 0 && (
            <section>
              <h2>Who owes you</h2>
              <Owners rewards={data.verified_rewards} />
            </section>
          )}
          {waiting.length > 0 && (
            <section>
              <h2>Still on hold</h2>
              <p className={a.lead}>Rewards wait a while so that gifts can be checked, or taken back, first.</p>
              <Owners rewards={waiting} waiting />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
