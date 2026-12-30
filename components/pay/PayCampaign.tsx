'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, CloudOff, Copy, Upload } from 'lucide-react'
import { toast } from 'react-toastify'
import {
  useCampaignPayoutRequests,
  useCampaignPayoutSummary,
  useDisputePayout,
  useMarkPayoutAsPaid,
  useSharerTracking,
  useWithdrawDispute,
  type SharerPayoutRequest as Claim,
} from '@/api/hooks/useCampaignPayouts'
import { useCampaignShareRequests, useReviewShareRequest } from '@/api/hooks/useShareLimit'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Pages } from '@/components/studio/Boosts'
import { Refuse } from '@/components/studio/Queues'
import { byWay, cents, day, plural, usd, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { photoProblem } from '@/lib/images'
import { channelName } from '@/utils/campaignFigures'
import s from './pay.module.css'

const nameOf = (c: Claim) => c.sharer?.name || c.sharer?.username || 'Someone'
const STATE: Record<Claim['status'], string> = { pending: 'Waiting', paid: 'You’ve paid this', disputed: 'You questioned this', cancelled: 'Taken back' }

/** The details needed to send the money, in the order a banking app asks for them. */
function details(pm: Claim['payment_method']): [string, string][] {
  if (!pm) return []
  const last = (n?: string | null) => (n ? `ends in ${n}` : undefined)
  const rows: [string, string | null | undefined][] =
    pm.type === 'bank_transfer'
      ? [
          ['Name on the account', pm.bank_account_holder],
          ['Bank', pm.bank_name],
          ['Account number', pm.bank_account_number || last(pm.bank_account_last_four)],
          ['Routing number', pm.bank_routing_number || last(pm.bank_routing_number_last_four)],
          ['Account type', pm.bank_account_type && pm.bank_account_type[0].toUpperCase() + pm.bank_account_type.slice(1)],
        ]
      : pm.type === 'mobile_money'
        ? [
            ['Service', pm.mobile_money_provider],
            ['Number', [pm.mobile_country_code, pm.mobile_number].filter(Boolean).join(' ') || undefined],
          ]
        : [
            ['Account', pm.display_name],
            ['Card', last(pm.card_last_four)],
          ]
  return rows.filter((r): r is [string, string] => !!r[1])
}

export default function PayCampaign({ id }: { id: string }) {
  const [view, setView] = useState<'actionable' | 'all'>('actionable')
  const [page, setPage] = useState(1)
  const list = useCampaignPayoutRequests(id, view, page)
  const summary = useCampaignPayoutSummary(id)
  const dispute = useDisputePayout()
  const clear = useWithdrawDispute()
  const [picked, setPicked] = useState<string[]>([])
  // Someone just paid stops being payable at once, even if the refreshed list is slow to arrive.
  const [settled, setSettled] = useState<string[]>([])
  const [paying, setPaying] = useState<Claim[] | null>(null)
  const [doubting, setDoubting] = useState<Claim | null>(null)
  const [checking, setChecking] = useState<Claim | null>(null)

  if (list.isLoading && page === 1 && view === 'actionable') return <PageLoader label="Finding who to pay" />
  if (list.isError)
    return (
      <StatePage sign={<CloudOff />} title="We couldn’t load these payments" actions={<Button size="lg" onClick={() => list.refetch()}>Try again</Button>}>
        {getApiErrorMessage(list.error, 'Check your connection, then try again.')}
      </StatePage>
    )
  const rows = list.data?.withdrawals ?? []
  const rowsNow = view === 'actionable' ? rows.filter((c) => !settled.includes(c.id)) : rows
  const open = rows.filter((c) => c.status === 'pending' && !settled.includes(c.id))
  const chosen = open.filter((c) => picked.includes(c.id))
  const book = summary.data?.ledger
  const pages = list.data?.pagination?.pages ?? 1
  const show = (next: typeof view) => {
    setView(next)
    setPage(1)
    setPicked([])
  }

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/sharers-payouts" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> Everyone to pay
        </Link>
        <h1 className={s.title}>{summary.data?.campaign?.title ?? 'Pay your sharers'}</h1>
        <p className={a.lead}>Send the money yourself, then mark it paid here so they know to look for it.</p>
        {book && (
          <dl className={a.facts}>
            <div>
              <dt>You owe now</dt>
              <dd>{usd(book.owed_now ?? 0)}</dd>
            </div>
            {book.on_hold > 0 && (
              <div>
                <dt>Being questioned</dt>
                <dd>{usd(book.on_hold)}</dd>
              </div>
            )}
            <div>
              <dt>Paid so far</dt>
              <dd>{usd(book.paid_via_payouts ?? 0)}</dd>
            </div>
            <div>
              <dt>Left in your budget</dt>
              <dd>{usd(book.funded_remaining ?? 0)}</dd>
            </div>
          </dl>
        )}
        <section style={{ marginTop: 72 }}>
          <div className={st.headRow}>
            <h2>{view === 'actionable' ? 'Waiting for you' : 'Every payment'}</h2>
            <div className={st.pills} role="group" aria-label="Show">
              <button type="button" aria-pressed={view === 'actionable'} onClick={() => show('actionable')}>
                To pay
              </button>
              <button type="button" aria-pressed={view === 'all'} onClick={() => show('all')}>
                Everything
              </button>
            </div>
          </div>
          {open.length > 1 && (
            <label className={s.every}>
              <input type="checkbox" checked={chosen.length === open.length} onChange={(e) => setPicked(e.target.checked ? open.map((c) => c.id) : [])} />
              Choose everyone on this page
            </label>
          )}
          {rowsNow.length === 0 ? (
            <p className={st.none}>{list.isFetching ? 'Loading payments' : view === 'actionable' ? 'Nobody’s waiting for a payment.' : 'No one has asked to be paid yet.'}</p>
          ) : (
            <ul className={st.slips}>
              {rowsNow.map((c) => {
                const done = settled.includes(c.id)
                const wait = c.status === 'pending' && !done
                const held = c.status === 'disputed' && !done
                const freeing = clear.isPending && clear.variables?.withdrawalId === c.id
                return (
                  <li key={c.id}>
                    <div>
                      {wait && open.length > 1 && (
                        <label className={s.tickbox}>
                          <input type="checkbox" checked={picked.includes(c.id)} onChange={() => setPicked(picked.includes(c.id) ? picked.filter((x) => x !== c.id) : [...picked, c.id])} />
                          <span className="sr-only">Choose {nameOf(c)}</span>
                        </label>
                      )}
                      <strong>{usd(c.amount)}</strong>
                      <p>
                        {nameOf(c)}
                        <small>{c.payment_method?.type ? byWay(c.payment_method.type).trim() || 'their own way' : 'hasn’t added payment details'}</small>
                      </p>
                    </div>
                    <p>
                      {wait ? `Asked ${when(c.requested_at)}` : STATE[done ? 'paid' : c.status]}
                      {held && c.dispute_reason && `: “${c.dispute_reason}”`}
                      {!!c.slice_reminder_count && wait && `, reminded you ${plural(c.slice_reminder_count, 'time')}`}
                      {c.slice_received_at && `, and they got it ${day(c.slice_received_at)}`}
                      {c.sharer?.id && (
                        <button type="button" className={a.link} onClick={() => setChecking(c)}>
                          See what they earned it for
                        </button>
                      )}
                    </p>
                    <div className={st.slipActions}>
                      {wait ? (
                        <>
                          <Button onClick={() => setPaying([c])}>Pay</Button>
                          <Button variant="secondary" onClick={() => setDoubting(c)}>
                            Question it
                          </Button>
                        </>
                      ) : held ? (
                        <>
                          <Button onClick={() => setPaying([c])}>Pay</Button>
                          <Button
                            variant="secondary"
                            isLoading={freeing}
                            onClick={() =>
                              clear.mutate(
                                { campaignId: id, withdrawalId: c.id },
                                { onSuccess: () => toast.success(`We’ve told ${nameOf(c)} it’s going ahead`), onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')) }
                              )
                            }
                          >
                            It’s fine after all
                          </Button>
                        </>
                      ) : (
                        c.slice_proof_url &&
                        /^https?:/i.test(c.slice_proof_url) && (
                          <Button as="link" variant="secondary" href={c.slice_proof_url} target="_blank" rel="noopener noreferrer">
                            Your proof
                          </Button>
                        )
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {pages > 1 && <Pages page={page} pages={pages} onPage={(n) => (setPage(n), setPicked([]))} />}
        </section>
        <ShareAgain campaignId={id} />
      </div>

      {chosen.length > 1 && (
        <div className={st.batch} data-action-bar="" role="region" aria-label="Pay several people">
          <strong>
            {plural(chosen.length, 'person', 'people')}, {usd(chosen.reduce((n, c) => n + c.amount, 0))}
          </strong>
          <button type="button" onClick={() => setPaying(chosen)}>
            Pay them
          </button>
          <button type="button" onClick={() => setPicked([])}>
            Clear
          </button>
        </div>
      )}
      {paying && (
        <Pay
          campaignId={id}
          claims={paying}
          onPaid={(paid) => setSettled((old) => [...old, paid])}
          onClose={() => {
            setPaying(null)
            setPicked([])
          }}
        />
      )}
      {doubting && (
        <Refuse
          title={`Question ${usd(doubting.amount)} to ${nameOf(doubting)}?`}
          text="We’ll put this payment on hold and tell them why, so it can be looked into."
          label="What looks wrong?"
          action="Send"
          required
          onClose={() => setDoubting(null)}
          run={(reason) => dispute.mutateAsync({ campaignId: id, withdrawalId: doubting.id, reason })}
          onDone={() => toast.success('This payment is on hold')}
        />
      )}
      {checking && <Earned campaignId={id} claim={checking} onClose={() => setChecking(null)} />}
    </div>
  )
}

/** Shows where to send the money, then records that it was sent. */
function Pay({ campaignId, claims, onPaid, onClose }: { campaignId: string; claims: Claim[]; onPaid: (id: string) => void; onClose: () => void }) {
  const mark = useMarkPayoutAsPaid()
  const [reference, setReference] = useState('')
  const [proof, setProof] = useState<File | null>(null)
  const [left, setLeft] = useState(claims)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const one = claims.length === 1
  const save = async () => {
    setError('')
    setBusy(true)
    const failed: Claim[] = []
    let why: unknown
    for (const c of left) {
      try {
        await mark.mutateAsync({ campaignId, withdrawalId: c.id, amountCents: c.amount_cents, transaction_id: reference.trim() || undefined, proof })
        onPaid(c.id)
      } catch (e) {
        failed.push(c)
        why = e
      }
    }
    setBusy(false)
    const worked = left.length - failed.length
    if (worked) toast.success(one ? `Marked as paid. We’ve told ${nameOf(claims[0])}.` : `${plural(worked, 'payment')} marked as paid`)
    if (!failed.length) return onClose()
    setLeft(failed)
    setError(`${failed.map(nameOf).join(', ')}: ${getApiErrorMessage(why, 'this wasn’t saved. Try again.')}`)
  }
  return (
    <Modal isOpen onClose={() => !busy && onClose()} title={one ? `Pay ${nameOf(claims[0])}` : `Pay ${claims.length} people`}>
      <form
        className={a.form}
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        {left.map((c) => (
          <div key={c.id} className={s.to}>
            <p>
              <strong>{usd(c.amount)}</strong> {one ? byWay(c.payment_method?.type) : nameOf(c)}
            </p>
            {details(c.payment_method).map(([label, text]) => (
              <CopyRow key={label} label={label} text={text} />
            ))}
            {details(c.payment_method).length === 0 && <p>They’ve removed their account details since asking. Close this and choose “Question it” to ask how they’d like to be paid.</p>}
          </div>
        ))}
        <Field label="Reference (optional)" value={reference} maxLength={120} autoComplete="off" hint={one ? 'It helps them find the payment' : 'The same one is saved for everyone'} onChange={(e) => setReference(e.target.value)} />
        <label className={a.drop} data-done={proof ? '' : undefined}>
          <Upload size={26} aria-hidden />
          {proof ? proof.name : 'Add a screenshot (optional)'}
          <small>{proof ? 'Choose a different one' : 'It settles any question later'}</small>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const wrong = photoProblem(file)
              setError(wrong ?? '')
              if (!wrong) setProof(file)
            }}
          />
        </label>
        {error && (
          <p className={a.problem} role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
        <Button type="submit" size="lg" isLoading={busy}>
          {one ? 'I’ve sent it' : 'I’ve sent them all'}
        </Button>
      </form>
    </Modal>
  )
}

function CopyRow({ label, text }: { label: string; text: string }) {
  const [done, setDone] = useState(false)
  const whole = !text.startsWith('ends in')
  return (
    <div className={s.copy}>
      <span>
        <small>{label}</small>
        {text}
      </span>
      {whole && (
        <button
          type="button"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              setDone(true)
              setTimeout(() => setDone(false), 1800)
            } catch {
              toast.error('Your browser didn’t allow copying. Select the text instead.')
            }
          }}
        >
          {done ? <Check size={20} /> : <Copy size={20} />}
        </button>
      )}
    </div>
  )
}

function Earned({ campaignId, claim, onClose }: { campaignId: string; claim: Claim; onClose: () => void }) {
  const { data, isLoading, isError } = useSharerTracking(campaignId, claim.sharer.id)
  return (
    <Modal isOpen onClose={onClose} title={`What ${nameOf(claim)} earned`}>
      {isLoading ? (
        <p>Looking up their shares</p>
      ) : isError || !data ? (
        <p>We couldn’t find any shares for them on this campaign.</p>
      ) : (
        <div className={s.earned}>
          <p>
            {plural(data.share_summary.total_shares, 'share')} brought {plural(data.share_summary.total_clicks, 'visit')} and {plural(data.share_summary.total_conversions, 'gift')}.
          </p>
          <ul>
            {data.conversions.map((c) => (
              <li key={c.reward_id}>
                <span>
                  {c.donation.amount_cents != null ? `${cents(c.donation.amount_cents)} gift` : 'A gift'}
                  <small>
                    {[c.channel && `from ${channelName(c.channel)}`, c.donation.donated_at && day(c.donation.donated_at)].filter(Boolean).join(', ')}
                  </small>
                </span>
                <strong>
                  {cents(c.reward_amount_cents)} <small>{c.reward_status === 'paid' ? 'paid' : 'owed'}</small>
                </strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  )
}

/** People earn from one share a day. Here they ask to earn from another. */
function ShareAgain({ campaignId }: { campaignId: string }) {
  const { data } = useCampaignShareRequests(campaignId, 'pending')
  const review = useReviewShareRequest(campaignId)
  const rows = data?.items ?? []
  if (rows.length === 0) return null
  const answer = (requestId: string, approved: boolean) =>
    review.mutate(
      { requestId, approved },
      { onSuccess: () => toast.success(approved ? 'They can earn from one more share today' : 'Request declined'), onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')) }
    )
  return (
    <section style={{ marginTop: 84 }}>
      <h2>Asking to share again</h2>
      <p className={a.lead}>People can earn from one share of this campaign a day. These people would like another today.</p>
      <ul className={st.slips}>
        {rows.map((r) => {
          const busy = review.isPending && review.variables?.requestId === r.request_id
          return (
            <li key={r.request_id} className={st.prayer}>
              <div>
                <blockquote>{r.reason}</blockquote>
                <p>
                  {r.requester?.name || 'A supporter'}, {when(r.created_at)}
                  {r.requested_channel && `, wants to share on ${channelName(r.requested_channel)}`}
                </p>
              </div>
              <div className={st.slipActions}>
                <Button isLoading={busy && review.variables?.approved} onClick={() => answer(r.request_id, true)}>
                  Allow
                </Button>
                <Button variant="secondary" isLoading={busy && !review.variables?.approved} onClick={() => answer(r.request_id, false)}>
                  Decline
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
