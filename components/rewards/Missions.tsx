'use client'

import type { CSSProperties } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { useMyMissions } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import { PageLoader } from '@/components/StatePage'
import { whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { useAuthStore } from '@/store/authStore'
import type { UserMissionView } from '@/types/gamification'
import s from './rewards.module.css'
import Shell, { Failed, SignIn } from './Shell'

const RESET = { daily: 'Starts again tomorrow', weekly: 'Starts again next week', once: 'You can do this once' }
/** Where a mission is done, judged by what it counts. */
const PLACE: [RegExp, string][] = [
  [/refer|invit/i, '/shares'],
  [/volunt|hour/i, '/volunteers'],
  [/profile/i, '/profile'],
  [/check|streak|login/i, '/rewards'],
]

export function MissionList({ missions }: { missions: UserMissionView[] }) {
  return (
    <ul className={s.todo}>
      {missions.map((m) => (
        <li key={`${m.code}-${m.period_key}`} data-done={m.completed || undefined} data-rise="">
          <div>
            <h3>{m.title}</h3>
            <p>{m.description}</p>
          </div>
          <div>
            {m.completed ? (
              <span className={s.done}>
                <Check size={22} aria-hidden /> Done. You earned {whole(m.reward_xp)} points
              </span>
            ) : (
              <>
                <p className={s.foot}>
                  <span>
                    {whole(m.progress)} of {whole(m.target)}
                  </span>
                  <small>{whole(m.reward_xp)} points</small>
                </p>
                <div className={a.bar} style={{ '--to': `${Math.min(100, (m.progress / Math.max(1, m.target)) * 100)}%` } as CSSProperties}>
                  <i />
                </div>
                <p style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '4px 16px', marginTop: 14 }}>
                  {RESET[m.cadence]}
                  <Link className={a.link} href={PLACE.find(([test]) => test.test(`${m.metric} ${m.code}`))?.[1] ?? '/campaigns'}>
                    Do this now
                  </Link>
                </p>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function Missions() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data, isLoading, isError, refetch } = useMyMissions(signedIn)
  if (isError) return <Failed what="your missions" retry={refetch} />
  const open = data?.filter((m) => !m.completed) ?? []
  const done = data?.filter((m) => m.completed) ?? []
  return (
    <Shell title="Missions" lead="Small things you can do today or this week. Each one earns points.">
      {!signedIn ? (
        <SignIn>Log in and we’ll keep count for you.</SignIn>
      ) : isLoading ? (
        <PageLoader label="Finding your missions" />
      ) : (
        <div className={st.stack}>
          <section>
            <h2>{open.length ? 'To do' : done.length ? 'You’ve done them all' : 'No missions right now'}</h2>
            {open.length ? <MissionList missions={open} /> : <p className={st.none}>New ones will be listed here.</p>}
          </section>
          {done.length > 0 && (
            <section>
              <h2>Done</h2>
              <MissionList missions={done} />
            </section>
          )}
        </div>
      )}
    </Shell>
  )
}
