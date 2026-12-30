'use client'

import { useState } from 'react'
import { useVolunteerLeaderboard } from '@/api/hooks/useVolunteerProgram'
import { SelectField } from '@/components/account/Field'
import Board from '@/components/rewards/Board'
import Shell, { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { LeaderboardMetric } from '@/types/volunteer'
import { TYPES } from './data'

export default function Leaders() {
  const me = useAuthStore((state) => state.user?.id)
  const [metric, setMetric] = useState<LeaderboardMetric>('hours')
  const [type, setType] = useState('')
  const { data, isLoading, isError, refetch } = useVolunteerLeaderboard({ metric, type: type || undefined, limit: 50 })
  // While the other ranking loads, the old one is still showing: label it as what it is.
  const by = data?.metric ?? metric
  return (
    <Shell title="Who gives most" lead="Counted from hours that have been checked and approved." back={['/volunteers', 'Volunteering']}>
      <div className={st.tools}>
        <div className={st.pills}>
          <button type="button" aria-pressed={metric === 'hours'} onClick={() => setMetric('hours')}>
            By hours
          </button>
          <button type="button" aria-pressed={metric === 'xp'} onClick={() => setMetric('xp')}>
            By points
          </button>
        </div>
        <SelectField label="Kind of help" value={type} onChange={setType} options={[['', 'Any'], ...TYPES]} />
      </div>
      {isLoading ? (
        <PageLoader label="Loading the ranking" />
      ) : isError && !data ? (
        <Failed what="the ranking" retry={refetch} />
      ) : !data?.leaderboard.length ? (
        <>
          <p className={st.none}>Nobody has approved hours yet.</p>
          <Button as="link" href="/volunteers" size="lg" variant="gold" style={{ marginTop: 22 }}>
            Start volunteering
          </Button>
        </>
      ) : (
        <Board
          entries={data.leaderboard.map((r) => ({
            id: r.volunteer_id,
            rank: r.rank,
            name: r.display_name || r.username || 'A volunteer',
            value: by === 'xp' ? plural(r.xp, 'point') : plural(r.total_hours, 'hour'),
            note: [`Level ${r.level}`, r.city].filter(Boolean).join(', '),
            photo: r.avatar_url,
            me: !!me && r.user_id === me,
          }))}
        />
      )}
    </Shell>
  )
}
