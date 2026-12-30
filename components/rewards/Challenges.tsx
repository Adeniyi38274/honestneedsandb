'use client'

import type { CSSProperties } from 'react'
import { useState } from 'react'
import Link from 'next/link'
import { Flag } from 'lucide-react'
import { useChallenge, useChallenges } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { cents, plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import type { ChallengeMetric, ChallengeStatus, ChallengeType } from '@/types/gamification'
import Board from './Board'
import s from './rewards.module.css'
import Shell, { Failed } from './Shell'

const KIND: Record<ChallengeType, string> = { team: 'Teams', city_vs_city: 'City against city', crowd_storm: 'Everyone together', one_heart_one_city: 'One city' }
const FILTERS: [ChallengeStatus | 'all', string][] = [
  ['active', 'On now'],
  ['scheduled', 'Coming up'],
  ['completed', 'Finished'],
  ['all', 'All'],
]
const score = (metric: ChallengeMetric, n: number) =>
  metric === 'amount' ? cents(n) : metric === 'volunteer_hours' ? plural(n, 'hour') : metric === 'participants' ? plural(n, 'person', 'people') : metric === 'prayers' ? plural(n, 'prayer') : plural(n, 'share')

const full = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
function timing(status: ChallengeStatus, ends: string, starts?: string) {
  if (status === 'cancelled') return 'Called off'
  if (status === 'scheduled' && starts) return `Starts ${full(starts)}`
  const left = Math.ceil((new Date(ends).getTime() - Date.now()) / 864e5)
  if (status === 'completed' || left <= 0) return `Ended ${full(ends)}`
  return left <= 14 ? `${plural(left, 'day')} left` : `Ends ${full(ends)}`
}

function Toward({ metric, now, goal }: { metric: ChallengeMetric; now: number; goal: number }) {
  return (
    <div className={s.meter}>
      <p>
        <strong>{score(metric, now)}</strong>
        <span>of {metric === 'amount' ? cents(goal) : whole(goal)}</span>
      </p>
      <div className={a.bar} style={{ '--to': `${Math.max(2, Math.min(100, (now / goal) * 100))}%` } as CSSProperties}>
        <i />
      </div>
    </div>
  )
}

export function Challenges() {
  const [filter, setFilter] = useState<ChallengeStatus | 'all'>('active')
  const { data, isLoading, isError, refetch } = useChallenges(filter === 'all' ? {} : { status: filter })
  if (isError) return <Failed what="the challenges" retry={refetch} />
  return (
    <Shell title="Challenges" lead="Cities and teams try to outdo each other at helping. Whatever you give, share or pray while one is on counts toward it.">
      <div className={st.pills} role="group" aria-label="Show">
        {FILTERS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {label}
          </button>
        ))}
      </div>
      {isLoading ? (
        <PageLoader label="Finding challenges" />
      ) : !data?.length ? (
        <p className={st.none}>{filter === 'active' ? 'No challenge is on right now. Look under “Coming up”.' : 'Nothing here yet.'}</p>
      ) : (
        <ul className={s.events}>
          {data.map((c) => (
            <li key={c._id} data-rise="">
              <Link href={`/rewards/challenges/${c.slug}`}>
                <div>
                  <p style={{ margin: '0 0 8px' }}>
                    {KIND[c.type] ?? 'Challenge'}. {timing(c.status, c.ends_at, c.starts_at)}
                  </p>
                  <h2>{c.title}</h2>
                  {c.description && <p>{c.description}</p>}
                </div>
                {!!c.goal && <Toward metric={c.metric} now={c.total_score} goal={c.goal} />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  )
}

export function Challenge({ slug }: { slug: string }) {
  const { data: c, isLoading, isError, error, refetch } = useChallenge(slug)
  if (isLoading) return <PageLoader label="Loading the challenge" />
  if (isError && (error as { response?: { status?: number } }).response?.status !== 404) return <Failed what="this challenge" retry={refetch} />
  if (!c)
    return (
      <StatePage sign={<Flag size={64} />} title="This challenge isn’t here" actions={<Button as="link" href="/rewards/challenges" size="lg">See all challenges</Button>}>
        It may have been removed, or the link may be wrong.
      </StatePage>
    )
  const sorted = [...c.entrants].sort((x, y) => y.score - x.score)
  const over = c.status === 'completed' || c.status === 'cancelled'
  return (
    <Shell title={c.title} lead={`${KIND[c.type] ?? 'Challenge'}. ${timing(c.status, c.ends_at)}.`} back={['/rewards/challenges', 'Challenges']}>
      {!!c.goal && (
        <div className={s.events} style={{ maxWidth: 640, margin: '0 0 48px' }}>
          <Toward metric={c.metric} now={c.total_score} goal={c.goal} />
        </div>
      )}
      <section>
        <h2>{over ? 'How it finished' : 'How it stands'}</h2>
        {sorted.length ? (
          <Board entries={sorted.map((e, i) => ({ id: e.ref_id ?? e.label, rank: e.rank ?? i + 1, name: e.label, value: score(c.metric, e.score), note: e.participant_count ? plural(e.participant_count, 'person', 'people') : undefined }))} />
        ) : (
          <p className={st.none}>Nobody has scored yet.</p>
        )}
      </section>
      {!over && (
        <div className={a.buttons} style={{ marginTop: 48 }}>
          <Button as="link" href="/campaigns" size="xl" variant="gold">
            Help someone now
          </Button>
          {c.type === 'team' && (
            <Button as="link" href="/rewards/teams" size="xl" variant="secondary">
              Find a team
            </Button>
          )}
        </div>
      )}
    </Shell>
  )
}
