'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useDeletePrayer, useMyPrayers } from '@/api/hooks/usePrayers'
import type { Prayer } from '@/api/services/prayerService'
import a from '@/components/account/account.module.css'
import { Modal } from '@/components/Modal'
import { PageLoader } from '@/components/StatePage'
import { plural, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import GiveNav from './GiveNav'
import s from './give.module.css'

const KIND = { tap: 'You prayed for them', text: 'Your written prayer', voice: 'Your spoken prayer', video: 'Your video prayer' }
const STATE = { submitted: 'Waiting for the organizer to read it', flagged: 'Waiting for someone to check it', rejected: 'The organizer chose not to show it', approved: '' }
const EACH = 20

/** Every prayer someone has sent, from any device. */
export default function Prayers() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, error, refetch } = useMyPrayers(page, EACH)
  const remove = useDeletePrayer()
  const [asking, setAsking] = useState<Prayer | null>(null)

  if (isLoading) return <PageLoader label="Finding your prayers" />
  const total = data?.total ?? 0
  const title = !data ? 'Your prayers' : total > 0 ? `You’ve prayed ${plural(total, 'time')}` : 'You haven’t sent a prayer yet'
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <GiveNav />
        <header style={{ paddingBottom: 48 }}>
          <h1>{title}</h1>
          <p className={a.lead}>{total > 0 ? 'People read these on hard days. Thank you.' : 'Many campaigns welcome prayers. You can tap to say you’re praying, or leave a few words.'}</p>
          <div className={a.buttons} style={{ marginTop: 28 }}>
            <Button as="link" href="/campaigns" size="lg" variant="gold">
              Find someone to pray for
            </Button>
          </div>
        </header>
        {isError && !data && (
          <div className={a.problem}>
            <p style={{ margin: '0 0 14px' }}>{getApiErrorMessage(error, 'We couldn’t load your prayers.')}</p>
            <Button variant="secondary" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        )}
        {!!data?.prayers.length && (
          <section>
            <h2>Prayers you’ve sent</h2>
            <ul className={s.prayers}>
              {data.prayers.map((p) => (
                <li key={p._id} data-rise="">
                  <div>
                    <blockquote>{p.content ? `“${p.content}”` : KIND[p.type]}</blockquote>
                    <p>
                      For{' '}
                      <Link className={a.link} href={`/campaigns/${p.campaign_id}`}>
                        {p.campaign_title ?? 'this campaign'}
                      </Link>
                      , {when(p.created_at)}
                      {p.type !== 'tap' && p.is_anonymous && ', without your name'}
                    </p>
                    {STATE[p.status] && <p>{STATE[p.status]}</p>}
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setAsking(p)}>
                    Take back
                  </Button>
                </li>
              ))}
            </ul>
            {data.totalPages > 1 && (
              <div className={a.buttons} style={{ marginTop: 28 }}>
                {page > 1 && (
                  <Button variant="secondary" onClick={() => setPage(page - 1)}>
                    Newer prayers
                  </Button>
                )}
                {page < data.totalPages && (
                  <Button variant="secondary" onClick={() => setPage(page + 1)}>
                    Older prayers
                  </Button>
                )}
              </div>
            )}
          </section>
        )}
        {data && total > 0 && !data.prayers.length && (
          <p className={st.none}>
            <Button variant="secondary" onClick={() => setPage(1)}>
              Back to your newest prayers
            </Button>
          </p>
        )}
      </div>
      <Modal
        isOpen={!!asking}
        onClose={() => setAsking(null)}
        title="Take back this prayer?"
        footer={
          <>
            <Button variant="secondary" size="lg" onClick={() => setAsking(null)}>
              Keep it
            </Button>
            <Button variant="danger" size="lg" isLoading={remove.isPending} onClick={() => asking && remove.mutate(asking._id, { onSuccess: () => setAsking(null) })}>
              Take it back
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>It will disappear from the campaign too, and can’t be brought back.</p>
      </Modal>
    </div>
  )
}
