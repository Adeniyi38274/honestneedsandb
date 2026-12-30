'use client'

import { useState } from 'react'
import { useLeaderboardBoard, useMyRank } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import { PageLoader } from '@/components/StatePage'
import { cents, plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { useAuthStore } from '@/store/authStore'
import type { LeaderboardCategory, LeaderboardPeriod, LeaderboardRow } from '@/types/gamification'
import Board, { type Placed } from './Board'
import Shell, { Failed } from './Shell'

const KINDS: [LeaderboardCategory, string][] = [
  ['xp', 'Most points'],
  ['donors', 'Giving'],
  ['sharers', 'Sharing'],
  ['referrers', 'Bringing people'],
  ['volunteers', 'Volunteering'],
]
const PERIODS: [LeaderboardPeriod, string][] = [
  ['all_time', 'All time'],
  ['monthly', 'This month'],
  ['weekly', 'This week'],
  ['daily', 'Today'],
]

const worth = (kind: LeaderboardCategory, v: number) =>
  kind === 'donors' ? cents(v) : kind === 'volunteers' ? plural(v, 'hour') : kind === 'xp' ? plural(v, 'point') : kind === 'sharers' ? plural(v, 'share') : plural(v, 'person', 'people')

export const placed = (kind: LeaderboardCategory, rows: LeaderboardRow[], me?: string): Placed[] =>
  rows.map((e) => ({ id: e.id, rank: e.rank, name: e.display_name || e.username || 'A member', value: worth(kind, e.value), note: `Level ${e.level}`, photo: e.avatar_url, me: e.id === me }))

export default function Leaderboards() {
  const me = useAuthStore((state) => state.user?.id)
  const [kind, setKind] = useState<LeaderboardCategory>('xp')
  const [period, setPeriod] = useState<LeaderboardPeriod>('all_time')
  // Volunteer hours are only ever added up for all time.
  const span = kind === 'volunteers' ? 'all_time' : period
  const { data, isLoading, isError, refetch, isPlaceholderData } = useLeaderboardBoard(kind, span, 50)
  const mine = useMyRank(kind, !!me)

  if (isError && !data) return <Failed what="the leaderboard" retry={refetch} />
  const entries = placed(kind, data?.entries ?? [], me)
  const listed = entries.some((e) => e.me)
  return (
    <Shell title="Leaderboards" lead={mine.data && mine.data.rank > 0 && span === 'all_time' ? `You’re number ${whole(mine.data.rank)}, with ${worth(kind, mine.data.value)}.` : 'The people doing the most for their neighbors.'}>
      <div style={{ display: 'grid', gap: 12 }}>
        <div className={st.pills} role="group" aria-label="Rank people by">
          {KINDS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}>
              {label}
            </button>
          ))}
        </div>
        {kind !== 'volunteers' && (
          <div className={st.pills} role="group" aria-label="Period">
            {PERIODS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {isLoading ? (
        <PageLoader label="Loading the leaderboard" />
      ) : entries.length === 0 ? (
        <p className={st.none}>Nobody is on this board yet.</p>
      ) : (
        <div style={{ opacity: isPlaceholderData ? 0.5 : 1, transition: 'opacity 0.2s' }}>
          <Board entries={entries} />
          {me && !listed && <p className={a.lead}>You aren’t on this board yet.</p>}
        </div>
      )}
    </Shell>
  )
}
