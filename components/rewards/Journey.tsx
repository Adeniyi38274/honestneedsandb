'use client'

import { useMyJourney } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import { PageLoader } from '@/components/StatePage'
import { plural, when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { JourneyEvent } from '@/types/gamification'
import s from './rewards.module.css'
import Shell, { Failed, SignIn } from './Shell'

const words = (code: unknown) => String(code).replace(/[_-]+/g, ' ')
function tell(e: JourneyEvent): string {
  const m = e.meta ?? {}
  switch (e.type) {
    case 'level_up':
      return m.level ? `You reached level ${m.level}` : 'You reached a new level'
    case 'badge_earned':
      return m.code ? `You earned the ${words(m.code)} badge` : 'You earned a badge'
    case 'streak_milestone':
      return m.days ? `You came back ${m.days} days in a row` : 'You kept your run going'
    case 'mission_complete':
      return m.code ? `You finished a mission: ${words(m.code)}` : 'You finished a mission'
    case 'golden_ticket':
      return m.prize_label ? `You won ${m.prize_label}` : 'You won a golden ticket'
    case 'treasure_find':
      return 'You found a treasure hunt stop'
    case 'conversion':
      return 'Someone helped because of your link'
    default:
      return 'You earned points for helping'
  }
}

/** Everything a member has done, newest first, under the month it happened. */
export default function Journey() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data, isLoading, isError, refetch } = useMyJourney(100, signedIn)
  if (isError) return <Failed what="your journey" retry={refetch} />
  const months = new Map<string, JourneyEvent[]>()
  for (const e of data ?? []) {
    const name = new Date(e.at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    months.set(name, [...(months.get(name) ?? []), e])
  }
  return (
    <Shell title="Your journey" lead="What you’ve done for other people, step by step.">
      {!signedIn ? (
        <SignIn>Log in to see how far you’ve come.</SignIn>
      ) : isLoading ? (
        <PageLoader label="Loading your journey" />
      ) : !data?.length ? (
        <>
          <p className={a.lead}>It starts with the first thing you do. Give, share or pray for someone and it will be here.</p>
          <div className={a.buttons} style={{ marginTop: 24 }}>
            <Button as="link" href="/campaigns" size="xl" variant="gold">
              Take the first step
            </Button>
          </div>
        </>
      ) : (
        [...months].map(([name, events]) => (
          <section key={name} className={s.path}>
            <h3>{name}</h3>
            <ol>
              {events.map((e, i) => (
                <li key={`${e.at}-${i}`}>
                  <div>
                    {tell(e)}
                    <small>
                      {when(e.at)}
                      {e.xp > 0 && `, ${plural(e.xp, 'point')}`}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
    </Shell>
  )
}
