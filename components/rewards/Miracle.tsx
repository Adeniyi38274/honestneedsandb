'use client'

import Link from 'next/link'
import { useMiracleCampaigns } from '@/api/hooks/useRewards'
import g from '@/components/give/give.module.css'
import { PageLoader } from '@/components/StatePage'
import Photo from '@/components/studio/Photo'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import Shell, { Failed } from './Shell'

function left(until: string | null) {
  if (!until) return ''
  const hours = Math.ceil((new Date(until).getTime() - Date.now()) / 36e5)
  return hours <= 0 ? '' : hours < 48 ? `${plural(hours, 'hour')} left` : `${plural(Math.round(hours / 24), 'day')} left`
}

/** Emergencies the whole community is asked to help with at once. */
export default function Miracle() {
  const { data, isLoading, isError, refetch } = useMiracleCampaigns(50)
  if (isError) return <Failed what="these campaigns" retry={refetch} />
  return (
    <Shell title="Miracle Mode" lead="These are emergencies. For a short time, we ask everyone to help them first.">
      {isLoading ? (
        <PageLoader label="Finding emergencies" />
      ) : !data?.length ? (
        <>
          <p className={st.none}>There are no emergencies right now.</p>
          <Button as="link" href="/campaigns" size="lg" style={{ marginTop: 22 }}>
            See everyone who needs help
          </Button>
        </>
      ) : (
        <ul className={g.doors} style={{ marginTop: 0 }}>
          {data.map((c) => (
            <li key={c._id}>
              <Link href={`/campaigns/${c._id}`} className={g.frame} tabIndex={-1} aria-hidden="true">
                <span>
                  <Photo src={c.image_url ?? undefined} title={c.title} />
                </span>
              </Link>
              <div>
                <p className={g.where}>{[c.location?.city, left(c.miracle_mode.expires_at)].filter(Boolean).join(', ')}</p>
                <h2>
                  <Link href={`/campaigns/${c._id}`}>{c.title}</Link>
                </h2>
                {(c.miracle_mode.reason || c.summary) && <p className={g.why}>{c.miracle_mode.reason || c.summary}</p>}
                <div className={g.act}>
                  <Button as="link" href={`/campaigns/${c._id}/donate`} size="lg" variant="gold">
                    Help now
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  )
}
