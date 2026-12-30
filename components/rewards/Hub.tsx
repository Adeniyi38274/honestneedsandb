'use client'

import { useRef, type CSSProperties } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Flame } from 'lucide-react'
import { useLeaderboardBoard, useMiracleCampaigns, useMyGamification, useMyGoldenTickets, useMyHopeMeter, useMyMissions, useMyViralStatus, useStreakCheckIn } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import g from '@/components/give/give.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { PageLoader } from '@/components/StatePage'
import { cents, plural, when, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { GamificationProgress, StreakSnapshot } from '@/types/gamification'
import Board from './Board'
import { placed } from './Leaderboards'
import { MissionList } from './Missions'
import s from './rewards.module.css'
import { SignIn } from './Shell'

const SHELF: [href: string, name: string, text: string, color: string, on: string][] = [
  ['/rewards/missions', 'Missions', 'Small things to do today and this week.', '#0b5e3f', '#fff'],
  ['/rewards/challenges', 'Challenges', 'Cities and teams, helping side by side.', '#ffc233', '#15201a'],
  ['/rewards/teams', 'Teams', 'Join people who care about the same thing.', '#e3efe7', '#15201a'],
  ['/rewards/treasure-hunts', 'Treasure hunts', 'Find codes hidden around your city.', '#074029', '#fff'],
  ['/rewards/swipe', 'Meet people', 'Go through campaigns one at a time.', '#ffc233', '#15201a'],
  ['/rewards/journey', 'Your journey', 'Everything you’ve done so far.', '#0b5e3f', '#fff'],
  ['/rewards/videos', 'Video rewards', 'What you’ve earned by sharing videos.', '#e3efe7', '#15201a'],
]

function Medal({ progress }: { progress: GamificationProgress }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.8, end: () => 0, calm: 0.5 })
  const to = progress.next_level ? progress.percent_to_next : 100
  return (
    <div ref={box} className={s.medalBox} aria-hidden="true">
      <div className={s.medal}>
        {[8, 7, 6, 5, 4, 3, 2, 1].map((z) => (
          <i key={z} style={{ '--z': z } as CSSProperties} />
        ))}
        <b style={{ '--to': `${to}%` } as CSSProperties}>
          <span>Level</span>
          <strong>{progress.current_level}</strong>
        </b>
      </div>
    </div>
  )
}

/** The server only says how long a run is when today is counted, so nothing is claimed before then. */
function Streak() {
  const count = useStreakCheckIn()
  const { data: run } = useQuery<StreakSnapshot | null>({ queryKey: ['gamification', 'streak'], queryFn: () => null, enabled: false, staleTime: Infinity })
  return (
    <section className={st.waiting}>
      <h2>{run ? `${plural(run.current, 'day')} in a row` : 'Count today'}</h2>
      <p>{run ? `Today is counted. Your longest run is ${plural(Math.max(run.longest, run.current), 'day')}.` : 'Come back each day to keep a run going. Longer runs earn more points.'}</p>
      {!run && (
        <div className={a.buttons} style={{ marginTop: 20 }}>
          <Button size="lg" icon={Flame} isLoading={count.isPending} onClick={() => count.mutate()}>
            Count today
          </Button>
        </div>
      )}
    </section>
  )
}

function Mine() {
  const { data: tickets } = useMyGoldenTickets()
  const { data: hope } = useMyHopeMeter()
  const { data: reach } = useMyViralStatus()
  const { data: missions, isError } = useMyMissions()
  const open = missions?.filter((m) => !m.completed) ?? []
  const hand = tickets?.slice(0, 5) ?? []
  const d = hope?.dimensions
  return (
    <>
      <Streak />
      <section>
        <div className={st.headRow}>
          <h2>Next to do</h2>
          <Link className={a.link} href="/rewards/missions">
            All missions
          </Link>
        </div>
        {open.length > 0 ? <MissionList missions={open.slice(0, 2)} /> : <p className={st.none}>{isError ? 'We couldn’t load your missions.' : missions?.length ? 'You’ve finished every mission for now.' : 'No missions right now.'}</p>}
      </section>
      {hand.length > 0 && (
        <section>
          <h2>{plural(tickets!.length, 'golden ticket')}</h2>
          <p className={a.lead}>These turn up by surprise when you give, share or pray.</p>
          <ul className={s.tickets}>
            {hand.map((t, i) => {
              const mid = (hand.length - 1) / 2
              return (
                <li key={t._id} style={{ '--i': i, '--mid': mid, '--off': (i - mid) ** 2 } as CSSProperties}>
                  <div>
                    <strong>{t.prize_label}</strong>
                    <small>{t.redeemed ? 'Used' : when(t.created_at)}</small>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {d && (
        <section>
          <h2>What you’ve put in</h2>
          <dl className={a.facts}>
            <div>
              <dt>Given</dt>
              <dd>{cents(d.donated ?? 0)}</dd>
            </div>
            <div>
              <dt>Shares</dt>
              <dd>{whole(d.shares ?? 0)}</dd>
            </div>
            <div>
              <dt>Prayers</dt>
              <dd>{whole(d.prayers ?? 0)}</dd>
            </div>
            <div>
              <dt>Hours of help</dt>
              <dd>{whole(d.volunteer_hours ?? 0)}</dd>
            </div>
            <div>
              <dt>People brought in</dt>
              <dd>{whole(d.referrals ?? 0)}</dd>
            </div>
          </dl>
          {reach && reach.multiplier > 1 && (
            <p className={a.lead}>
              {plural(reach.conversions_7d, 'person has', 'people have')} acted on your links this week, so your sharing multiplier is up to {reach.multiplier.toFixed(1)} times.
            </p>
          )}
        </section>
      )}
    </>
  )
}

/** Rewards: where a member stands, what to do next, and the way to everything else. */
export default function Hub() {
  const { isAuthenticated: signedIn, user } = useAuthStore()
  const { data: progress, isLoading } = useMyGamification(signedIn)
  const { data: board } = useLeaderboardBoard('xp', 'all_time', 3)
  const { data: urgent } = useMiracleCampaigns(1)
  if (signedIn && isLoading) return <PageLoader label="Loading your rewards" />
  const top = placed('xp', board?.entries ?? [], user?.id)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={g.lead}>
          <div>
            <h1 data-words="" style={{ fontSize: 'clamp(38px, 5vw, 74px)' }}>{progress ? progress.current_title : 'Helping adds up'}</h1>
            {progress ? (
              <>
                <p className={a.lead}>
                  {plural(progress.xp, 'point')} so far.{' '}
                  {progress.next_title && progress.xp_remaining != null ? `${whole(progress.xp_remaining)} more and you’ll be ${/^[aeiou]/i.test(progress.next_title) ? 'an' : 'a'} ${progress.next_title}.` : 'You’re at the top level.'}
                </p>
                <div className={a.buttons} style={{ marginTop: 30 }}>
                  <Button as="link" href="/rewards/missions" size="xl" variant="gold">
                    Earn more points
                  </Button>
                  <Button as="link" href="/profile?tab=rewards" size="xl" variant="secondary">
                    {progress.badges.length ? `Your ${plural(progress.badges.length, 'badge')}` : 'Your badges'}
                  </Button>
                </div>
              </>
            ) : signedIn ? (
              <p className={a.lead}>We couldn’t load your points just now. Everything you’ve done is still counted.</p>
            ) : (
              <SignIn>Every gift, share, prayer and hour earns points and badges. Log in to start counting yours.</SignIn>
            )}
          </div>
          {progress && <Medal progress={progress} />}
        </header>
        <div className={st.stack}>
          {!!urgent?.length && (
            <section className={st.waiting} style={{ background: 'var(--green)', color: '#fff' }}>
              <h2>Someone needs help fast</h2>
              <p>{urgent[0].title}</p>
              <div className={a.buttons} style={{ marginTop: 20 }}>
                <Button as="link" href="/rewards/miracle" size="lg" variant="gold">
                  See who’s in Miracle Mode
                </Button>
              </div>
            </section>
          )}
          {signedIn && <Mine />}
          <section>
            <h2>More ways to take part</h2>
            <ul className={s.shelf}>
              {SHELF.map(([href, name, text, c, on], i) => (
                <li key={href}>
                  <Link href={href} style={{ '--c': c, '--on': on, '--tall': [3, 1, 2, 4, 0, 2, 1][i] } as CSSProperties}>
                    <strong>{name}</strong>
                    <span>{text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {top.length > 0 && (
            <section>
              <div className={st.headRow}>
                <h2>Most points</h2>
                <Link className={a.link} href="/rewards/leaderboards">
                  All leaderboards
                </Link>
              </div>
              <Board entries={top} />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
