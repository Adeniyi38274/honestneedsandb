'use client'

import { useState } from 'react'
import { ChevronRight, CloudOff, HeartHandshake } from 'lucide-react'
import { useDonations, useDonorDashboard } from '@/api/hooks/useDonations'
import type { Donation } from '@/api/services/donationService'
import a from '@/components/account/account.module.css'
import Receipt from '@/components/donation/Receipt'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import { cents, plural, usd, when, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { GIFT_STATE, receiptLines } from './gift'
import GiftDetail from './GiftDetail'
import GiveNav from './GiveNav'
import s from './give.module.css'

type Filter = 'all' | Donation['status']
const FILTERS: [Filter, string][] = [
  ['all', 'Everything'],
  ['pending', 'Being confirmed'],
  ['verified', 'Arrived'],
  ['rejected', 'Not received'],
  ['refunded', 'Refunded'],
]
const PER_PAGE = 20

/** Every gift someone has sent, and whether it reached the campaign. */
export default function Donations() {
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const latest = useDonations(1, PER_PAGE)
  // One status at a time is read in a longer run, so a gift on a later page isn't missed.
  const list = useDonations(page, filter === 'all' ? PER_PAGE : 100, filter === 'all' ? undefined : filter)
  const { data: sum } = useDonorDashboard()

  if (latest.isLoading) return <PageLoader label="Finding your donations" />
  if (latest.isError && !latest.data)
    return (
      <StatePage sign={<CloudOff size={64} />} title="We couldn’t load your donations" actions={<Button size="lg" onClick={() => latest.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const last = latest.data?.donations[0]
  if (!last)
    return (
      <StatePage sign={<HeartHandshake size={64} />} title="You haven’t given yet" actions={<Button as="link" href="/campaigns" size="xl" variant="gold">Find someone to help</Button>}>
        When you do, each gift and its receipt will be kept here.
      </StatePage>
    )

  const rows = (list.data?.donations ?? []).filter((d) => filter === 'all' || d.status === filter)
  const total = list.data?.total ?? 0
  const pages = list.data?.pages ?? 1
  const confirmed = Number(sum?.total_confirmed_dollars)
  const waiting = sum?.pending_confirmation ?? 0
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <GiveNav />
        <header className={s.lead}>
          <div>
            {sum && Number.isFinite(confirmed) && confirmed > 0 ? (
              <>
                <p className={a.soft}>Your gifts that arrived</p>
                <h1>{usd(confirmed)}</h1>
              </>
            ) : (
              <h1 data-words="">{plural(sum?.total_donations ?? latest.data!.total, 'gift')} sent</h1>
            )}
            <p className={a.lead}>
              {waiting > 0
                ? `${plural(waiting, 'gift is', 'gifts are')} still being confirmed. The campaign’s owner checks their account, then tells us it arrived.`
                : 'Every campaign you’ve given to has answered. Thank you.'}
            </p>
            <div className={a.buttons} style={{ marginTop: 30 }}>
              <Button as="link" href="/campaigns" size="xl" variant="gold">
                Give again
              </Button>
            </div>
          </div>
          <Receipt className={s.slip} title={last.campaignTitle || 'Your last gift'} by={undefined} lines={receiptLines(last)} seal={last.status === 'verified' ? 'Arrived' : undefined} />
        </header>

        <section>
          <div className={st.headRow}>
            <h2>All your gifts</h2>
            <div className={st.pills} role="group" aria-label="Show">
              {FILTERS.map(([key, label]) => {
                const n = key === 'all' ? undefined : sum?.by_status?.[key]?.count
                if (n === 0 && filter !== key) return null
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={filter === key}
                    onClick={() => {
                      setFilter(key)
                      setPage(1)
                    }}
                  >
                    {label}
                    {!!n && ` ${whole(n)}`}
                  </button>
                )
              })}
            </div>
          </div>
          {rows.length === 0 ? (
            <p className={st.none}>{list.isFetching ? 'Looking' : 'None of your gifts are like that.'}</p>
          ) : (
            <ul className={s.gifts} data-stale={list.isPlaceholderData || undefined}>
              {rows.map((d) => (
                <li key={d.transactionId} data-rise="">
                  <button type="button" onClick={() => setOpen(d.transactionId)}>
                    <strong>{cents(d.amount)}</strong>
                    <span>
                      {d.campaignTitle || 'A campaign'}
                      <small>
                        {when(d.createdAt)}
                        {d.refundRequestStatus === 'requested' && ', refund asked for'}
                      </small>
                    </span>
                    <em className={s.state} data-state={d.status}>
                      {GIFT_STATE[d.status] ?? d.status}
                    </em>
                    <ChevronRight size={22} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && total > rows.length && <Pages page={page} pages={pages} onPage={setPage} />}
        </section>
      </div>
      {open && <GiftDetail id={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
