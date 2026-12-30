'use client'

import { useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { Rocket } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCancelBoost, useExtendBoost, useGetCreatorBoosts } from '@/api/hooks/useBoosts'
import a from '@/components/account/account.module.css'
import { Modal } from '@/components/Modal'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { day, plural, useMine, whole } from './data'
import s from './studio.module.css'

interface Boost {
  _id: string
  campaign_id?: string | { _id?: string; title?: string }
  campaign_title?: string
  tier: string
  is_active?: boolean
  days_remaining?: number
  percentage_complete?: number
  end_date?: string
  visibility_weight?: number
  stats?: { views?: number; engagement?: number; conversions?: number }
}

/** Boosted campaigns. The dial on each one empties as its days run out. */
export default function Boosts() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useGetCreatorBoosts(page, 10)
  const mine = useMine()
  const extend = useExtendBoost()
  const cancel = useCancelBoost()
  const [asking, setAsking] = useState<{ boost: Boost; act: 'extend' | 'cancel' } | null>(null)

  if (isLoading) return <PageLoader label="Finding your boosts" />
  if (isError)
    return (
      <StatePage sign={<Rocket size={64} />} title="We couldn’t load your boosts" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const boosts: Boost[] = data?.boosts ?? []
  if (boosts.length === 0)
    return (
      <StatePage sign={<Rocket size={64} />} title="No boosts yet" actions={<Button as="link" href="/dashboard/campaigns?status=active" size="xl" variant="gold">Choose a campaign</Button>}>
        A boost shows your campaign to more people for 30 days. Pick a live campaign, then choose Boost.
      </StatePage>
    )

  const idOf = (b: Boost) => (typeof b.campaign_id === 'object' ? b.campaign_id?._id : b.campaign_id)
  const nameOf = (b: Boost) => (typeof b.campaign_id === 'object' && b.campaign_id?.title) || b.campaign_title || mine.data?.campaigns.find((c) => c.id === idOf(b))?.title || 'Your campaign'
  const pages = data?.pagination?.pages ?? 1
  const busy = extend.isPending || cancel.isPending
  const go = () => {
    if (!asking) return
    const { boost, act } = asking
    const done = {
      onSuccess: () => {
        toast.success(act === 'extend' ? '30 days added' : 'Boost stopped')
        setAsking(null)
      },
      onError: (e: unknown) => toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.')),
    }
    if (act === 'extend') extend.mutate(boost._id, done)
    else cancel.mutate({ boostId: boost._id }, done)
  }

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.headRow} style={{ padding: '16px 0 36px' }}>
          <h1>Boosts</h1>
          <Button as="link" href="/dashboard/campaigns?status=active" size="xl" variant="gold" icon={Rocket}>
            Boost a campaign
          </Button>
        </header>
        <ul className={s.boosts}>
          {boosts.map((b) => {
            const left = Math.max(0, b.days_remaining ?? 0)
            return (
              <li key={b._id} data-rise="" data-off={!b.is_active || undefined}>
                <div className={s.dial} style={{ '--left': b.is_active ? 1 - Math.min(100, b.percentage_complete ?? 0) / 100 : 0 } as CSSProperties}>
                  <span>
                    <strong>{b.is_active ? left : 0}</strong>
                    {left === 1 && b.is_active ? 'day left' : 'days left'}
                  </span>
                </div>
                <div>
                  <h2>{idOf(b) ? <Link href={`/campaigns/${idOf(b)}`}>{nameOf(b)}</Link> : nameOf(b)}</h2>
                  <p className={a.soft}>
                    {b.is_active ? (b.end_date ? `Boosted until ${day(b.end_date)}` : 'Boosted now') : 'This boost has ended'}
                  </p>
                  <dl>
                    <div>
                      <dt>Seen</dt>
                      <dd>{whole(b.stats?.views ?? 0)}</dd>
                    </div>
                    <div>
                      <dt>Opened or shared</dt>
                      <dd>{whole(b.stats?.engagement ?? 0)}</dd>
                    </div>
                    <div>
                      <dt>Gifts</dt>
                      <dd>{whole(b.stats?.conversions ?? 0)}</dd>
                    </div>
                  </dl>
                </div>
                {b.is_active && (
                  <div className={s.itemActions}>
                    <Button onClick={() => setAsking({ boost: b, act: 'extend' })}>Add 30 days</Button>
                    <Button variant="secondary" onClick={() => setAsking({ boost: b, act: 'cancel' })}>
                      Stop it
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {pages > 1 && <Pages page={page} pages={pages} onPage={setPage} />}
      </div>
      {asking && (
        <Modal
          isOpen
          onClose={() => setAsking(null)}
          title={asking.act === 'extend' ? 'Add 30 days?' : 'Stop this boost?'}
          footer={
            <>
              <Button variant="secondary" size="lg" onClick={() => setAsking(null)}>
                {asking.act === 'extend' ? 'Not now' : 'Keep it'}
              </Button>
              <Button variant={asking.act === 'extend' ? 'primary' : 'danger'} size="lg" isLoading={busy} onClick={go}>
                {asking.act === 'extend' ? 'Add 30 days' : 'Stop it'}
              </Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>
            {asking.act === 'extend'
              ? `“${nameOf(asking.boost)}” will stay boosted for 30 more days.`
              : `“${nameOf(asking.boost)}” will lose its boost now, with ${plural(asking.boost.days_remaining ?? 0, 'day')} left. This can’t be undone.`}
          </p>
        </Modal>
      )}
    </div>
  )
}

export function Pages({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  return (
    <nav className={s.pages} aria-label="Pages">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Back
      </Button>
      <span>
        Page {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </nav>
  )
}
