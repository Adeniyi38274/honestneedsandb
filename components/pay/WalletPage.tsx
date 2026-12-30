'use client'

import { useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, CloudOff, Landmark } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCancelPayout, useConfirmPayoutReceived, useSharerPayouts } from '@/api/hooks/useSharerPayouts'
import { useTransactionHistory, useWalletBalance } from '@/api/hooks/useWallet'
import a from '@/components/account/account.module.css'
import { Modal } from '@/components/Modal'
import { cents, usd, when } from '@/components/studio/data'
import { Pages } from '@/components/studio/Boosts'
import st from '@/components/studio/studio.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { getApiErrorMessage } from '@/lib/api'
import s from './pay.module.css'

const KINDS: [string, string][] = [
  ['all', 'Everything'],
  ['reward', 'Earned'],
  ['withdrawal', 'Paid to you'],
]
const NAMES: Record<string, string> = { reward: 'Reward for sharing', commission: 'Commission', deposit: 'Added', withdrawal: 'Paid to you' }
const STATE: Record<string, string> = { pending: 'on its way', failed: 'didn’t go through' }

/** The server turns away smaller requests. */
const LEAST = 500
type Part = { claim: string; campaign_id: string; campaign_title: string; creator_name: string; amount: number }

/** What a person has earned from sharing. Creators pay them directly; nothing is held here. */
export default function WalletPage() {
  const balance = useWalletBalance()
  const claims = useSharerPayouts()
  const wallet = useRef<HTMLDivElement>(null)
  const [undoing, setUndoing] = useState<Part | null>(null)
  useScrollProgress(wallet, (p) => wallet.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.55, end: (h) => -h * 0.35, calm: 0.35 })
  if (balance.isLoading) return <PageLoader label="Opening your wallet" />
  if (balance.isError || !balance.data)
    return (
      <StatePage sign={<CloudOff />} title="We couldn’t open your wallet" actions={<Button size="lg" onClick={() => balance.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const b = balance.data
  const parts = (claims.data ?? []).flatMap((c) => c.slices.map((x) => ({ ...x, claim: c.withdrawal_id })))
  const sent = parts.filter((x) => x.status === 'paid' && !x.received_at)
  const questioned = parts.filter((x) => x.status === 'disputed')
  const waiting = parts.filter((x) => x.status === 'pending')
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.hero}>
          <div>
            <p className={a.soft}>Ready to ask for</p>
            <h1>{cents(b.available_cents)}</h1>
            <p className={a.lead}>You earn when someone gives through a link you shared. The campaign’s owner pays you directly.{b.available_cents > 0 && b.available_cents < LEAST && ` You can ask once you have ${cents(LEAST)}.`}</p>
            <div className={a.buttons} style={{ marginTop: 30 }}>
              {b.available_cents >= LEAST ? (
                <Button as="link" href="/dashboard/share-rewards" size="xl" variant="gold">
                  Ask to be paid
                </Button>
              ) : (
                <Button as="link" href="/campaigns" size="xl" variant="gold">
                  Find something to share
                </Button>
              )}
              <Button as="link" href="/shares" size="xl" variant="secondary">
                Your shares
              </Button>
            </div>
          </div>
          <div className={s.scene} ref={wallet} aria-hidden="true">
            <div className={s.wallet}>
              <span className={s.lining} />
              {[b.total_earned_cents, b.total_withdrawn_cents, b.available_cents].map((n, i) => (
                <span key={i} className={s.note} style={{ '--i': i } as CSSProperties}>
                  <b>{cents(n)}</b>
                  {['earned in all', 'paid to you', 'ready'][i]}
                </span>
              ))}
              <span className={s.pocket} />
              <span className={s.flap} />
            </div>
          </div>
        </header>
        <div className={st.stack}>
          <dl className={a.facts} style={{ marginTop: 0 } as CSSProperties}>
            {b.pending_cents > 0 && (
              <div>
                <dt>On hold while gifts are checked</dt>
                <dd>{cents(b.pending_cents)}</dd>
              </div>
            )}
            <div>
              <dt>Asked for</dt>
              <dd>{cents(b.reserved_cents)}</dd>
            </div>
            <div>
              <dt>Earned in all</dt>
              <dd>{cents(b.total_earned_cents)}</dd>
            </div>
            <div>
              <dt>Paid to you</dt>
              <dd>{cents(b.total_withdrawn_cents)}</dd>
            </div>
          </dl>

          {sent.length > 0 && (
            <section className={st.waiting}>
              <h2>Did this reach you?</h2>
              <p>These owners say they’ve paid you. Check your account, then let them know.</p>
              <ul className={st.slips}>
                {sent.map((x) => (
                  <Arrived key={`${x.claim}-${x.campaign_id}`} claim={x.claim} campaignId={x.campaign_id} amount={x.amount} who={x.creator_name} campaign={x.campaign_title} at={x.paid_at} reference={x.reference} proof={x.proof_url} />
                ))}
              </ul>
            </section>
          )}

          {claims.isError && (
            <p className={st.none}>
              We couldn’t load the payments you’ve asked for.{' '}
              <button type="button" className={a.link} onClick={() => claims.refetch()}>
                Try again
              </button>
            </p>
          )}

          {questioned.length > 0 && (
            <section>
              <h2>Being questioned</h2>
              <ul className={st.slips}>
                {questioned.map((x) => (
                  <li key={`${x.claim}-${x.campaign_id}`}>
                    <div>
                      <strong>{usd(x.amount)}</strong>
                      <p>
                        from {x.creator_name}
                        <small>{x.campaign_title}</small>
                      </p>
                    </div>
                    <p>{x.dispute_reason ? `They wrote: “${x.dispute_reason}”` : 'They have a question about this payment.'}</p>
                    <div className={st.slipActions}>
                      <Button as="link" href="/support">
                        Get help
                      </Button>
                      <Button variant="secondary" onClick={() => setUndoing(x)}>
                        Take it back
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {waiting.length > 0 && (
            <section>
              <h2>Waiting to be paid</h2>
              <ul className={st.slips}>
                {waiting.map((x) => (
                  <li key={`${x.claim}-${x.campaign_id}`}>
                    <div>
                      <strong>{usd(x.amount)}</strong>
                      <p>
                        from {x.creator_name}
                        <small>{x.campaign_title}</small>
                      </p>
                    </div>
                    <p>You asked {when(x.requested_at)}</p>
                    <div className={st.slipActions}>
                      <Button variant="secondary" onClick={() => setUndoing(x)}>
                        Take it back
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <History />

          <section>
            <h2>Set up</h2>
            <ul className={a.rows}>
              <li>
                <Link href="/settings" className={a.row}>
                  <Landmark size={24} aria-hidden />
                  <span>
                    How you’re paid
                    <small>The bank or mobile account owners send money to</small>
                  </span>
                  <ArrowRight size={20} aria-hidden />
                </Link>
              </li>
              <li>
                <Link href="/settings/notifications" className={a.row}>
                  <Bell size={24} aria-hidden />
                  <span>
                    What we tell you about
                    <small>Rewards, payments and reminders</small>
                  </span>
                  <ArrowRight size={20} aria-hidden />
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </div>
      {undoing && <TakeBack part={undoing} onClose={() => setUndoing(null)} />}
    </div>
  )
}

/** Cancels a request that hasn't been paid, after making sure. */
function TakeBack({ part, onClose }: { part: Part; onClose: () => void }) {
  const cancel = useCancelPayout()
  return (
    <Modal
      isOpen
      onClose={() => !cancel.isPending && onClose()}
      title={`Take back your request for ${usd(part.amount)}?`}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={cancel.isPending}>
            Keep it
          </Button>
          <Button
            size="lg"
            isLoading={cancel.isPending}
            onClick={() =>
              cancel.mutate(
                { withdrawalId: part.claim, campaignId: part.campaign_id },
                {
                  onSuccess: () => {
                    toast.success(`${usd(part.amount)} is ready to ask for again`)
                    onClose()
                  },
                  onError: (e) => {
                    toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.'))
                    onClose()
                  },
                }
              )
            }
          >
            Take it back
          </Button>
        </>
      }
    >
      <p>{part.creator_name} won’t see it anymore, and you can ask again whenever you like. If they’ve told you the money is on its way, keep it.</p>
    </Modal>
  )
}

function Arrived({ claim, campaignId, amount, who, campaign, at, reference, proof }: { claim: string; campaignId: string; amount: number; who: string; campaign: string; at: string | null; reference: string | null; proof: string | null }) {
  const confirm = useConfirmPayoutReceived()
  return (
    <li data-gone={confirm.isSuccess || undefined}>
      <div>
        <strong>{usd(amount)}</strong>
        <p>
          from {who}
          <small>{campaign}</small>
        </p>
      </div>
      <p>
        Sent {when(at)}
        {reference && `, reference ${reference}`}
        {proof && /^https?:/i.test(proof) && (
          <a className={a.link} href={proof} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
            See their proof
          </a>
        )}
      </p>
      <div className={st.slipActions}>
        <Button
          isLoading={confirm.isPending}
          onClick={() =>
            confirm.mutate(
              { withdrawalId: claim, campaignId },
              { onSuccess: () => toast.success(`Thanks. We’ve told ${who}.`), onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')) }
            )
          }
        >
          I got it
        </Button>
        <Button as="link" variant="secondary" href="/support">
          Get help
        </Button>
      </div>
    </li>
  )
}

function History() {
  const [kind, setKind] = useState('all')
  const [page, setPage] = useState(1)
  const { data, isLoading, isError } = useTransactionHistory(page, 12, kind)
  const rows = data?.transactions ?? []
  return (
    <section>
      <div className={st.headRow}>
        <h2>History</h2>
        <div className={st.pills} role="group" aria-label="Show">
          {KINDS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={kind === key}
              onClick={() => {
                setKind(key)
                setPage(1)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {isLoading || isError || rows.length === 0 ? (
        <p className={st.none}>{isLoading ? 'Loading your history' : isError ? 'We couldn’t load your history. Try again in a moment.' : kind === 'all' ? 'Nothing yet. Your rewards and payments will be listed here.' : 'Nothing like that yet.'}</p>
      ) : (
        <ul className={a.rows}>
          {rows.map((t) => {
            const out = t.type === 'withdrawal'
            return (
              <li key={t.id} className={a.row}>
                {out ? <ArrowUpRight size={24} aria-hidden /> : <ArrowDownLeft size={24} aria-hidden />}
                <span>
                  {t.description || NAMES[t.type] || 'Payment'}
                  <small>
                    {when(t.created_at)}
                    {STATE[t.status] && `, ${STATE[t.status]}`}
                  </small>
                </span>
                <em data-out={out || undefined} className={s.sum}>
                  {out ? '−' : '+'}
                  {usd(Math.abs(t.amount))}
                </em>
              </li>
            )
          })}
        </ul>
      )}
      {(data?.pagination?.pages ?? 1) > 1 && <Pages page={page} pages={data!.pagination.pages} onPage={setPage} />}
    </section>
  )
}
