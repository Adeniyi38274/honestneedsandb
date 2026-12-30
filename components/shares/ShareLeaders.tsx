'use client'

import { useState } from 'react'
import { useShareLeaderboard } from '@/api/hooks/useShareLeaderboard'
import Board from '@/components/rewards/Board'
import Shell, { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import { cents, plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'

const PER_PAGE = 25

/** Who has earned the most by sharing campaigns. */
export default function ShareLeaders() {
  const me = useAuthStore((state) => state.user?.id)
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useShareLeaderboard({ limit: PER_PAGE, page })
  if (isError && !data) return <Failed what="the leaderboard" retry={refetch} />
  const pages = Math.max(1, Math.ceil((data?.total_participants ?? 0) / PER_PAGE))
  return (
    <Shell title="Who shares most" lead="Ranked by what they’ve earned when people gave through their links." back={['/shares', 'Your shares']}>
      {isLoading ? (
        <PageLoader label="Loading the leaderboard" />
      ) : !data?.entries.length ? (
        <>
          <p className={st.none}>Nobody has earned from sharing yet.</p>
          <Button as="link" href="/campaigns" size="lg" variant="gold" style={{ marginTop: 22 }}>
            Find something to share
          </Button>
        </>
      ) : (
        <>
          <Board
            entries={data.entries.map((e) => ({
              id: e.user_id,
              rank: e.rank,
              name: e.user_name || 'A member',
              value: cents(e.total_earnings),
              note: `${plural(e.total_shares, 'share')}, ${plural(e.total_conversions, 'person', 'people')} helped`,
              photo: e.user_picture,
              me: e.user_id === me,
            }))}
          />
          {pages > 1 && <Pages page={page} pages={pages} onPage={setPage} />}
        </>
      )}
    </Shell>
  )
}
